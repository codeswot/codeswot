import 'package:codeswot_dashboard/features/content/content_list_cubit.dart';
import 'package:codeswot_dashboard/features/inbox/inbox.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';

class InboxPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Inbox')),
      body: BlocConsumer<InboxCubit, InboxState>(
        listenWhen: (previous, current) =>
            current.error.isNotEmpty && current.error != previous.error,
        listener: (context, state) => showFailure(context, state.error),
        builder: (context, state) => switch (state) {
          InboxState(status: LoadStatus.loading) => const LoadingView(),
          InboxState(status: LoadStatus.failed) => MessageView(
            message: state.error,
            onRetry: context.read<InboxCubit>().load,
          ),
          InboxState(messages: []) => const MessageView(
            message: 'No messages yet.',
          ),
          _ => ListView.separated(
            itemCount: state.messages.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, index) =>
                _ContactTile(message: state.messages[index]),
          ),
        },
      ),
    );
  }
}

class _ContactTile extends StatelessWidget {
  const new({required this.message});

  static final DateFormat _format = DateFormat.yMMMd().add_jm();

  final ContactMessage message;

  Future<void> _open(BuildContext context) async {
    final cubit = context.read<InboxCubit>();
    await cubit.markRead(message);
    if (!context.mounted) return;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => _ContactDialog(
        message: message,
        onDelete: () async {
          Navigator.of(dialogContext).pop();
          await cubit.delete(message.id);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final weight = message.read ? FontWeight.normal : FontWeight.bold;
    return ListTile(
      leading: Icon(
        message.read ? Icons.mark_email_read_outlined : Icons.mark_email_unread,
      ),
      title: Text(message.name, style: TextStyle(fontWeight: weight)),
      subtitle: Text(
        message.message,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
      trailing: Text(_format.format(message.created.toLocal())),
      onTap: () => _open(context),
    );
  }
}

class _ContactDialog extends StatelessWidget {
  const new({required this.message, required this.onDelete});

  final ContactMessage message;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(message.name),
      content: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            SelectableText(message.email),
            const SizedBox(height: 16),
            SelectableText(message.message),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: onDelete, child: const Text('Delete')),
        TextButton(
          onPressed: () async {
            await Clipboard.setData(ClipboardData(text: message.email));
            if (context.mounted) showSuccess(context, 'Email copied');
          },
          child: const Text('Copy email'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Close'),
        ),
      ],
    );
  }
}
