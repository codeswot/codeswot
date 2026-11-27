import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:codeswot_dashboard/features/content/content_list_cubit.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

final class ChatsState extends Equatable {
  const new({
    this.status = LoadStatus.loading,
    this.messages = const [],
    this.error = '',
  });

  final LoadStatus status;
  final List<ChatMessage> messages;
  final String error;

  List<ChatSummary> get chats => summarizeChats(messages);

  int get awaitingReply => chats.where((chat) => chat.awaitingReply).length;

  @override
  List<Object> get props => [status, messages, error];
}

class ChatsCubit extends Cubit<ChatsState> {
  new(this._repository) : super(const ChatsState());

  final ChatRepository _repository;
  UnsubscribeFunc? _unsubscribe;

  Future<void> start() async {
    try {
      _unsubscribe = await _repository.watch(_apply);
      final messages = await _repository.recentMessages();
      emit(ChatsState(status: LoadStatus.ready, messages: messages));
    } on Object catch (error) {
      emit(ChatsState(status: LoadStatus.failed, error: readableError(error)));
    }
  }

  void _apply(MessageChange change, ChatMessage message) {
    if (isClosed) return;
    emit(
      ChatsState(
        status: state.status,
        messages: applyMessageChange(state.messages, change, message),
      ),
    );
  }

  @override
  Future<void> close() async {
    await _unsubscribe?.call();
    await super.close();
  }
}

final class ChatThreadState extends Equatable {
  const new({
    this.status = LoadStatus.loading,
    this.messages = const [],
    this.sending = false,
    this.error = '',
  });

  final LoadStatus status;
  final List<ChatMessage> messages;
  final bool sending;
  final String error;

  ChatThreadState copyWith({
    LoadStatus? status,
    List<ChatMessage>? messages,
    bool? sending,
    String? error,
  }) => ChatThreadState(
    status: status ?? this.status,
    messages: messages ?? this.messages,
    sending: sending ?? this.sending,
    error: error ?? this.error,
  );

  @override
  List<Object> get props => [status, messages, sending, error];
}

class ChatThreadCubit extends Cubit<ChatThreadState> {
  new(this._repository, this.chatId) : super(const ChatThreadState());

  final ChatRepository _repository;
  final String chatId;
  UnsubscribeFunc? _unsubscribe;

  Future<void> start() async {
    try {
      _unsubscribe = await _repository.watch(_apply, chatId: chatId);
      final loaded = await _repository.thread(chatId);
      final merged = state.messages.fold(
        loaded,
        (messages, received) =>
            applyMessageChange(messages, MessageChange.create, received),
      );
      emit(state.copyWith(status: LoadStatus.ready, messages: merged));
    } on Object catch (error) {
      emit(
        state.copyWith(status: LoadStatus.failed, error: readableError(error)),
      );
    }
  }

  void _apply(MessageChange change, ChatMessage message) {
    if (isClosed) return;
    emit(
      state.copyWith(
        messages: applyMessageChange(state.messages, change, message),
      ),
    );
  }

  Future<bool> reply(String content) async {
    final trimmed = content.trim();
    if (trimmed.isEmpty || state.sending) return false;
    emit(state.copyWith(sending: true, error: ''));
    try {
      await _repository.reply(chatId, trimmed);
      emit(state.copyWith(sending: false));
      return true;
    } on Object catch (error) {
      emit(state.copyWith(sending: false, error: readableError(error)));
      return false;
    }
  }

  @override
  Future<void> close() async {
    await _unsubscribe?.call();
    await super.close();
  }
}
