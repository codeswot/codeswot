import 'dart:async';

import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/content/content_list_cubit.dart';
import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

final class ContactMessage extends Equatable {
  const new({
    required this.id,
    required this.name,
    required this.email,
    required this.message,
    required this.read,
    required this.created,
  });

  factory fromRecord(RecordModel record) => ContactMessage(
    id: record.id,
    name: record.getStringValue('name'),
    email: record.getStringValue('email'),
    message: record.getStringValue('message'),
    read: record.getBoolValue('read'),
    created:
        parseStoredDate(record.getStringValue('created')) ??
        DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
  );

  final String id;
  final String name;
  final String email;
  final String message;
  final bool read;
  final DateTime created;

  ContactMessage markedRead() => ContactMessage(
    id: id,
    name: name,
    email: email,
    message: message,
    read: true,
    created: created,
  );

  @override
  List<Object> get props => [id, name, email, message, read, created];
}

class InboxRepository {
  const new(this._backend);

  final PocketBase _backend;

  RecordService get _contacts => _backend.collection('contacts');

  Future<List<ContactMessage>> list() async {
    final records = await _contacts.getFullList(sort: '-created');
    return records.map(ContactMessage.fromRecord).toList();
  }

  Future<void> markRead(String id) =>
      _contacts.update(id, body: const {'read': true});

  Future<void> delete(String id) => _contacts.delete(id);

  Future<UnsubscribeFunc> watch(void Function() onChange) =>
      _contacts.subscribe('*', (_) => onChange());
}

final class InboxState extends Equatable {
  const new({
    this.status = LoadStatus.loading,
    this.messages = const [],
    this.error = '',
  });

  final LoadStatus status;
  final List<ContactMessage> messages;
  final String error;

  int get unread => messages.where((message) => !message.read).length;

  @override
  List<Object> get props => [status, messages, error];
}

class InboxCubit extends Cubit<InboxState> {
  new(this._repository) : super(const InboxState());

  final InboxRepository _repository;
  UnsubscribeFunc? _unsubscribe;

  Future<void> start() async {
    await load();
    try {
      _unsubscribe = await _repository.watch(() => unawaited(load()));
    } on Object catch (error) {
      emit(_withError(readableError(error)));
    }
  }

  Future<void> load() async {
    if (isClosed) return;
    try {
      final messages = await _repository.list();
      if (isClosed) return;
      emit(InboxState(status: LoadStatus.ready, messages: messages));
    } on Object catch (error) {
      emit(
        InboxState(
          status: state.messages.isEmpty ? LoadStatus.failed : state.status,
          messages: state.messages,
          error: readableError(error),
        ),
      );
    }
  }

  Future<void> markRead(ContactMessage message) async {
    if (message.read) return;
    emit(
      InboxState(
        status: state.status,
        messages: [
          for (final existing in state.messages)
            if (existing.id == message.id) existing.markedRead() else existing,
        ],
      ),
    );
    try {
      await _repository.markRead(message.id);
    } on Object catch (error) {
      emit(_withError(readableError(error)));
    }
  }

  Future<void> delete(String id) async {
    try {
      await _repository.delete(id);
      emit(
        InboxState(
          status: state.status,
          messages: [
            for (final message in state.messages)
              if (message.id != id) message,
          ],
        ),
      );
    } on Object catch (error) {
      emit(_withError(readableError(error)));
    }
  }

  InboxState _withError(String error) =>
      InboxState(status: state.status, messages: state.messages, error: error);

  @override
  Future<void> close() async {
    await _unsubscribe?.call();
    await super.close();
  }
}
