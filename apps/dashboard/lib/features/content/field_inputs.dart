import 'dart:typed_data';

import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

typedef FieldChanged = void Function(FieldValue value);

class FieldInput extends StatelessWidget {
  const new({
    required this.field,
    required this.value,
    required this.onChanged,
    required this.fileUrl,
    this.error,
    this.relationOptions = const [],
    super.key,
  });

  final FieldSpec field;
  final FieldValue value;
  final FieldChanged onChanged;
  final String? error;
  final List<RelationOption> relationOptions;
  final Uri? Function(String filename) fileUrl;

  @override
  Widget build(BuildContext context) {
    final input = switch (value) {
      TextValue(:final text) => _TextInput(
        field: field,
        text: text,
        error: error,
        onChanged: (text) => onChanged(TextValue(text)),
      ),
      ToggleValue(:final enabled) => SwitchListTile(
        title: Text(field.label),
        value: enabled,
        onChanged: (enabled) => onChanged(ToggleValue(enabled: enabled)),
      ),
      DateValue(:final date) => _DateInput(
        field: field,
        date: date,
        error: error,
        onChanged: (date) => onChanged(DateValue(date)),
      ),
      ListValue(:final items) when field.kind == FieldKind.relation =>
        _RelationInput(
          field: field,
          selected: items,
          options: relationOptions,
          onChanged: (items) => onChanged(ListValue(items)),
        ),
      ListValue(:final items) => _ListInput(
        field: field,
        items: items,
        onChanged: (items) => onChanged(ListValue(items)),
      ),
      final FileValue file => _FileInput(
        field: field,
        file: file,
        error: error,
        fileUrl: fileUrl,
        onChanged: onChanged,
      ),
    };
    return Padding(padding: const EdgeInsets.only(bottom: 16), child: input);
  }
}

class _TextInput extends StatefulWidget {
  const new({
    required this.field,
    required this.text,
    required this.onChanged,
    this.error,
  });

  final FieldSpec field;
  final String text;
  final String? error;
  final ValueChanged<String> onChanged;

  @override
  State<_TextInput> createState() => _TextInputState();
}

class _TextInputState extends State<_TextInput> {
  final _controller = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller.text = widget.text;
  }

  @override
  void didUpdateWidget(_TextInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.text != _controller.text) _controller.text = widget.text;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  TextInputType get _keyboard => switch (widget.field.kind) {
    FieldKind.email => TextInputType.emailAddress,
    FieldKind.url => TextInputType.url,
    FieldKind.integer => TextInputType.number,
    FieldKind.multiline => TextInputType.multiline,
    _ => TextInputType.text,
  };

  @override
  Widget build(BuildContext context) {
    final multiline = widget.field.kind == FieldKind.multiline;
    return TextField(
      controller: _controller,
      keyboardType: _keyboard,
      minLines: multiline ? 3 : 1,
      maxLines: multiline ? 12 : 1,
      onChanged: widget.onChanged,
      decoration: InputDecoration(
        labelText: widget.field.label,
        errorText: widget.error,
        alignLabelWithHint: multiline,
      ),
    );
  }
}

class _DateInput extends StatelessWidget {
  const new({
    required this.field,
    required this.date,
    required this.onChanged,
    this.error,
  });

  static final _format = DateFormat.yMMMd();

  final FieldSpec field;
  final DateTime? date;
  final String? error;
  final ValueChanged<DateTime?> onChanged;

  Future<void> _pick(BuildContext context) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: date ?? DateTime.now(),
      firstDate: DateTime(1990),
      lastDate: DateTime(2100),
    );
    if (picked != null) {
      onChanged(DateTime.utc(picked.year, picked.month, picked.day));
    }
  }

  @override
  Widget build(BuildContext context) {
    final chosen = date;
    return InputDecorator(
      decoration: InputDecoration(labelText: field.label, errorText: error),
      child: Row(
        children: [
          Expanded(
            child: Text(chosen == null ? 'Not set' : _format.format(chosen)),
          ),
          TextButton(
            onPressed: () => _pick(context),
            child: const Text('Choose'),
          ),
          if (chosen != null && !field.required)
            IconButton(
              tooltip: 'Clear ${field.label}',
              icon: const Icon(Icons.clear),
              onPressed: () => onChanged(null),
            ),
        ],
      ),
    );
  }
}

class _ListInput extends StatefulWidget {
  const new({
    required this.field,
    required this.items,
    required this.onChanged,
  });

  final FieldSpec field;
  final List<String> items;
  final ValueChanged<List<String>> onChanged;

  @override
  State<_ListInput> createState() => _ListInputState();
}

class _ListInputState extends State<_ListInput> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _add() {
    final item = _controller.text.trim();
    if (item.isEmpty) return;
    widget.onChanged([...widget.items, item]);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    return InputDecorator(
      decoration: InputDecoration(labelText: widget.field.label),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final (index, item) in widget.items.indexed)
                InputChip(
                  label: Text(item),
                  onDeleted: () => widget.onChanged([
                    ...widget.items.take(index),
                    ...widget.items.skip(index + 1),
                  ]),
                ),
            ],
          ),
          TextField(
            controller: _controller,
            decoration: InputDecoration(
              hintText: 'Add ${widget.field.label.toLowerCase()}',
              suffixIcon: IconButton(
                tooltip: 'Add',
                icon: const Icon(Icons.add),
                onPressed: _add,
              ),
            ),
            onSubmitted: (_) => _add(),
          ),
        ],
      ),
    );
  }
}

class _RelationInput extends StatelessWidget {
  const new({
    required this.field,
    required this.selected,
    required this.options,
    required this.onChanged,
  });

  final FieldSpec field;
  final List<String> selected;
  final List<RelationOption> options;
  final ValueChanged<List<String>> onChanged;

  @override
  Widget build(BuildContext context) {
    return InputDecorator(
      decoration: InputDecoration(labelText: field.label),
      child: options.isEmpty
          ? Text('No ${field.relationCollection} yet')
          : Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final option in options)
                  FilterChip(
                    label: Text(option.label),
                    selected: selected.contains(option.id),
                    onSelected: (chosen) => onChanged(
                      chosen
                          ? [...selected, option.id]
                          : [
                              for (final id in selected)
                                if (id != option.id) id,
                            ],
                    ),
                  ),
              ],
            ),
    );
  }
}

class _FileInput extends StatelessWidget {
  const new({
    required this.field,
    required this.file,
    required this.onChanged,
    required this.fileUrl,
    this.error,
  });

  final FieldSpec field;
  final FileValue file;
  final String? error;
  final FieldChanged onChanged;
  final Uri? Function(String filename) fileUrl;

  Future<void> _pick() async {
    final chosen = await FilePicker.pickFiles(
      type: field.kind == FieldKind.image ? FileType.image : FileType.custom,
      allowedExtensions: field.kind == FieldKind.pdf ? const ['pdf'] : null,
    );
    final picked = chosen.firstOrNull;
    if (picked == null) return;
    final bytes = await picked.xFile.readAsBytes();
    onChanged(file.pick(PickedFile(name: picked.name, bytes: bytes)));
  }

  @override
  Widget build(BuildContext context) {
    return InputDecorator(
      decoration: InputDecoration(labelText: field.label, errorText: error),
      child: Row(
        children: [
          Expanded(
            child: _FilePreview(field: field, file: file, url: fileUrl),
          ),
          TextButton(onPressed: _pick, child: const Text('Choose file')),
          if (!file.isEmpty)
            IconButton(
              tooltip: 'Remove ${field.label}',
              icon: const Icon(Icons.delete_outline),
              onPressed: () => onChanged(file.remove()),
            ),
        ],
      ),
    );
  }
}

class _FilePreview extends StatelessWidget {
  const new({required this.field, required this.file, required this.url});

  final FieldSpec field;
  final FileValue file;
  final Uri? Function(String filename) url;

  @override
  Widget build(BuildContext context) {
    final picked = file.picked;
    if (picked != null) {
      return field.kind == FieldKind.image
          ? _Thumbnail(child: Image.memory(_bytes(picked), fit: BoxFit.cover))
          : Text(picked.name);
    }
    if (file.isEmpty) return const Text('No file');
    final existing = url(file.existing);
    if (field.kind == FieldKind.image && existing != null) {
      return _Thumbnail(
        child: Image.network(existing.toString(), fit: BoxFit.cover),
      );
    }
    return Text(file.existing);
  }

  static Uint8List _bytes(PickedFile file) => Uint8List.fromList(file.bytes);
}

class _Thumbnail extends StatelessWidget {
  const new({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: SizedBox.square(dimension: 72, child: child),
      ),
    );
  }
}
