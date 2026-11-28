import 'package:flutter/services.dart';
import 'package:local_auth/local_auth.dart';
import 'package:logging/logging.dart';
import 'package:shared_preferences/shared_preferences.dart';

enum BiometricResult { authenticated, canceled, unavailable, failed }

abstract interface class BiometricAuth {
  Future<bool> isSupported();
  Future<BiometricResult> authenticate({required String reason});
}

class DisabledBiometricAuth implements BiometricAuth {
  const new();

  @override
  Future<bool> isSupported() => Future.value(false);

  @override
  Future<BiometricResult> authenticate({required String reason}) =>
      Future.value(BiometricResult.unavailable);
}

class LocalBiometricAuth implements BiometricAuth {
  new({LocalAuthentication? authentication})
    : _auth = authentication ?? LocalAuthentication();

  final LocalAuthentication _auth;

  static final Logger _log = Logger('codeswot.biometric');

  @override
  Future<bool> isSupported() async {
    try {
      final supported = await _auth.isDeviceSupported();
      if (!supported) return false;
      final canCheck = await _auth.canCheckBiometrics;
      if (!canCheck) return false;
      final available = await _auth.getAvailableBiometrics();
      return available.isNotEmpty;
    } on Object catch (error, stackTrace) {
      _log.warning('Failed to query biometric support', error, stackTrace);
      return false;
    }
  }

  @override
  Future<BiometricResult> authenticate({required String reason}) async {
    try {
      final authenticated = await _auth.authenticate(
        localizedReason: reason,
        persistAcrossBackgrounding: true,
      );
      return authenticated
          ? BiometricResult.authenticated
          : BiometricResult.canceled;
    } on LocalAuthException catch (error, stackTrace) {
      return switch (error.code) {
        LocalAuthExceptionCode.userCanceled ||
        LocalAuthExceptionCode.systemCanceled ||
        LocalAuthExceptionCode.timeout ||
        LocalAuthExceptionCode.authInProgress => BiometricResult.canceled,
        LocalAuthExceptionCode.noBiometricHardware ||
        LocalAuthExceptionCode.noBiometricsEnrolled ||
        LocalAuthExceptionCode.noCredentialsSet ||
        LocalAuthExceptionCode.biometricHardwareTemporarilyUnavailable ||
        LocalAuthExceptionCode.uiUnavailable => BiometricResult.unavailable,
        _ => _logAndFail(error, stackTrace),
      };
    } on MissingPluginException catch (error, stackTrace) {
      _log.warning('Biometric plugin unavailable', error, stackTrace);
      return BiometricResult.unavailable;
    } on Object catch (error, stackTrace) {
      return _logAndFail(error, stackTrace);
    }
  }

  BiometricResult _logAndFail(Object error, StackTrace stackTrace) {
    _log.warning('Biometric authentication failed', error, stackTrace);
    return BiometricResult.failed;
  }
}

abstract interface class BiometricPreferences {
  bool get isEnabled;
  Future<void> setEnabled({required bool enabled});
}

class SharedBiometricPreferences implements BiometricPreferences {
  new(this._preferences);

  final SharedPreferences _preferences;

  static const _key = 'codeswot.dashboard.biometric_enabled';

  static Future<SharedBiometricPreferences> load() async =>
      SharedBiometricPreferences(await SharedPreferences.getInstance());

  @override
  bool get isEnabled => _preferences.getBool(_key) ?? false;

  @override
  Future<void> setEnabled({required bool enabled}) =>
      _preferences.setBool(_key, enabled);
}

class MemoryBiometricPreferences implements BiometricPreferences {
  new({bool? enabled}) : _enabled = enabled ?? false;

  bool _enabled;

  @override
  bool get isEnabled => _enabled;

  @override
  Future<void> setEnabled({required bool enabled}) async {
    _enabled = enabled;
  }
}
