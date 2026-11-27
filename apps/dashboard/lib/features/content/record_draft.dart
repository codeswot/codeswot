import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:pocketbase/pocketbase.dart';

typedef RecordDraft = Map<String, FieldValue>;

final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

DateTime? parseStoredDate(String value) =>
    value.isEmpty ? null : DateTime.tryParse(value.replaceFirst(' ', 'T'));

FieldValue _valueFromRecord(FieldSpec field, RecordModel? record) {
  final name = field.name;
  return switch (field.kind) {
    FieldKind.toggle => ToggleValue(
      enabled: record?.getBoolValue(name) ?? false,
    ),
    FieldKind.date => DateValue(
      parseStoredDate(record?.getStringValue(name) ?? ''),
    ),
    FieldKind.integer => TextValue(
      record == null ? '' : '${record.getIntValue(name)}',
    ),
    FieldKind.stringList || FieldKind.relation => ListValue(
      record?.getListValue<String>(name) ?? const [],
    ),
    FieldKind.image || FieldKind.pdf => FileValue(
      existing: record?.getStringValue(name) ?? '',
    ),
    FieldKind.text ||
    FieldKind.multiline ||
    FieldKind.email ||
    FieldKind.url => TextValue(record?.getStringValue(name) ?? ''),
  };
}

RecordDraft draftFromRecord(CollectionSpec spec, RecordModel? record) => {
  for (final field in spec.fields) field.name: _valueFromRecord(field, record),
};

Object? _bodyValue(FieldSpec field, FieldValue value) => switch (value) {
  TextValue(:final text) when field.kind == FieldKind.integer =>
    int.tryParse(text.trim()) ?? 0,
  TextValue(:final text) => text.trim(),
  ToggleValue(:final enabled) => enabled,
  DateValue(:final date) => date?.toUtc().toIso8601String() ?? '',
  ListValue(:final items) =>
    items.map((item) => item.trim()).where((item) => item.isNotEmpty).toList(),
  FileValue() => null,
};

bool _belongsInBody(FieldValue value) => switch (value) {
  FileValue(:final picked, :final removed) => picked == null && removed,
  _ => true,
};

Map<String, Object?> bodyFromDraft(CollectionSpec spec, RecordDraft draft) => {
  for (final field in spec.fields)
    if (draft[field.name] case final FieldValue value
        when _belongsInBody(value))
      field.name: _bodyValue(field, value),
};

Map<String, PickedFile> filesFromDraft(CollectionSpec spec, RecordDraft draft) {
  return {
    for (final field in spec.fields)
      if (draft[field.name] case FileValue(:final PickedFile picked))
        field.name: picked,
  };
}

String? _fieldError(FieldSpec field, FieldValue? value) {
  final missing = switch (value) {
    TextValue(:final text) => text.trim().isEmpty,
    DateValue(:final date) => date == null,
    ListValue(:final items) => items.isEmpty,
    FileValue() => value.isEmpty,
    ToggleValue() || null => false,
  };
  if (field.required && missing) return '${field.label} is required';
  if (missing || value is! TextValue) return null;
  final text = value.text.trim();
  return switch (field.kind) {
    FieldKind.email when !_emailPattern.hasMatch(text) => 'Enter a valid email',
    FieldKind.url when !(Uri.tryParse(text)?.hasScheme ?? false) =>
      'Enter a full link starting with https://',
    FieldKind.integer when int.tryParse(text) == null => 'Enter a whole number',
    _ => null,
  };
}

Map<String, String> validateDraft(CollectionSpec spec, RecordDraft draft) => {
  for (final field in spec.fields)
    if (_fieldError(field, draft[field.name]) case final String error)
      field.name: error,
};
