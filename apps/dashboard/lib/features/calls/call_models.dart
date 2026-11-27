import 'package:equatable/equatable.dart';
import 'package:pocketbase/pocketbase.dart';

const audioTrackName = 'audio';

enum CallStatus { ringing, active, ended }

enum CallSide { owner, visitor }

enum CallPhase { idle, connecting, waiting, connected, failed }

T _enumNamed<T extends Enum>(List<T> values, String name, T fallback) {
  for (final value in values) {
    if (value.name == name) return value;
  }
  return fallback;
}

final class RemoteTrack extends Equatable {
  const new({required this.sessionId, required this.trackName});

  final String sessionId;
  final String trackName;

  @override
  List<Object> get props => [sessionId, trackName];
}

final class CallRecord extends Equatable {
  const new({
    required this.id,
    required this.chatId,
    required this.status,
    required this.caller,
    this.ownerSession = '',
    this.ownerTrack = '',
    this.visitorSession = '',
    this.visitorTrack = '',
  });

  factory fromRecord(RecordModel record) => CallRecord(
    id: record.id,
    chatId: record.getStringValue('chat'),
    status: _enumNamed(
      CallStatus.values,
      record.getStringValue('status'),
      CallStatus.ended,
    ),
    caller: _enumNamed(
      CallSide.values,
      record.getStringValue('caller'),
      CallSide.visitor,
    ),
    ownerSession: record.getStringValue('ownerSession'),
    ownerTrack: record.getStringValue('ownerTrack'),
    visitorSession: record.getStringValue('visitorSession'),
    visitorTrack: record.getStringValue('visitorTrack'),
  );

  final String id;
  final String chatId;
  final CallStatus status;
  final CallSide caller;
  final String ownerSession;
  final String ownerTrack;
  final String visitorSession;
  final String visitorTrack;

  bool get isOpen => status != CallStatus.ended;

  bool get ringingForOwner =>
      status == CallStatus.ringing && caller == CallSide.visitor;

  RemoteTrack? remoteFor(CallSide side) {
    final session = side == CallSide.owner ? visitorSession : ownerSession;
    final track = side == CallSide.owner ? visitorTrack : ownerTrack;
    if (session.isEmpty || track.isEmpty) return null;
    return RemoteTrack(sessionId: session, trackName: track);
  }

  @override
  List<Object> get props => [
    id,
    chatId,
    status,
    caller,
    ownerSession,
    ownerTrack,
    visitorSession,
    visitorTrack,
  ];
}

final class SfuReply extends Equatable {
  const new({
    required this.type,
    required this.sdp,
    required this.requiresRenegotiation,
  });

  factory fromJson(Map<String, Object?> json) {
    final description = json['sessionDescription'];
    final type = description is Map ? description['type'] : null;
    final sdp = description is Map ? description['sdp'] : null;
    return SfuReply(
      type: type is String ? type : '',
      sdp: sdp is String ? sdp : '',
      requiresRenegotiation: json['requiresImmediateRenegotiation'] == true,
    );
  }

  final String type;
  final String sdp;
  final bool requiresRenegotiation;

  bool get hasDescription => type.isNotEmpty && sdp.isNotEmpty;

  @override
  List<Object> get props => [type, sdp, requiresRenegotiation];
}

Map<String, Object?> publishTracksBody({
  required String sdp,
  required String mid,
}) => {
  'sessionDescription': {'type': 'offer', 'sdp': sdp},
  'tracks': [
    {'location': 'local', 'mid': mid, 'trackName': audioTrackName},
  ],
};

Map<String, Object?> pullTracksBody(RemoteTrack track) => {
  'tracks': [
    {
      'location': 'remote',
      'sessionId': track.sessionId,
      'trackName': track.trackName,
    },
  ],
};

Map<String, Object?> answerBody(String sdp) => {
  'sessionDescription': {'type': 'answer', 'sdp': sdp},
};
