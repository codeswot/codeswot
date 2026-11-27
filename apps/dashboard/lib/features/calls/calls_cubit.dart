import 'dart:async';

import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/calls/call_media.dart';
import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

final class CallsState extends Equatable {
  const new({
    this.incoming,
    this.activeId = '',
    this.active,
    this.phase = CallPhase.idle,
    this.muted = false,
    this.error = '',
  });

  final CallRecord? incoming;
  final String activeId;
  final CallRecord? active;
  final CallPhase phase;
  final bool muted;
  final String error;

  bool get inCall => activeId.isNotEmpty;

  CallsState copyWith({
    CallRecord? incoming,
    String? activeId,
    CallRecord? active,
    CallPhase? phase,
    bool? muted,
    String? error,
  }) => CallsState(
    incoming: incoming ?? this.incoming,
    activeId: activeId ?? this.activeId,
    active: active ?? this.active,
    phase: phase ?? this.phase,
    muted: muted ?? this.muted,
    error: error ?? this.error,
  );

  @override
  List<Object?> get props => [incoming, activeId, active, phase, muted, error];
}

typedef CallMediaFactory = CallMedia Function();

class CallsCubit extends Cubit<CallsState> {
  new(this._api, this._newMedia) : super(const CallsState());

  final CallApi _api;
  final CallMediaFactory _newMedia;
  CallMedia? _media;
  RemoteTrack? _received;
  UnsubscribeFunc? _unsubscribe;

  Future<void> start() async {
    try {
      _unsubscribe = await _api.watch(_onCallChanged);
    } on Object catch (error) {
      emit(state.copyWith(error: readableError(error)));
    }
  }

  void _onCallChanged(CallRecord call) {
    if (isClosed) return;
    if (state.activeId == call.id) {
      unawaited(_followActive(call));
      return;
    }
    if (!state.inCall && call.ringingForOwner) {
      emit(state.copyWith(incoming: call));
      return;
    }
    if (state.incoming?.id == call.id && !call.ringingForOwner) {
      emit(
        CallsState(
          activeId: state.activeId,
          active: state.active,
          phase: state.phase,
          muted: state.muted,
        ),
      );
    }
  }

  Future<void> callChat(String chatId) async {
    if (state.inCall) return;
    try {
      await _join(await _api.start(chatId));
    } on Object catch (error) {
      await _fail(error);
    }
  }

  Future<void> accept() async {
    final incoming = state.incoming;
    if (incoming == null || state.inCall) return;
    await _join(incoming.id);
  }

  Future<void> decline() async {
    final incoming = state.incoming;
    if (incoming == null) return;
    emit(const CallsState());
    try {
      await _api.end(incoming.id);
    } on Object catch (error) {
      emit(state.copyWith(error: readableError(error)));
    }
  }

  Future<void> _join(String callId) async {
    final media = _newMedia();
    _media = media;
    _received = null;
    emit(CallsState(activeId: callId, phase: CallPhase.connecting));
    try {
      await media.connect(callId);
      await _followActive(await _api.find(callId));
    } on Object catch (error) {
      await _fail(error);
    }
  }

  Future<void> _followActive(CallRecord call) async {
    if (isClosed || state.activeId != call.id) return;
    if (!call.isOpen) {
      await _reset();
      return;
    }
    final remote = call.remoteFor(CallSide.owner);
    final media = _media;
    if (remote == null || media == null || remote == _received) {
      emit(state.copyWith(active: call, phase: CallPhase.waiting));
      return;
    }
    _received = remote;
    try {
      await media.receive(remote);
      emit(state.copyWith(active: call, phase: CallPhase.connected));
    } on Object catch (error) {
      await _fail(error);
    }
  }

  void toggleMute() {
    final muted = !state.muted;
    _media?.setMuted(muted: muted);
    emit(state.copyWith(muted: muted));
  }

  Future<void> hangUp() async {
    final activeId = state.activeId;
    await _reset();
    if (activeId.isEmpty) return;
    try {
      await _api.end(activeId);
    } on Object catch (error) {
      emit(state.copyWith(error: readableError(error)));
    }
  }

  Future<void> _fail(Object error) async {
    final activeId = state.activeId;
    await _closeMedia();
    if (activeId.isNotEmpty) unawaited(_endQuietly(activeId));
    if (!isClosed) {
      emit(CallsState(phase: CallPhase.failed, error: readableError(error)));
    }
  }

  Future<void> _endQuietly(String callId) async {
    try {
      await _api.end(callId);
    } on Object {
      return;
    }
  }

  Future<void> _reset() async {
    await _closeMedia();
    if (!isClosed) emit(const CallsState());
  }

  Future<void> _closeMedia() async {
    final media = _media;
    _media = null;
    _received = null;
    await media?.close();
  }

  @override
  Future<void> close() async {
    await _unsubscribe?.call();
    await _closeMedia();
    await super.close();
  }
}
