import 'package:codeswot_dashboard/app/app.dart';
import 'package:codeswot_dashboard/app/config.dart';
import 'package:codeswot_dashboard/app/logging.dart';
import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/auth/biometric_auth.dart';
import 'package:codeswot_dashboard/features/notifications/push_service.dart';
import 'package:flutter/material.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  configureLogging();
  await PushService.initializeFirebase();
  final backend = await connectBackend(backendUrl);
  final biometricPreferences = await SharedBiometricPreferences.load();
  runApp(
    DashboardApp(
      backend: backend,
      biometricAuth: LocalBiometricAuth(),
      biometricPreferences: biometricPreferences,
    ),
  );
}
