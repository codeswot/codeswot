import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_list_cubit.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/record_editor.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:codeswot_dashboard/shared/started.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:pocketbase/pocketbase.dart';

class ContentListPage extends StatelessWidget {
  const new({required this.spec, super.key});

  final CollectionSpec spec;

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      key: ValueKey(spec.name),
      create: (context) => started(
        ContentListCubit(context.read<ContentRepository>(), spec),
        (cubit) => cubit.load(),
      ),
      child: _ContentListView(spec: spec),
    );
  }
}

class _ContentListView extends StatelessWidget {
  const new({required this.spec});

  final CollectionSpec spec;

  Future<void> _open(BuildContext context, String target) async {
    final cubit = context.read<ContentListCubit>();
    await context.push('/content/${spec.name}/$target');
    await cubit.load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(spec.title)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _open(context, 'new'),
        icon: const Icon(Icons.add),
        label: Text('New ${spec.itemLabel}'),
      ),
      body: BlocConsumer<ContentListCubit, ContentListState>(
        listenWhen: (previous, current) =>
            current.error.isNotEmpty && current.records.isNotEmpty,
        listener: (context, state) => showFailure(context, state.error),
        builder: (context, state) => switch (state) {
          ContentListState(status: LoadStatus.loading, records: []) =>
            const LoadingView(),
          ContentListState(status: LoadStatus.failed, records: []) =>
            MessageView(
              message: state.error,
              onRetry: context.read<ContentListCubit>().load,
            ),
          ContentListState(records: []) => MessageView(
            message: 'No ${spec.title.toLowerCase()} yet.',
          ),
          _ => RefreshIndicator(
            onRefresh: context.read<ContentListCubit>().load,
            child: ListView.separated(
              padding: const EdgeInsets.only(bottom: 96),
              itemCount: state.records.length,
              separatorBuilder: (_, _) => const Divider(height: 1),
              itemBuilder: (context, index) => _RecordTile(
                spec: spec,
                record: state.records[index],
                onOpen: () => _open(context, state.records[index].id),
              ),
            ),
          ),
        },
      ),
    );
  }
}

class _RecordTile extends StatelessWidget {
  const new({required this.spec, required this.record, required this.onOpen});

  final CollectionSpec spec;
  final RecordModel record;
  final VoidCallback onOpen;

  Future<void> _delete(BuildContext context, String title) async {
    final cubit = context.read<ContentListCubit>();
    final confirmed = await confirm(
      context,
      title: 'Delete "$title"?',
      action: 'Delete',
    );
    if (confirmed) await cubit.delete(record.id);
  }

  @override
  Widget build(BuildContext context) {
    final title = recordTitle(
      record.getStringValue(spec.titleField),
      'Untitled ${spec.itemLabel}',
    );
    final subtitle = spec.subtitleField.isEmpty
        ? ''
        : record.getStringValue(spec.subtitleField);
    return ListTile(
      title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
      subtitle: subtitle.isEmpty
          ? null
          : Text(subtitle, maxLines: 1, overflow: TextOverflow.ellipsis),
      onTap: onOpen,
      trailing: IconButton(
        tooltip: 'Delete $title',
        icon: const Icon(Icons.delete_outline),
        onPressed: () => _delete(context, title),
      ),
    );
  }
}
