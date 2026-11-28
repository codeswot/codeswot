import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:codeswot_dashboard/features/auth/biometric_auth.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';

class _MockAuthRepository extends Mock implements AuthRepository;

class _MockBiometricAuth extends Mock implements BiometricAuth;

void main() {
  late _MockAuthRepository repository;
  late _MockBiometricAuth biometricAuth;
  late MemoryBiometricPreferences biometricPreferences;

  setUp(() {
    repository = _MockAuthRepository();
    biometricAuth = _MockBiometricAuth();
    biometricPreferences = MemoryBiometricPreferences();
    when(() => repository.isSignedIn).thenReturn(false);
    when(() => repository.ownerEmail).thenReturn('owner@codeswot.dev');
    when(() => biometricAuth.isSupported()).thenAnswer((_) async => false);
    when(
      () => biometricAuth.authenticate(reason: any(named: 'reason')),
    ).thenAnswer((_) async => BiometricResult.canceled);
  });

  test('starts signed in when a valid session is stored', () {
    when(() => repository.isSignedIn).thenReturn(true);
    expect(
      AuthCubit(repository).state,
      const AuthState(status: AuthStatus.signedIn, email: 'owner@codeswot.dev'),
    );
  });

  test(
    'starts locked when a valid session is stored and biometrics enabled',
    () {
      when(() => repository.isSignedIn).thenReturn(true);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      expect(
        AuthCubit(
          repository,
          biometricAuth: biometricAuth,
          biometricPreferences: biometricPreferences,
        ).state,
        const AuthState(
          status: AuthStatus.locked,
          email: 'owner@codeswot.dev',
          biometricEnabled: true,
        ),
      );
    },
  );

  blocTest<AuthCubit, AuthState>(
    'signs in with trimmed email',
    build: () {
      when(
        () => repository.signIn(
          email: any(named: 'email'),
          password: 'secret',
        ),
      ).thenAnswer((_) async {});
      return AuthCubit(repository);
    },
    act: (cubit) =>
        cubit.signIn(email: ' owner@codeswot.dev ', password: 'secret'),
    expect: () => const [
      AuthState(status: AuthStatus.signingIn),
      AuthState(status: AuthStatus.signedIn, email: 'owner@codeswot.dev'),
    ],
    verify: (_) => verify(
      () => repository.signIn(email: 'owner@codeswot.dev', password: 'secret'),
    ).called(1),
  );

  blocTest<AuthCubit, AuthState>(
    'enables biometrics after sign in when supported',
    build: () {
      when(
        () => repository.signIn(
          email: any(named: 'email'),
          password: 'secret',
        ),
      ).thenAnswer((_) async {});
      when(() => biometricAuth.isSupported()).thenAnswer((_) async => true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) =>
        cubit.signIn(email: 'owner@codeswot.dev', password: 'secret'),
    expect: () => const [
      AuthState(status: AuthStatus.signingIn),
      AuthState(
        status: AuthStatus.signedIn,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
    ],
    verify: (_) => expect(biometricPreferences.isEnabled, isTrue),
  );

  blocTest<AuthCubit, AuthState>(
    'shows the backend message when sign in fails',
    build: () {
      when(
        () => repository.signIn(
          email: any(named: 'email'),
          password: any(named: 'password'),
        ),
      ).thenThrow(
        ClientException(
          statusCode: 400,
          response: {'message': 'Failed to authenticate.'},
        ),
      );
      return AuthCubit(repository);
    },
    act: (cubit) => cubit.signIn(email: 'owner@codeswot.dev', password: 'x'),
    expect: () => const [
      AuthState(status: AuthStatus.signingIn),
      AuthState(
        status: AuthStatus.signedOut,
        error: 'Failed to authenticate.',
      ),
    ],
  );

  blocTest<AuthCubit, AuthState>(
    'signs out when the stored session can no longer be refreshed',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(repository.refresh).thenThrow(ClientException(statusCode: 401));
      return AuthCubit(repository);
    },
    act: (cubit) => cubit.refreshSession(),
    expect: () => const [AuthState(status: AuthStatus.signedOut)],
    verify: (_) => verify(repository.signOut).called(1),
  );

  blocTest<AuthCubit, AuthState>(
    'unlocks with biometrics and refreshes the session',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(repository.refresh).thenAnswer((_) async {});
      when(
        () => biometricAuth.authenticate(reason: any(named: 'reason')),
      ).thenAnswer((_) async => BiometricResult.authenticated);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) => cubit.unlockWithBiometrics(),
    expect: () => const [
      AuthState(
        status: AuthStatus.unlocking,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
      AuthState(
        status: AuthStatus.signedIn,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
    ],
    verify: (_) => verify(repository.refresh).called(1),
  );

  blocTest<AuthCubit, AuthState>(
    'stays locked without error when biometric prompt is canceled',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(
        () => biometricAuth.authenticate(reason: any(named: 'reason')),
      ).thenAnswer((_) async => BiometricResult.canceled);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) => cubit.unlockWithBiometrics(),
    expect: () => const [
      AuthState(
        status: AuthStatus.unlocking,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
      AuthState(
        status: AuthStatus.locked,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
    ],
  );

  blocTest<AuthCubit, AuthState>(
    'stays locked with error when biometric authentication fails',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(
        () => biometricAuth.authenticate(reason: any(named: 'reason')),
      ).thenAnswer((_) async => BiometricResult.failed);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) => cubit.unlockWithBiometrics(),
    expect: () => const [
      AuthState(
        status: AuthStatus.unlocking,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
      AuthState(
        status: AuthStatus.locked,
        email: 'owner@codeswot.dev',
        error: 'Biometric authentication failed. Try again.',
        biometricEnabled: true,
      ),
    ],
  );

  blocTest<AuthCubit, AuthState>(
    'signs out with expired error when refresh returns 401 '
    'after biometric unlock',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(repository.refresh).thenThrow(ClientException(statusCode: 401));
      when(
        () => biometricAuth.authenticate(reason: any(named: 'reason')),
      ).thenAnswer((_) async => BiometricResult.authenticated);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) => cubit.unlockWithBiometrics(),
    expect: () => const [
      AuthState(
        status: AuthStatus.unlocking,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
      AuthState(
        status: AuthStatus.signedOut,
        error: 'Session expired. Please sign in again.',
      ),
    ],
    verify: (_) {
      verify(repository.signOut).called(1);
      expect(biometricPreferences.isEnabled, isFalse);
    },
  );

  blocTest<AuthCubit, AuthState>(
    'locks a signed-in biometric session without signing out',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      when(repository.refresh).thenAnswer((_) async {});
      when(() => biometricAuth.isSupported()).thenAnswer((_) async => true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) async {
      await cubit.refreshSession();
      cubit.lock();
    },
    expect: () => const [
      AuthState(
        status: AuthStatus.signedIn,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
      AuthState(
        status: AuthStatus.locked,
        email: 'owner@codeswot.dev',
        biometricEnabled: true,
      ),
    ],
    verify: (_) => verifyNever(repository.signOut),
  );

  blocTest<AuthCubit, AuthState>(
    'disables biometric preference on sign out',
    build: () {
      when(() => repository.isSignedIn).thenReturn(true);
      biometricPreferences = MemoryBiometricPreferences(enabled: true);
      return AuthCubit(
        repository,
        biometricAuth: biometricAuth,
        biometricPreferences: biometricPreferences,
      );
    },
    act: (cubit) => cubit.signOut(),
    expect: () => const [AuthState(status: AuthStatus.signedOut)],
    verify: (_) {
      verify(repository.signOut).called(1);
      expect(biometricPreferences.isEnabled, isFalse);
    },
  );
}
