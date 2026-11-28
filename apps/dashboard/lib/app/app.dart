import 'dart:async';

import 'package:codeswot_dashboard/app/router.dart';
import 'package:codeswot_dashboard/app/theme.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:codeswot_dashboard/features/auth/biometric_auth.dart';
import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/calls/call_media.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_cubits.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/inbox/inbox.dart';
import 'package:codeswot_dashboard/features/notifications/notification_payload.dart';
import 'package:codeswot_dashboard/features/notifications/push_repository.dart';
import 'package:codeswot_dashboard/features/notifications/push_service.dart';
import 'package:codeswot_dashboard/shared/started.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:pocketbase/pocketbase.dart';

class DashboardApp extends StatelessWidget {
  const new({
    required this.backend,
    this.biometricAuth = const DisabledBiometricAuth(),
    this.biometricPreferences,
    super.key,
  });

  final PocketBase backend;
  final BiometricAuth biometricAuth;
  final BiometricPreferences? biometricPreferences;

  @override
  Widget build(BuildContext context) {
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider(create: (_) => AuthRepository(backend)),
        RepositoryProvider(create: (_) => ContentRepository(backend)),
        RepositoryProvider(create: (_) => InboxRepository(backend)),
        RepositoryProvider(create: (_) => ChatRepository(backend)),
        RepositoryProvider(create: (_) => PushRepository(backend)),
        RepositoryProvider(
          create: (_) => PushService(),
          dispose: (service) => service.status.dispose(),
        ),
        RepositoryProvider.value(value: backend),
      ],
      child: BlocProvider(
        create: (context) => started(
          AuthCubit(
            context.read<AuthRepository>(),
            biometricAuth: biometricAuth,
            biometricPreferences: biometricPreferences,
          ),
          (cubit) => cubit.refreshSession(),
        ),
        child: const _RoutedApp(),
      ),
    );
  }
}

class _RoutedApp extends StatefulWidget {
  const new();

  @override
  State<_RoutedApp> createState() => _RoutedAppState();
}

class _RoutedAppState extends State<_RoutedApp> {
  final AuthListenable _authListenable = AuthListenable();
  GoRouter? _router;

  GoRouter _routerFor(AuthCubit auth) {
    _authListenable.follow(auth);
    return _router ??= buildRouter(auth, _authListenable);
  }

  @override
  void dispose() {
    _authListenable.dispose();
    _router?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final router = _routerFor(context.read<AuthCubit>());
    return MaterialApp.router(
      title: 'codeswot dashboard',
      theme: buildTheme(),
      routerConfig: router,
      builder: (context, child) => BlocBuilder<AuthCubit, AuthState>(
        buildWhen: (previous, current) =>
            previous.isSignedIn != current.isSignedIn,
        builder: (context, auth) => auth.isSignedIn
            ? _LiveData(
                router: router,
                child: child ?? const SizedBox.shrink(),
              )
            : child ?? const SizedBox.shrink(),
      ),
    );
  }
}

class _LiveData extends StatelessWidget {
  const new({required this.router, required this.child});

  final GoRouter router;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(
          create: (context) => started(
            ChatsCubit(context.read<ChatRepository>()),
            (cubit) => cubit.start(),
          ),
        ),
        BlocProvider(
          create: (context) => started(
            InboxCubit(context.read<InboxRepository>()),
            (cubit) => cubit.start(),
          ),
        ),
        BlocProvider(
          create: (context) {
            final api = CallApi(context.read<PocketBase>());
            return started(
              CallsCubit(api, () => WebRtcCallMedia(api)),
              (cubit) => cubit.start(),
            );
          },
        ),
      ],
      child: _PushCoordinator(router: router, child: child),
    );
  }
}

class _PushCoordinator extends StatefulWidget {
  const new({required this.router, required this.child});

  final GoRouter router;
  final Widget child;

  @override
  State<_PushCoordinator> createState() => _PushCoordinatorState();
}

class _PushCoordinatorState extends State<_PushCoordinator> {
  PushService? _push;
  PushRepository? _repository;
  bool _initialized = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) return;
    _initialized = true;
    final push = context.read<PushService>();
    final repository = context.read<PushRepository>();
    final calls = context.read<CallsCubit>();
    _push = push;
    _repository = repository;
    unawaited(
      push.start(
        repository: repository,
        onForegroundCall: (payload) {
          if (payload.callId.isNotEmpty) {
            unawaited(calls.inspectCall(payload.callId));
          }
        },
        onOpen: (payload) {
          if (payload.kind == NotificationKind.call) {
            if (payload.callId.isNotEmpty) {
              unawaited(calls.inspectCall(payload.callId));
            }
            return;
          }
          final route = routeForPayload(payload);
          if (route != null) widget.router.go(route);
        },
      ),
    );
  }

  @override
  void dispose() {
    final push = _push;
    final repository = _repository;
    if (push != null && repository != null) {
      unawaited(push.stop(repository));
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
