import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:codeswot_dashboard/features/calls/call_overlay.dart';
import 'package:codeswot_dashboard/features/calls/call_screen.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockCallsCubit extends MockCubit<CallsState> implements CallsCubit;

const _incomingCall = CallRecord(
  id: 'call1',
  chatId: 'chat123456',
  status: CallStatus.ringing,
  caller: CallSide.visitor,
);

Widget _wrap(CallsCubit cubit) => MaterialApp(
  home: BlocProvider<CallsCubit>.value(
    value: cubit,
    child: const CallOverlay(child: Scaffold(body: Text('Dashboard'))),
  ),
);

void main() {
  late _MockCallsCubit cubit;

  setUp(() {
    cubit = _MockCallsCubit();
    when(() => cubit.accept()).thenAnswer((_) async {});
    when(() => cubit.decline()).thenAnswer((_) async {});
    when(() => cubit.toggleMute()).thenReturn(null);
    when(() => cubit.toggleSpeaker()).thenAnswer((_) async {});
    when(() => cubit.minimize()).thenReturn(null);
    when(() => cubit.expand()).thenReturn(null);
    when(() => cubit.hangUp()).thenAnswer((_) async {});
  });

  testWidgets('incoming call renders full-screen IncomingCallScreen', (
    tester,
  ) async {
    when(
      () => cubit.state,
    ).thenReturn(const CallsState(incoming: _incomingCall));

    await tester.pumpWidget(_wrap(cubit));

    expect(find.byType(IncomingCallScreen), findsOneWidget);
    expect(find.text('Incoming voice call'), findsOneWidget);
    expect(find.text('Visitor chat12'), findsOneWidget);

    await tester.tap(find.byTooltip('Answer'));
    verify(() => cubit.accept()).called(1);

    await tester.tap(find.byTooltip('Decline'));
    verify(() => cubit.decline()).called(1);
  });

  testWidgets('active call renders ActiveCallScreen with controls', (
    tester,
  ) async {
    when(() => cubit.state).thenReturn(
      CallsState(
        activeId: 'call1',
        active: _incomingCall,
        phase: CallPhase.connected,
        connectedAt: DateTime.now(),
      ),
    );

    await tester.pumpWidget(_wrap(cubit));

    expect(find.byType(ActiveCallScreen), findsOneWidget);

    await tester.tap(find.byIcon(Icons.mic));
    verify(() => cubit.toggleMute()).called(1);

    await tester.tap(find.byIcon(Icons.volume_down));
    verify(() => cubit.toggleSpeaker()).called(1);

    await tester.tap(find.byIcon(Icons.keyboard_arrow_down));
    verify(() => cubit.minimize()).called(1);

    await tester.tap(find.byIcon(Icons.call_end));
    verify(() => cubit.hangUp()).called(1);
  });

  testWidgets('minimized call collapses to floating bar and expands on tap', (
    tester,
  ) async {
    when(() => cubit.state).thenReturn(
      const CallsState(
        activeId: 'call1',
        active: _incomingCall,
        phase: CallPhase.connected,
        minimized: true,
      ),
    );

    await tester.pumpWidget(_wrap(cubit));

    expect(find.byType(ActiveCallScreen), findsNothing);
    expect(find.text('Visitor chat12 · In call'), findsOneWidget);

    await tester.tap(find.text('Visitor chat12 · In call'));
    verify(() => cubit.expand()).called(1);
  });
}
