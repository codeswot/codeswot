import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pocketbase/pocketbase.dart';

ChatMessage _message(
  String id, {
  String chatId = 'chat1',
  Sender sender = Sender.visitor,
  int minute = 0,
  String content = 'hi',
}) => ChatMessage(
  id: id,
  chatId: chatId,
  content: content,
  sender: sender,
  kind: MessageKind.text,
  created: DateTime.utc(2026, 11, 12, 10, minute),
);

void main() {
  group('applyMessageChange', () {
    final existing = [_message('a'), _message('b', minute: 1)];

    test('adds a new message in time order', () {
      final updated = applyMessageChange(
        existing,
        MessageChange.create,
        _message('early'),
      );
      expect(updated.map((message) => message.id), ['a', 'early', 'b']);
    });

    test('never duplicates a message', () {
      final updated = applyMessageChange(
        existing,
        MessageChange.create,
        _message('a'),
      );
      expect(updated, hasLength(2));
    });

    test('replaces an updated message', () {
      final updated = applyMessageChange(
        existing,
        MessageChange.update,
        _message('a', content: 'edited'),
      );
      expect(updated.first.content, 'edited');
    });

    test('removes a deleted message', () {
      final updated = applyMessageChange(
        existing,
        MessageChange.delete,
        _message('a'),
      );
      expect(updated.map((message) => message.id), ['b']);
    });
  });

  group('summarizeChats', () {
    test('keeps the latest message per chat, newest chat first', () {
      final summaries = summarizeChats([
        _message('1', minute: 1),
        _message('2', chatId: 'chat2', minute: 5),
        _message('3', minute: 3, sender: Sender.owner),
      ]);

      expect(summaries.map((summary) => summary.chatId), ['chat2', 'chat1']);
      expect(summaries.last.latest.id, '3');
    });

    test('breaks a timestamp tie in favour of the later message', () {
      final summaries = summarizeChats([
        _message('greeting', sender: Sender.owner),
        _message('question'),
      ]);

      expect(summaries.single.latest.id, 'question');
      expect(summaries.single.awaitingReply, isTrue);
    });

    test('flags chats whose last message came from the visitor', () {
      final summaries = summarizeChats([
        _message('1', sender: Sender.owner),
        _message('2', chatId: 'chat2'),
      ]);

      expect(
        {
          for (final summary in summaries)
            summary.chatId: summary.awaitingReply,
        },
        {'chat1': false, 'chat2': true},
      );
    });
  });

  test('messageChangeFrom maps realtime actions', () {
    expect(messageChangeFrom('create'), MessageChange.create);
    expect(messageChangeFrom('delete'), MessageChange.delete);
    expect(messageChangeFrom('unknown'), isNull);
  });

  test('ChatMessage.fromRecord reads sender, kind and time', () {
    final message = ChatMessage.fromRecord(
      RecordModel.fromJson({
        'id': 'm1',
        'chat': 'chat1',
        'content': '',
        'sender': 'owner',
        'kind': 'call',
        'created': '2026-11-12 10:00:00.000Z',
      }),
    );

    expect(message.fromOwner, isTrue);
    expect(message.kind, MessageKind.call);
    expect(message.created, DateTime.utc(2026, 11, 12, 10));
  });
}
