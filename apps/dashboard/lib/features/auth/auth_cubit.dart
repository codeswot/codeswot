import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

enum AuthStatus { signedOut, signingIn, signedIn }

final class AuthState extends Equatable {
  const new({
    required this.status,
    this.email = '',
    this.error = '',
  });

  final AuthStatus status;
  final String email;
  final String error;

  bool get isSignedIn => status == AuthStatus.signedIn;

  @override
  List<Object> get props => [status, email, error];
}

class AuthCubit extends Cubit<AuthState> {
  new(this._repository)
    : super(
        _repository.isSignedIn
            ? AuthState(
                status: AuthStatus.signedIn,
                email: _repository.ownerEmail,
              )
            : const AuthState(status: AuthStatus.signedOut),
      );

  final AuthRepository _repository;

  Future<void> signIn({required String email, required String password}) async {
    emit(const AuthState(status: AuthStatus.signingIn));
    try {
      await _repository.signIn(email: email.trim(), password: password);
      emit(
        AuthState(status: AuthStatus.signedIn, email: _repository.ownerEmail),
      );
    } on Object catch (error) {
      emit(
        AuthState(status: AuthStatus.signedOut, error: readableError(error)),
      );
    }
  }

  Future<void> refreshSession() async {
    if (!state.isSignedIn) return;
    try {
      await _repository.refresh();
    } on Object {
      signOut();
    }
  }

  void signOut() {
    _repository.signOut();
    emit(const AuthState(status: AuthStatus.signedOut));
  }
}
