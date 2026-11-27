import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';

class _MockAuthRepository extends Mock implements AuthRepository;

void main() {
  late _MockAuthRepository repository;

  setUp(() {
    repository = _MockAuthRepository();
    when(() => repository.isSignedIn).thenReturn(false);
    when(() => repository.ownerEmail).thenReturn('owner@codeswot.dev');
  });

  test('starts signed in when a valid session is stored', () {
    when(() => repository.isSignedIn).thenReturn(true);
    expect(
      AuthCubit(repository).state,
      const AuthState(status: AuthStatus.signedIn, email: 'owner@codeswot.dev'),
    );
  });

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
}
