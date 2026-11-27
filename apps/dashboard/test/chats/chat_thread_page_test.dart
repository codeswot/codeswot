import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:codeswot_dashboard/features/chats/chat_pages.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockChatRepository extends Mock implements ChatRepository;

class _MockCallsCubit extends MockCubit<CallsState> implements CallsCubit;

Future<_MockChatRepository> _pumpThread(WidgetTester tester) async {
  final calls = _MockCallsCubit();
  when(() => calls.state).thenReturn(const CallsState());
  final repository = _MockChatRepository();
  when(() => repository.thread('chat1')).thenAnswer(
    (_) async => [
      ChatMessage(
        id: 'm1',
        chatId: 'chat1',
        content: 'Are you available?',
        sender: Sender.visitor,
        kind: MessageKind.text,
        created: DateTime.utc(2026, 11, 12, 10),
      ),
    ],
  );
  when(
    () => repository.watch(any(), chatId: 'chat1'),
  ).thenAnswer((_) async => () async {});
  when(() => repository.reply('chat1', any())).thenAnswer((_) async {});
  await tester.pumpWidget(
    MaterialApp(
      home: RepositoryProvider<ChatRepository>.value(
        value: repository,
        child: BlocProvider<CallsCubit>.value(
          value: calls,
          child: const ChatThreadPage(chatId: 'chat1'),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return repository;
}

void main() {
  testWidgets('shows the conversation', (tester) async {
    await _pumpThread(tester);
    expect(find.text('Are you available?'), findsOneWidget);
  });

  testWidgets('Enter sends the reply and clears the field', (tester) async {
    final repository = await _pumpThread(tester);

    await tester.enterText(find.byType(TextField), 'Yes, tell me more');
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pumpAndSettle();

    verify(() => repository.reply('chat1', 'Yes, tell me more')).called(1);
    expect(find.text('Yes, tell me more'), findsNothing);
  });

  testWidgets('a blank reply is not sent', (tester) async {
    final repository = await _pumpThread(tester);

    await tester.enterText(find.byType(TextField), '   ');
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pumpAndSettle();

    verifyNever(() => repository.reply(any(), any()));
  });
}
