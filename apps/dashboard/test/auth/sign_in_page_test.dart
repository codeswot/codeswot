import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/sign_in_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockAuthCubit extends MockCubit<AuthState> implements AuthCubit;

Future<_MockAuthCubit> _pumpSignIn(WidgetTester tester, AuthState state) async {
  final cubit = _MockAuthCubit();
  when(() => cubit.state).thenReturn(state);
  when(
    () => cubit.signIn(
      email: any(named: 'email'),
      password: any(named: 'password'),
    ),
  ).thenAnswer((_) async {});
  when(cubit.unlockWithBiometrics).thenAnswer((_) async {});
  when(cubit.signOut).thenReturn(null);
  await tester.pumpWidget(
    MaterialApp(
      home: BlocProvider<AuthCubit>.value(
        value: cubit,
        child: const SignInPage(),
      ),
    ),
  );
  return cubit;
}

void main() {
  testWidgets('asks for both fields before signing in', (tester) async {
    final cubit = await _pumpSignIn(
      tester,
      const AuthState(status: AuthStatus.signedOut),
    );

    await tester.tap(find.text('Sign in'));
    await tester.pump();

    expect(find.text('Enter your email'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
    verifyNever(
      () => cubit.signIn(
        email: any(named: 'email'),
        password: any(named: 'password'),
      ),
    );
  });

  testWidgets('submits the entered credentials', (tester) async {
    final cubit = await _pumpSignIn(
      tester,
      const AuthState(status: AuthStatus.signedOut),
    );

    await tester.enterText(find.byType(TextFormField).first, 'me@codeswot.dev');
    await tester.enterText(find.byType(TextFormField).last, 'secret');
    await tester.tap(find.text('Sign in'));
    await tester.pump();

    verify(
      () => cubit.signIn(email: 'me@codeswot.dev', password: 'secret'),
    ).called(1);
  });

  testWidgets('shows the sign-in error', (tester) async {
    await _pumpSignIn(
      tester,
      const AuthState(status: AuthStatus.signedOut, error: 'Wrong password'),
    );

    expect(find.text('Wrong password'), findsOneWidget);
  });

  testWidgets('prompts biometric unlock automatically when locked', (
    tester,
  ) async {
    final cubit = await _pumpSignIn(
      tester,
      const AuthState(
        status: AuthStatus.locked,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
    );

    expect(find.text('owner@codeswot.dev'), findsOneWidget);
    expect(find.text('Unlock with biometrics'), findsOneWidget);
    expect(find.text('Sign in with password'), findsOneWidget);
    verify(cubit.unlockWithBiometrics).called(1);
  });

  testWidgets('falls back to password sign in from locked view', (
    tester,
  ) async {
    final cubit = await _pumpSignIn(
      tester,
      const AuthState(
        status: AuthStatus.locked,
        email: 'owner@codeswot.dev',
        error: 'Biometric authentication failed. Try again.',
        biometricEnabled: true,
      ),
    );

    verifyNever(cubit.unlockWithBiometrics);
    await tester.tap(find.text('Sign in with password'));
    await tester.pump();

    verify(cubit.signOut).called(1);
  });
}
