import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:equatable/equatable.dart';
import 'package:http/http.dart' as http;
import 'package:pocketbase/pocketbase.dart';

final class RelationOption extends Equatable {
  const new({required this.id, required this.label});

  final String id;
  final String label;

  @override
  List<Object> get props => [id, label];
}

class ContentRepository {
  const new(this._backend);

  final PocketBase _backend;

  RecordService _records(CollectionSpec spec) => _backend.collection(spec.name);

  String? _expand(CollectionSpec spec) =>
      spec.expand.isEmpty ? null : spec.expand;

  Future<List<RecordModel>> list(CollectionSpec spec) =>
      _records(spec).getFullList(sort: spec.sort, expand: _expand(spec));

  Future<RecordModel> find(CollectionSpec spec, String id) =>
      _records(spec).getOne(id, expand: _expand(spec));

  Future<RecordModel?> first(CollectionSpec spec) async {
    final page = await _records(spec).getList(perPage: 1);
    return page.items.firstOrNull;
  }

  Future<RecordModel> save(
    CollectionSpec spec,
    RecordDraft draft, {
    String? id,
  }) {
    final body = bodyFromDraft(spec, draft);
    final files = [
      for (final MapEntry(key: field, value: file) in filesFromDraft(
        spec,
        draft,
      ).entries)
        http.MultipartFile.fromBytes(field, file.bytes, filename: file.name),
    ];
    if (id == null) {
      return _records(spec).create(body: body, files: files);
    }
    return _records(spec).update(id, body: body, files: files);
  }

  Future<void> delete(CollectionSpec spec, String id) =>
      _records(spec).delete(id);

  Uri fileUrl(RecordModel record, String filename) =>
      _backend.files.getURL(record, filename);

  Future<List<RelationOption>> relationOptions(String collection) async {
    final records = await _backend
        .collection(collection)
        .getFullList(sort: 'name');
    return [
      for (final record in records)
        RelationOption(id: record.id, label: record.getStringValue('name')),
    ];
  }
}
