import 'package:equatable/equatable.dart';

sealed class FieldValue extends Equatable {
  const new();
}

final class TextValue extends FieldValue {
  const new(this.text);

  final String text;

  @override
  List<Object> get props => [text];
}

final class ToggleValue extends FieldValue {
  const new({required this.enabled});

  final bool enabled;

  @override
  List<Object> get props => [enabled];
}

final class DateValue extends FieldValue {
  const new(this.date);

  final DateTime? date;

  @override
  List<Object?> get props => [date];
}

final class ListValue extends FieldValue {
  const new(this.items);

  final List<String> items;

  @override
  List<Object> get props => [items];
}

final class PickedFile extends Equatable {
  const new({required this.name, required this.bytes});

  final String name;
  final List<int> bytes;

  @override
  List<Object> get props => [name, bytes.length];
}

final class FileValue extends FieldValue {
  const new({this.existing = '', this.picked, this.removed = false});

  final String existing;
  final PickedFile? picked;
  final bool removed;

  bool get isEmpty => picked == null && (existing.isEmpty || removed);

  FileValue pick(PickedFile file) =>
      FileValue(existing: existing, picked: file, removed: removed);

  FileValue remove() => FileValue(existing: existing, removed: true);

  @override
  List<Object?> get props => [existing, picked, removed];
}
