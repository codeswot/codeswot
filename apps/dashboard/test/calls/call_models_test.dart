import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pocketbase/pocketbase.dart';

void main() {
  CallRecord call({
    CallStatus status = CallStatus.ringing,
    CallSide caller = CallSide.visitor,
    String visitorSession = '',
    String visitorTrack = '',
  }) => CallRecord(
    id: 'call1',
    chatId: 'chat1',
    status: status,
    caller: caller,
    visitorSession: visitorSession,
    visitorTrack: visitorTrack,
  );

  test('fromRecord reads the call fields', () {
    final record = CallRecord.fromRecord(
      RecordModel.fromJson({
        'id': 'call1',
        'chat': 'chat1',
        'status': 'active',
        'caller': 'owner',
        'visitorSession': 's1',
        'visitorTrack': 'audio',
      }),
    );
    expect(record.status, CallStatus.active);
    expect(record.caller, CallSide.owner);
    expect(record.remoteFor(CallSide.owner), isNotNull);
  });

  test('an unknown status is treated as ended', () {
    final record = CallRecord.fromRecord(
      RecordModel.fromJson({'id': 'x', 'status': 'weird'}),
    );
    expect(record.isOpen, isFalse);
  });

  test('only a ringing call from a visitor rings for the owner', () {
    expect(call().ringingForOwner, isTrue);
    expect(call(caller: CallSide.owner).ringingForOwner, isFalse);
    expect(call(status: CallStatus.active).ringingForOwner, isFalse);
  });

  test('the remote track appears once the other side has published', () {
    expect(call(visitorSession: 's1').remoteFor(CallSide.owner), isNull);
    expect(
      call(
        visitorSession: 's1',
        visitorTrack: 'audio',
      ).remoteFor(CallSide.owner),
      const RemoteTrack(sessionId: 's1', trackName: 'audio'),
    );
  });

  test('request bodies match the Cloudflare SFU format', () {
    expect(publishTracksBody(sdp: 'v=0', mid: '0'), {
      'sessionDescription': {'type': 'offer', 'sdp': 'v=0'},
      'tracks': [
        {'location': 'local', 'mid': '0', 'trackName': 'audio'},
      ],
    });
    expect(
      pullTracksBody(const RemoteTrack(sessionId: 's1', trackName: 'audio')),
      {
        'tracks': [
          {'location': 'remote', 'sessionId': 's1', 'trackName': 'audio'},
        ],
      },
    );
    expect(answerBody('v=1'), {
      'sessionDescription': {'type': 'answer', 'sdp': 'v=1'},
    });
  });

  test('SfuReply reads the description and renegotiation flag', () {
    final reply = SfuReply.fromJson(const {
      'requiresImmediateRenegotiation': true,
      'sessionDescription': {'type': 'offer', 'sdp': 'v=0'},
    });
    expect(reply.requiresRenegotiation, isTrue);
    expect(reply.hasDescription, isTrue);
    expect(SfuReply.fromJson(const {}).hasDescription, isFalse);
  });
}
