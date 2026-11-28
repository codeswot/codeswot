import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:pocketbase/pocketbase.dart';

class CallApi {
  const new(this._backend);

  static const _base = '/api/codeswot/calls';

  final PocketBase _backend;

  Future<Map<String, Object?>> _post(
    String path, {
    Map<String, Object?> body = const {},
  }) => _backend.send<Map<String, Object?>>(path, method: 'POST', body: body);

  Future<String> start(String chatId) async {
    final response = await _post(_base, body: {'chat': chatId});
    final id = response['id'];
    if (id is String && id.isNotEmpty) return id;
    throw StateError('The backend returned no call id.');
  }

  Future<CallRecord> find(String callId) async =>
      CallRecord.fromRecord(await _backend.collection('calls').getOne(callId));

  Future<CallRecord?> findRinging() async {
    final result = await _backend
        .collection('calls')
        .getList(
          perPage: 1,
          sort: '-created',
          filter: 'status = "ringing" && caller = "visitor"',
        );
    final record = result.items.firstOrNull;
    return record == null ? null : CallRecord.fromRecord(record);
  }

  Future<List<Map<String, Object?>>> iceServers(String callId) async {
    final response = await _backend.send<Map<String, Object?>>(
      '$_base/$callId/ice',
    );
    final servers = response['iceServers'];
    if (servers is! List) return const [];
    return [
      for (final server in servers)
        if (server is Map<String, Object?>) server,
    ];
  }

  Future<void> createSession(String callId) => _post('$_base/$callId/session');

  Future<SfuReply> tracks(String callId, Map<String, Object?> body) async =>
      SfuReply.fromJson(await _post('$_base/$callId/tracks', body: body));

  Future<void> renegotiate(String callId, Map<String, Object?> body) =>
      _backend.send<Object?>(
        '$_base/$callId/renegotiate',
        method: 'PUT',
        body: body,
      );

  Future<void> end(String callId) => _post('$_base/$callId/end');

  Future<UnsubscribeFunc> watch(void Function(CallRecord call) onChange) =>
      _backend.collection('calls').subscribe('*', (event) {
        final record = event.record;
        if (record != null) onChange(CallRecord.fromRecord(record));
      });
}
