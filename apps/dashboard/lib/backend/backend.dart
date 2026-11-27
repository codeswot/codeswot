import 'package:pocketbase/pocketbase.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _authStorageKey = 'codeswot.dashboard.auth';

Future<PocketBase> connectBackend(String url) async {
  final preferences = await SharedPreferences.getInstance();
  final authStore = AsyncAuthStore(
    save: (serialized) => preferences.setString(_authStorageKey, serialized),
    initial: preferences.getString(_authStorageKey),
    clear: () => preferences.remove(_authStorageKey),
  );
  return PocketBase(url, authStore: authStore);
}

String readableError(Object error) {
  if (error is ClientException) {
    final message = error.response['message'];
    if (message is String && message.isNotEmpty) return message;
    if (error.statusCode == 0) return 'Cannot reach the backend.';
  }
  return 'Something went wrong. Please try again.';
}
