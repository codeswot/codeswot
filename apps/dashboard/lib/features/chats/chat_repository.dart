import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:pocketbase/pocketbase.dart';

typedef MessageListener = void Function(
  MessageChange change,
  ChatMessage message,
);

class ChatRepository {
  const new(this._backend);

  static const recentMessageLimit = 500;

  final PocketBase _backend;

  RecordService get _messages => _backend.collection('messages');

  Future<List<ChatMessage>> recentMessages() async {
    final page = await _messages.getList(
      perPage: recentMessageLimit,
      sort: '-created,-@rowid',
    );
    return page.items.reversed.map(ChatMessage.fromRecord).toList();
  }

  Future<List<ChatMessage>> thread(String chatId) async {
    final records = await _messages.getFullList(
      filter: _backend.filter('chat = {:chat}', {'chat': chatId}),
      sort: 'created,@rowid',
    );
    return records.map(ChatMessage.fromRecord).toList();
  }

  Future<void> reply(String chatId, String content) => _messages.create(
    body: {
      'chat': chatId,
      'sender': Sender.owner.name,
      'kind': MessageKind.text.name,
      'content': content,
    },
  );

  Future<UnsubscribeFunc> watch(MessageListener listener, {String? chatId}) {
    return _messages.subscribe(
      '*',
      (event) {
        final change = messageChangeFrom(event.action);
        final record = event.record;
        if (change == null || record == null) return;
        listener(change, ChatMessage.fromRecord(record));
      },
      filter: chatId == null
          ? null
          : _backend.filter('chat = {:chat}', {'chat': chatId}),
    );
  }
}
