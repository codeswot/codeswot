import 'package:equatable/equatable.dart';

enum NotificationKind { chat, call, inbox, unknown }

final class NotificationPayload extends Equatable {
  const new({
    required this.kind,
    this.chatId = '',
    this.callId = '',
    this.title = '',
    this.body = '',
  });

  factory fromData(Map<String, Object?> data) {
    final type = _readString(data['type']);
    final kind = switch (type) {
      'chat' => NotificationKind.chat,
      'call' => NotificationKind.call,
      'inbox' => NotificationKind.inbox,
      _ => NotificationKind.unknown,
    };
    return NotificationPayload(
      kind: kind,
      chatId: _readString(data['chatId']),
      callId: _readString(data['callId']),
      title: _readString(data['title']),
      body: _readString(data['body']),
    );
  }

  final NotificationKind kind;
  final String chatId;
  final String callId;
  final String title;
  final String body;

  Map<String, Object?> toData() => {
    'type': kind.name,
    if (chatId.isNotEmpty) 'chatId': chatId,
    if (callId.isNotEmpty) 'callId': callId,
    if (title.isNotEmpty) 'title': title,
    if (body.isNotEmpty) 'body': body,
  };

  @override
  List<Object> get props => [kind, chatId, callId, title, body];
}

String _readString(Object? value) => value is String ? value : '';

String? routeForPayload(NotificationPayload payload) => switch (payload.kind) {
  NotificationKind.chat when payload.chatId.isNotEmpty =>
    '/chats/${payload.chatId}',
  NotificationKind.inbox => '/inbox',
  _ => null,
};
