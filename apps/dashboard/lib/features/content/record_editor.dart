import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/field_inputs.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:codeswot_dashboard/features/content/record_editor_cubit.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

class RecordEditor extends StatelessWidget {
  const new({required this.onSaved, super.key});

  final VoidCallback onSaved;

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<RecordEditorCubit, RecordEditorState>(
      listenWhen: (previous, current) => previous.status != current.status,
      listener: (context, state) {
        if (state.status == EditorStatus.saved) {
          showSuccess(context, 'Saved');
          onSaved();
        }
        if (state.error.isNotEmpty) showFailure(context, state.error);
      },
      builder: (context, state) {
        final cubit = context.read<RecordEditorCubit>();
        return ListView(
          padding: const EdgeInsets.all(24),
          children: [
            for (final field in cubit.spec.fields)
              FieldInput(
                key: ValueKey(field.name),
                field: field,
                value: state.draft[field.name] ?? const TextValue(''),
                error: state.fieldErrors[field.name],
                relationOptions: state.relationOptions[field.name] ?? const [],
                fileUrl: (filename) => _fileUrl(context, state, filename),
                onChanged: (value) => cubit.change(field.name, value),
              ),
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerRight,
              child: FilledButton.icon(
                onPressed: state.status == EditorStatus.saving
                    ? null
                    : cubit.save,
                icon: const Icon(Icons.save_outlined),
                label: Text(
                  state.status == EditorStatus.saving ? 'Saving…' : 'Save',
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  Uri? _fileUrl(
    BuildContext context,
    RecordEditorState state,
    String filename,
  ) {
    final record = state.record;
    if (record == null || filename.isEmpty) return null;
    return context.read<ContentRepository>().fileUrl(record, filename);
  }
}

String recordTitle(String value, String fallback) =>
    value.trim().isEmpty ? fallback : value.trim().split('\n').first;
