import 'dart:async';

import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:codeswot_dashboard/features/auth/biometric_auth.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

enum AuthStatus { signedOut, signingIn, locked, unlocking, signedIn }

final class AuthState extends Equatable {
  const new({
    required this.status,
    this.email = '',
    this.error = '',
    this.biometricEnabled = false,
  });

  final AuthStatus status;
  final String email;
  final String error;
  final bool biometricEnabled;

  bool get isSignedIn => status == AuthStatus.signedIn;

  bool get isLocked =>
      status == AuthStatus.locked || status == AuthStatus.unlocking;

  @override
  List<Object> get props => [status, email, error, biometricEnabled];
}

class AuthCubit extends Cubit<AuthState> {
  new(
    this._repository, {
    BiometricAuth? biometricAuth,
    BiometricPreferences? biometricPreferences,
  }) : _biometricAuth = biometricAuth ?? const DisabledBiometricAuth(),
       _biometricPreferences =
           biometricPreferences ?? MemoryBiometricPreferences(),
       super(
         _initialState(
           _repository,
           biometricPreferences: biometricPreferences,
         ),
       );

  final AuthRepository _repository;
  final BiometricAuth _biometricAuth;
  final BiometricPreferences _biometricPreferences;

  static AuthState _initialState(
    AuthRepository repository, {
    required BiometricPreferences? biometricPreferences,
  }) {
    if (!repository.isSignedIn) {
      return const AuthState(status: AuthStatus.signedOut);
    }
    if (biometricPreferences?.isEnabled ?? false) {
      return AuthState(
        status: AuthStatus.locked,
        email: repository.ownerEmail,
        biometricEnabled: true,
      );
    }
    return AuthState(
      status: AuthStatus.signedIn,
      email: repository.ownerEmail,
    );
  }

  Future<void> signIn({required String email, required String password}) async {
    emit(const AuthState(status: AuthStatus.signingIn));
    try {
      await _repository.signIn(email: email.trim(), password: password);
      final supported = await _biometricAuth.isSupported();
      await _biometricPreferences.setEnabled(enabled: supported);
      emit(
        AuthState(
          status: AuthStatus.signedIn,
          email: _repository.ownerEmail,
          biometricEnabled: supported,
        ),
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
      if (!state.biometricEnabled) {
        final supported = await _biometricAuth.isSupported();
        if (supported) {
          await _biometricPreferences.setEnabled(enabled: true);
          emit(
            AuthState(
              status: AuthStatus.signedIn,
              email: state.email,
              biometricEnabled: true,
            ),
          );
        }
      }
    } on Object {
      signOut();
    }
  }

  Future<void> unlockWithBiometrics() async {
    if (state.status != AuthStatus.locked) return;
    emit(
      AuthState(
        status: AuthStatus.unlocking,
        email: state.email,
        biometricEnabled: true,
      ),
    );
    final result = await _biometricAuth.authenticate(
      reason: 'Unlock codeswot dashboard',
    );
    switch (result) {
      case BiometricResult.authenticated:
        await _completeBiometricUnlock();
      case BiometricResult.canceled:
        emit(
          AuthState(
            status: AuthStatus.locked,
            email: state.email,
            biometricEnabled: true,
          ),
        );
      case BiometricResult.unavailable:
        await _biometricPreferences.setEnabled(enabled: false);
        emit(
          AuthState(
            status: AuthStatus.locked,
            email: state.email,
            error:
                'Biometric authentication is unavailable. '
                'Sign in with your password.',
          ),
        );
      case BiometricResult.failed:
        emit(
          AuthState(
            status: AuthStatus.locked,
            email: state.email,
            error: 'Biometric authentication failed. Try again.',
            biometricEnabled: true,
          ),
        );
    }
  }

  Future<void> _completeBiometricUnlock() async {
    try {
      await _repository.refresh();
      emit(
        AuthState(
          status: AuthStatus.signedIn,
          email: _repository.ownerEmail,
          biometricEnabled: true,
        ),
      );
    } on ClientException catch (error) {
      if (error.statusCode == 401 || error.statusCode == 403) {
        _repository.signOut();
        unawaited(_biometricPreferences.setEnabled(enabled: false));
        emit(
          const AuthState(
            status: AuthStatus.signedOut,
            error: 'Session expired. Please sign in again.',
          ),
        );
        return;
      }
      emit(
        AuthState(
          status: AuthStatus.locked,
          email: state.email,
          error: readableError(error),
          biometricEnabled: true,
        ),
      );
    } on Object catch (error) {
      emit(
        AuthState(
          status: AuthStatus.locked,
          email: state.email,
          error: readableError(error),
          biometricEnabled: true,
        ),
      );
    }
  }

  void lock() {
    if (!state.isSignedIn || !state.biometricEnabled) return;
    emit(
      AuthState(
        status: AuthStatus.locked,
        email: state.email,
        biometricEnabled: true,
      ),
    );
  }

  void signOut() {
    _repository.signOut();
    unawaited(_biometricPreferences.setEnabled(enabled: false));
    emit(const AuthState(status: AuthStatus.signedOut));
  }
}
