import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/record_editor.dart';
import 'package:codeswot_dashboard/features/content/record_editor_cubit.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:codeswot_dashboard/shared/started.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:pocketbase/pocketbase.dart';

class RecordEditorPage extends StatelessWidget {
  const new({required this.spec, this.recordId, super.key});

  final CollectionSpec spec;
  final String? recordId;

  @override
  Widget build(BuildContext context) {
    final id = recordId;
    return Scaffold(
      appBar: AppBar(
        title: Text(
          id == null ? 'New ${spec.itemLabel}' : 'Edit ${spec.itemLabel}',
        ),
      ),
      body: id == null
          ? _Editor(spec: spec)
          : _LoadedEditor(spec: spec, recordId: id),
    );
  }
}

class _LoadedEditor extends StatefulWidget {
  const new({required this.spec, required this.recordId});

  final CollectionSpec spec;
  final String recordId;

  @override
  State<_LoadedEditor> createState() => _LoadedEditorState();
}

class _LoadedEditorState extends State<_LoadedEditor> {
  Future<RecordModel>? _record;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _record ??= context.read<ContentRepository>().find(
      widget.spec,
      widget.recordId,
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<RecordModel>(
      future: _record,
      builder: (context, snapshot) {
        final record = snapshot.data;
        final error = snapshot.error;
        if (error != null) return MessageView(message: readableError(error));
        if (record == null) return const LoadingView();
        return _Editor(spec: widget.spec, record: record);
      },
    );
  }
}

class _Editor extends StatelessWidget {
  const new({required this.spec, this.record});

  final CollectionSpec spec;
  final RecordModel? record;

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (context) => started(
        RecordEditorCubit(
          context.read<ContentRepository>(),
          spec,
          record: record,
        ),
        (cubit) => cubit.loadRelationOptions(),
      ),
      child: RecordEditor(onSaved: () => context.pop()),
    );
  }
}
