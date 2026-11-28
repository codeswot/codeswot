import 'package:pocketbase/pocketbase.dart';

class PushRepository {
  const new(this._backend);

  static const _collection = 'device_tokens';

  final PocketBase _backend;

  Future<void> registerToken({
    required String token,
    required String platform,
    required String deviceName,
  }) async {
    if (token.isEmpty) return;
    final body = {
      'token': token,
      'platform': platform,
      'deviceName': deviceName,
    };
    final existing = await _backend
        .collection(_collection)
        .getList(
          perPage: 1,
          filter: _backend.filter('token = {:token}', {'token': token}),
        );
    final record = existing.items.firstOrNull;
    if (record != null) {
      await _backend.collection(_collection).update(record.id, body: body);
      return;
    }
    await _backend.collection(_collection).create(body: body);
  }

  Future<void> unregisterToken(String token) async {
    if (token.isEmpty) return;
    final existing = await _backend
        .collection(_collection)
        .getList(
          perPage: 1,
          filter: _backend.filter('token = {:token}', {'token': token}),
        );
    final record = existing.items.firstOrNull;
    if (record != null) {
      await _backend.collection(_collection).delete(record.id);
    }
  }
}
