import 'dart:async';
import 'dart:convert';

import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/notifications/notification_payload.dart';
import 'package:codeswot_dashboard/features/notifications/push_repository.dart';
import 'package:codeswot_dashboard/firebase_options.dart';
import 'package:equatable/equatable.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:logging/logging.dart';

final _logger = Logger('push');

enum PushRegistrationState { idle, registering, registered, failed }

final class PushStatus extends Equatable {
  const new({
    this.state = PushRegistrationState.idle,
    this.tokenPreview = '',
    this.error = '',
  });

  final PushRegistrationState state;
  final String tokenPreview;
  final String error;

  @override
  List<Object> get props => [state, tokenPreview, error];
}

const _chatsChannel = AndroidNotificationChannel(
  'chats',
  'Chats & Inbox',
  description: 'New messages and contact form submissions from visitors.',
  importance: Importance.high,
);

const _callsChannel = AndroidNotificationChannel(
  'calls',
  'Incoming Calls',
  description: 'Incoming voice call alerts from visitors.',
  importance: Importance.max,
);

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  try {
    if (Firebase.apps.isEmpty) {
      await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform,
      );
    }
  } on Object catch (error, stackTrace) {
    _logger.warning('background firebase init failed', error, stackTrace);
  }
}

class PushService {
  new();

  static bool _firebaseReady = false;

  static Future<bool> initializeFirebase() async {
    if (_firebaseReady) return true;
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
      }
      FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
      _firebaseReady = true;
      return true;
    } on Object catch (error, stackTrace) {
      _logger.warning('firebase initialization skipped', error, stackTrace);
      return false;
    }
  }

  final ValueNotifier<PushStatus> status = ValueNotifier(const PushStatus());
  final FlutterLocalNotificationsPlugin _local =
      FlutterLocalNotificationsPlugin();
  StreamSubscription<String>? _tokenSubscription;
  StreamSubscription<RemoteMessage>? _foregroundSubscription;
  StreamSubscription<RemoteMessage>? _openedSubscription;
  String _registeredToken = '';
  bool _started = false;

  Future<void> start({
    required PushRepository repository,
    required void Function(NotificationPayload payload) onOpen,
    required void Function(NotificationPayload payload) onForegroundCall,
  }) async {
    if (_started) return;
    status.value = const PushStatus(state: PushRegistrationState.registering);
    if (!await initializeFirebase()) {
      status.value = const PushStatus(
        state: PushRegistrationState.failed,
        error: 'Firebase could not initialize on this device.',
      );
      return;
    }
    _started = true;

    try {
      await _configureLocalNotifications(onOpen);
      await _requestPermissions();

      final messaging = FirebaseMessaging.instance;
      await messaging.setForegroundNotificationPresentationOptions(
        alert: true,
        badge: true,
        sound: true,
      );

      final initial = await messaging.getInitialMessage();
      if (initial != null) {
        onOpen(_payloadFromMessage(initial));
      }

      _foregroundSubscription = FirebaseMessaging.onMessage.listen((message) {
        final payload = _payloadFromMessage(message);
        if (payload.kind == NotificationKind.call) {
          onForegroundCall(payload);
        }
        unawaited(_showLocalNotification(payload, message));
      });

      _openedSubscription = FirebaseMessaging.onMessageOpenedApp.listen(
        (message) => onOpen(_payloadFromMessage(message)),
      );

      _tokenSubscription = messaging.onRegistered.listen(
        (token) => unawaited(_syncToken(repository, token)),
      );
      await messaging.register();
    } on Object catch (error, stackTrace) {
      _logger.warning('push setup failed', error, stackTrace);
      status.value = PushStatus(
        state: PushRegistrationState.failed,
        error: readableError(error),
      );
    }
  }

  Future<void> refreshRegistration(PushRepository repository) async {
    status.value = const PushStatus(state: PushRegistrationState.registering);
    if (!await initializeFirebase()) {
      status.value = const PushStatus(
        state: PushRegistrationState.failed,
        error: 'Firebase could not initialize on this device.',
      );
      return;
    }
    try {
      await _requestPermissions();
      final androidPlugin = _local
          .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin
          >();
      await androidPlugin?.requestNotificationsPermission();
      await FirebaseMessaging.instance.register();
      if (_registeredToken.isNotEmpty) {
        await _syncToken(repository, _registeredToken);
      }
    } on Object catch (error, stackTrace) {
      _logger.warning('push re-registration failed', error, stackTrace);
      status.value = PushStatus(
        state: PushRegistrationState.failed,
        tokenPreview: _previewToken(_registeredToken),
        error: readableError(error),
      );
    }
  }

  Future<void> stop(PushRepository repository) async {
    _started = false;
    await _tokenSubscription?.cancel();
    await _foregroundSubscription?.cancel();
    await _openedSubscription?.cancel();
    _tokenSubscription = null;
    _foregroundSubscription = null;
    _openedSubscription = null;
    final token = _registeredToken;
    _registeredToken = '';
    status.value = const PushStatus();
    if (token.isNotEmpty) {
      try {
        await repository.unregisterToken(token);
      } on Object catch (error, stackTrace) {
        _logger.warning('failed to unregister token', error, stackTrace);
      }
    }
  }

  Future<void> _configureLocalNotifications(
    void Function(NotificationPayload payload) onOpen,
  ) async {
    const androidSettings = AndroidInitializationSettings(
      '@mipmap/ic_launcher',
    );
    const darwinSettings = DarwinInitializationSettings();
    const settings = InitializationSettings(
      android: androidSettings,
      iOS: darwinSettings,
      macOS: darwinSettings,
    );
    await _local.initialize(
      settings: settings,
      onDidReceiveNotificationResponse: (response) {
        final raw = response.payload;
        if (raw == null || raw.isEmpty) return;
        try {
          final decoded = jsonDecode(raw);
          if (decoded is Map<String, Object?>) {
            onOpen(NotificationPayload.fromData(decoded));
          }
        } on Object {
          return;
        }
      },
    );

    final androidPlugin = _local
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >();
    await androidPlugin?.createNotificationChannel(_chatsChannel);
    await androidPlugin?.createNotificationChannel(_callsChannel);
    await androidPlugin?.requestNotificationsPermission();

    final launchDetails = await _local.getNotificationAppLaunchDetails();
    final launchPayload = launchDetails?.notificationResponse?.payload;
    if ((launchDetails?.didNotificationLaunchApp ?? false) &&
        launchPayload != null &&
        launchPayload.isNotEmpty) {
      try {
        final decoded = jsonDecode(launchPayload);
        if (decoded is Map<String, Object?>) {
          onOpen(NotificationPayload.fromData(decoded));
        }
      } on Object {
        return;
      }
    }
  }

  Future<void> _requestPermissions() async {
    await FirebaseMessaging.instance.requestPermission();
  }

  Future<void> _syncToken(PushRepository repository, String token) async {
    _registeredToken = token;
    try {
      await repository.registerToken(
        token: token,
        platform: _platformName(),
        deviceName: defaultTargetPlatform.name,
      );
      status.value = PushStatus(
        state: PushRegistrationState.registered,
        tokenPreview: _previewToken(token),
      );
    } on Object catch (error, stackTrace) {
      _logger.warning('failed to register device token', error, stackTrace);
      status.value = PushStatus(
        state: PushRegistrationState.failed,
        tokenPreview: _previewToken(token),
        error: readableError(error),
      );
    }
  }

  Future<void> _showLocalNotification(
    NotificationPayload payload,
    RemoteMessage message,
  ) async {
    final isCall = payload.kind == NotificationKind.call;
    final title = payload.title.isNotEmpty
        ? payload.title
        : (message.notification?.title ??
              (isCall ? 'Incoming voice call' : 'New activity'));
    final body = payload.body.isNotEmpty
        ? payload.body
        : (message.notification?.body ?? '');
    final channel = isCall ? _callsChannel : _chatsChannel;
    final androidDetails = AndroidNotificationDetails(
      channel.id,
      channel.name,
      channelDescription: channel.description,
      importance: channel.importance,
      priority: isCall ? Priority.max : Priority.high,
      category: isCall ? AndroidNotificationCategory.call : null,
      fullScreenIntent: isCall,
    );
    final darwinDetails = DarwinNotificationDetails(
      interruptionLevel: isCall
          ? InterruptionLevel.timeSensitive
          : InterruptionLevel.active,
    );
    await _local.show(
      id: DateTime.now().millisecondsSinceEpoch.remainder(1 << 30),
      title: title,
      body: body,
      notificationDetails: NotificationDetails(
        android: androidDetails,
        iOS: darwinDetails,
        macOS: darwinDetails,
      ),
      payload: jsonEncode(payload.toData()),
    );
  }

  NotificationPayload _payloadFromMessage(RemoteMessage message) {
    final data = <String, Object?>{
      ...message.data,
      if (message.notification?.title != null)
        'title': message.notification?.title,
      if (message.notification?.body != null)
        'body': message.notification?.body,
    };
    return NotificationPayload.fromData(data);
  }

  String _platformName() => switch (defaultTargetPlatform) {
    TargetPlatform.android => 'android',
    TargetPlatform.iOS => 'ios',
    TargetPlatform.macOS => 'macos',
    _ => 'android',
  };

  String _previewToken(String token) => token.length <= 12
      ? token
      : '${token.substring(0, 6)}…${token.substring(token.length - 4)}';
}
