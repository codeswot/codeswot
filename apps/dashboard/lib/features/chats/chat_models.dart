import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:equatable/equatable.dart';
import 'package:pocketbase/pocketbase.dart';

enum Sender { owner, visitor }

enum MessageKind { text, call }

enum MessageChange { create, update, delete }

final class ChatMessage extends Equatable {
  const new({
    required this.id,
    required this.chatId,
    required this.content,
    required this.sender,
    required this.kind,
    required this.created,
  });

  factory fromRecord(RecordModel record) => ChatMessage(
    id: record.id,
    chatId: record.getStringValue('chat'),
    content: record.getStringValue('content'),
    sender: record.getStringValue('sender') == Sender.owner.name
        ? Sender.owner
        : Sender.visitor,
    kind: record.getStringValue('kind') == MessageKind.call.name
        ? MessageKind.call
        : MessageKind.text,
    created:
        parseStoredDate(record.getStringValue('created')) ??
        DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
  );

  final String id;
  final String chatId;
  final String content;
  final Sender sender;
  final MessageKind kind;
  final DateTime created;

  bool get fromOwner => sender == Sender.owner;

  @override
  List<Object> get props => [id, chatId, content, sender, kind, created];
}

final class ChatSummary extends Equatable {
  const new({required this.chatId, required this.latest});

  final String chatId;
  final ChatMessage latest;

  bool get awaitingReply => !latest.fromOwner;

  @override
  List<Object> get props => [chatId, latest];
}

MessageChange? messageChangeFrom(String action) {
  for (final change in MessageChange.values) {
    if (change.name == action) return change;
  }
  return null;
}

List<ChatMessage> applyMessageChange(
  List<ChatMessage> messages,
  MessageChange change,
  ChatMessage message,
) {
  final others = [
    for (final existing in messages)
      if (existing.id != message.id) existing,
  ];
  return switch (change) {
    MessageChange.delete => others,
    MessageChange.create || MessageChange.update => [
      ...others,
      message,
    ]..sort((first, second) => first.created.compareTo(second.created)),
  };
}

List<ChatSummary> summarizeChats(Iterable<ChatMessage> messages) {
  final latestByChat = <String, ChatMessage>{};
  for (final message in messages) {
    final current = latestByChat[message.chatId];
    if (current == null || !message.created.isBefore(current.created)) {
      latestByChat[message.chatId] = message;
    }
  }
  return [
    for (final MapEntry(key: chatId, value: latest) in latestByChat.entries)
      ChatSummary(chatId: chatId, latest: latest),
  ]..sort(
    (first, second) => second.latest.created.compareTo(first.latest.created),
  );
}
