import 'dart:async';

import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';

abstract interface class CallMedia {
  Future<void> connect(String callId);

  Future<void> receive(RemoteTrack track);

  void setMuted({required bool muted});

  Future<void> setSpeaker({required bool enabled});

  Future<void> close();
}

class WebRtcCallMedia implements CallMedia {
  new(this._api);

  static const _gatheringTimeout = Duration(seconds: 2);

  final CallApi _api;
  RTCPeerConnection? _connection;
  MediaStream? _microphone;
  String _callId = '';

  RTCPeerConnection get _activeConnection {
    final connection = _connection;
    if (connection == null) throw StateError('The call is not connected.');
    return connection;
  }

  @override
  Future<void> connect(String callId) async {
    _callId = callId;
    final connection = await createPeerConnection({
      'iceServers': await _api.iceServers(callId),
      'bundlePolicy': 'max-bundle',
      'sdpSemantics': 'unified-plan',
    });
    _connection = connection;
    final microphone = await navigator.mediaDevices.getUserMedia({
      'audio': true,
      'video': false,
    });
    _microphone = microphone;
    final track = microphone.getAudioTracks().firstOrNull;
    if (track == null) throw StateError('No microphone is available.');
    await connection.addTransceiver(
      track: track,
      kind: RTCRtpMediaType.RTCRtpMediaTypeAudio,
      init: RTCRtpTransceiverInit(direction: TransceiverDirection.SendOnly),
    );
    await _api.createSession(callId);
    await connection.setLocalDescription(await connection.createOffer());
    final offer = await _gatheredDescription(connection);
    final transceivers = await connection.getTransceivers();
    final mid = transceivers.firstOrNull?.mid ?? '';
    final reply = await _api.tracks(
      callId,
      publishTracksBody(sdp: offer, mid: mid),
    );
    await _apply(connection, reply);
  }

  @override
  Future<void> receive(RemoteTrack track) async {
    final connection = _activeConnection;
    final reply = await _api.tracks(_callId, pullTracksBody(track));
    if (!reply.requiresRenegotiation) return;
    await _apply(connection, reply);
    await connection.setLocalDescription(await connection.createAnswer());
    final answer = await _gatheredDescription(connection);
    await _api.renegotiate(_callId, answerBody(answer));
  }

  Future<void> _apply(RTCPeerConnection connection, SfuReply reply) async {
    if (!reply.hasDescription) {
      throw StateError('The call server sent no session description.');
    }
    await connection.setRemoteDescription(
      RTCSessionDescription(reply.sdp, reply.type),
    );
  }

  Future<String> _gatheredDescription(RTCPeerConnection connection) async {
    final gathered = Completer<void>();
    connection.onIceGatheringState = (state) {
      if (state == RTCIceGatheringState.RTCIceGatheringStateComplete &&
          !gathered.isCompleted) {
        gathered.complete();
      }
    };
    if (connection.iceGatheringState ==
        RTCIceGatheringState.RTCIceGatheringStateComplete) {
      gathered.complete();
    }
    await gathered.future.timeout(_gatheringTimeout, onTimeout: () {});
    final description = await connection.getLocalDescription();
    return description?.sdp ?? '';
  }

  @override
  void setMuted({required bool muted}) {
    for (final track in _microphone?.getAudioTracks() ?? <MediaStreamTrack>[]) {
      track.enabled = !muted;
    }
  }

  @override
  Future<void> setSpeaker({required bool enabled}) async {
    if (kIsWeb || defaultTargetPlatform == TargetPlatform.macOS) return;
    try {
      await Helper.setSpeakerphoneOn(enabled);
    } on Object {
      return;
    }
  }

  @override
  Future<void> close() async {
    for (final track in _microphone?.getTracks() ?? <MediaStreamTrack>[]) {
      await track.stop();
    }
    await _microphone?.dispose();
    await _connection?.close();
    _microphone = null;
    _connection = null;
  }
}
