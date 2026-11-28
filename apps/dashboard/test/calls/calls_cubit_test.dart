import 'dart:async';

import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/calls/call_media.dart';
import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';

class _MockCallApi extends Mock implements CallApi;

class _MockCallMedia extends Mock implements CallMedia;

const _ringing = CallRecord(
  id: 'call1',
  chatId: 'chat1',
  status: CallStatus.ringing,
  caller: CallSide.visitor,
  visitorSession: 's-visitor',
  visitorTrack: 'audio',
);

const _remote = RemoteTrack(sessionId: 's-visitor', trackName: 'audio');

void main() {
  late _MockCallApi api;
  late _MockCallMedia media;
  late void Function(CallRecord call) pushUpdate;

  setUpAll(() => registerFallbackValue(_remote));

  setUp(() {
    api = _MockCallApi();
    media = _MockCallMedia();
    when(() => api.watch(any())).thenAnswer((invocation) async {
      pushUpdate =
          invocation.positionalArguments.first as void Function(CallRecord);
      return () async {};
    });
    when(() => api.findRinging()).thenAnswer((_) async => null);
    when(() => media.connect(any())).thenAnswer((_) async {});
    when(() => media.receive(any())).thenAnswer((_) async {});
    when(() => media.setSpeaker(enabled: any(named: 'enabled'))).thenAnswer(
      (_) async {},
    );
    when(() => media.close()).thenAnswer((_) async {});
    when(() => api.end(any())).thenAnswer((_) async {});
  });

  CallsCubit build() => CallsCubit(api, () => media);

  blocTest<CallsCubit, CallsState>(
    'a visitor ringing shows as an incoming call',
    build: build,
    act: (cubit) async {
      await cubit.start();
      pushUpdate(_ringing);
    },
    verify: (cubit) => expect(cubit.state.incoming, _ringing),
  );

  blocTest<CallsCubit, CallsState>(
    'start surfaces an already-ringing visitor call',
    build: () {
      when(() => api.findRinging()).thenAnswer((_) async => _ringing);
      return build();
    },
    act: (cubit) => cubit.start(),
    verify: (cubit) => expect(cubit.state.incoming, _ringing),
  );

  blocTest<CallsCubit, CallsState>(
    'inspectCall loads a ringing call from a notification',
    build: () {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      return build();
    },
    act: (cubit) => cubit.inspectCall('call1'),
    verify: (cubit) => expect(cubit.state.incoming, _ringing),
  );

  blocTest<CallsCubit, CallsState>(
    'answering connects, sets connectedAt, and receives the visitor audio',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
    },
    verify: (cubit) {
      verify(() => media.connect('call1')).called(1);
      verify(() => media.receive(_remote)).called(1);
      expect(cubit.state.phase, CallPhase.connected);
      expect(cubit.state.activeId, 'call1');
      expect(cubit.state.connectedAt, isNotNull);
    },
  );

  blocTest<CallsCubit, CallsState>(
    'calling a visitor waits until they publish their audio',
    build: build,
    act: (cubit) async {
      when(() => api.start('chat1')).thenAnswer((_) async => 'call1');
      when(() => api.find('call1')).thenAnswer(
        (_) async => const CallRecord(
          id: 'call1',
          chatId: 'chat1',
          status: CallStatus.ringing,
          caller: CallSide.owner,
        ),
      );
      await cubit.start();
      await cubit.callChat('chat1');
    },
    verify: (cubit) {
      expect(cubit.state.phase, CallPhase.waiting);
      verifyNever(() => media.receive(any()));
    },
  );

  blocTest<CallsCubit, CallsState>(
    'the visitor audio is received only once',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      pushUpdate(_ringing);
      await Future<void>.delayed(Duration.zero);
    },
    verify: (_) => verify(() => media.receive(_remote)).called(1),
  );

  blocTest<CallsCubit, CallsState>(
    'the other side hanging up ends the call',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      pushUpdate(
        const CallRecord(
          id: 'call1',
          chatId: 'chat1',
          status: CallStatus.ended,
          caller: CallSide.visitor,
        ),
      );
      await Future<void>.delayed(Duration.zero);
    },
    verify: (cubit) {
      expect(cubit.state.inCall, isFalse);
      verify(() => media.close()).called(1);
    },
  );

  blocTest<CallsCubit, CallsState>(
    'hanging up closes the media and ends the call on the backend',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      await cubit.hangUp();
    },
    verify: (cubit) {
      verify(() => media.close()).called(1);
      verify(() => api.end('call1')).called(1);
      expect(cubit.state, const CallsState());
    },
  );

  blocTest<CallsCubit, CallsState>(
    'declining ends the call without touching the microphone',
    build: build,
    act: (cubit) async {
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.decline();
    },
    verify: (cubit) {
      verify(() => api.end('call1')).called(1);
      verifyNever(() => media.connect(any()));
      expect(cubit.state.incoming, isNull);
    },
  );

  blocTest<CallsCubit, CallsState>(
    'a failure while connecting reports the reason and releases the call',
    build: build,
    act: (cubit) async {
      when(() => api.start('chat1')).thenThrow(
        ClientException(
          statusCode: 503,
          response: {'message': 'Calls are not available right now.'},
        ),
      );
      await cubit.start();
      await cubit.callChat('chat1');
    },
    verify: (cubit) {
      expect(cubit.state.phase, CallPhase.failed);
      expect(cubit.state.error, 'Calls are not available right now.');
      expect(cubit.state.inCall, isFalse);
    },
  );

  blocTest<CallsCubit, CallsState>(
    'mute toggles the microphone',
    build: build,
    act: (cubit) {
      cubit
        ..toggleMute()
        ..toggleMute();
    },
    verify: (cubit) => expect(cubit.state.muted, isFalse),
  );

  blocTest<CallsCubit, CallsState>(
    'toggleSpeaker updates state and media speaker setting',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      await cubit.toggleSpeaker();
    },
    verify: (cubit) {
      verify(() => media.setSpeaker(enabled: true)).called(1);
      expect(cubit.state.speakerOn, isTrue);
    },
  );

  blocTest<CallsCubit, CallsState>(
    'minimize and expand toggle minimized during an active call',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      cubit.minimize();
      expect(cubit.state.minimized, isTrue);
      cubit.expand();
    },
    verify: (cubit) => expect(cubit.state.minimized, isFalse),
  );

  test(
    'serializes realtime updates while accept is still connecting media',
    () async {
      final connectGate = Completer<void>();
      var connectFinished = false;
      when(() => media.connect('call1')).thenAnswer((_) async {
        await connectGate.future;
        connectFinished = true;
      });
      when(() => media.receive(_remote)).thenAnswer((_) async {
        expect(connectFinished, isTrue);
      });
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);

      final cubit = build();
      await cubit.start();
      pushUpdate(_ringing);
      final acceptFuture = cubit.accept();
      pushUpdate(_ringing);
      await Future<void>.delayed(Duration.zero);

      verifyNever(() => media.receive(any()));
      expect(cubit.state.phase, CallPhase.connecting);

      connectGate.complete();
      await acceptFuture;

      expect(cubit.state.phase, CallPhase.connected);
      verify(() => media.receive(_remote)).called(1);
      verifyNever(() => api.end(any()));
      await cubit.close();
    },
  );

  blocTest<CallsCubit, CallsState>(
    'keeps connected phase when duplicate call updates arrive',
    build: build,
    act: (cubit) async {
      when(() => api.find('call1')).thenAnswer((_) async => _ringing);
      await cubit.start();
      pushUpdate(_ringing);
      await cubit.accept();
      pushUpdate(_ringing);
      await Future<void>.delayed(Duration.zero);
    },
    verify: (cubit) {
      expect(cubit.state.phase, CallPhase.connected);
      verify(() => media.receive(_remote)).called(1);
    },
  );
}
