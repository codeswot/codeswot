import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_cubits.dart';
import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:codeswot_dashboard/features/content/content_list_cubit.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:codeswot_dashboard/shared/started.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

final DateFormat _timeFormat = DateFormat.MMMd().add_jm();

String shortChatName(String chatId) =>
    'Visitor ${chatId.length > 6 ? chatId.substring(0, 6) : chatId}';

class ChatsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Chats')),
      body: BlocBuilder<ChatsCubit, ChatsState>(
        builder: (context, state) => switch (state) {
          ChatsState(status: LoadStatus.loading) => const LoadingView(),
          ChatsState(status: LoadStatus.failed) => MessageView(
            message: state.error,
            onRetry: context.read<ChatsCubit>().start,
          ),
          ChatsState(messages: []) => const MessageView(
            message: 'No conversations yet.',
          ),
          _ => ListView.separated(
            itemCount: state.chats.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, index) =>
                _ChatTile(summary: state.chats[index]),
          ),
        },
      ),
    );
  }
}

class _ChatTile extends StatelessWidget {
  const new({required this.summary});

  final ChatSummary summary;

  @override
  Widget build(BuildContext context) {
    final latest = summary.latest;
    final preview = latest.kind == MessageKind.call ? 'Call' : latest.content;
    return ListTile(
      leading: Badge(
        isLabelVisible: summary.awaitingReply,
        child: const Icon(Icons.chat_bubble_outline),
      ),
      title: Text(
        shortChatName(summary.chatId),
        style: TextStyle(
          fontWeight: summary.awaitingReply
              ? FontWeight.bold
              : FontWeight.normal,
        ),
      ),
      subtitle: Text(
        '${latest.fromOwner ? 'You: ' : ''}$preview',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
      trailing: Text(_timeFormat.format(latest.created.toLocal())),
      onTap: () => context.push('/chats/${summary.chatId}'),
    );
  }
}

class ChatThreadPage extends StatelessWidget {
  const new({required this.chatId, super.key});

  final String chatId;

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      key: ValueKey(chatId),
      create: (context) => started(
        ChatThreadCubit(context.read<ChatRepository>(), chatId),
        (cubit) => cubit.start(),
      ),
      child: Scaffold(
        appBar: AppBar(
          title: Text(shortChatName(chatId)),
          actions: [_CallButton(chatId: chatId)],
        ),
        body: const Column(
          children: [
            Expanded(child: _ThreadMessages()),
            _ReplyComposer(),
          ],
        ),
      ),
    );
  }
}

class _ThreadMessages extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<ChatThreadCubit, ChatThreadState>(
      builder: (context, state) => switch (state) {
        ChatThreadState(status: LoadStatus.loading) => const LoadingView(),
        ChatThreadState(status: LoadStatus.failed) => MessageView(
          message: state.error,
        ),
        _ => ListView.builder(
          reverse: true,
          padding: const EdgeInsets.all(16),
          itemCount: state.messages.length,
          itemBuilder: (context, index) => _MessageBubble(
            message: state.messages[state.messages.length - 1 - index],
          ),
        ),
      },
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const new({required this.message});

  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final time = _timeFormat.format(message.created.toLocal());
    if (message.kind == MessageKind.call) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Center(
          child: Text(
            message.fromOwner
                ? 'You joined a call · $time'
                : 'Visitor joined a call · $time',
          ),
        ),
      );
    }
    return Align(
      alignment: message.fromOwner
          ? Alignment.centerRight
          : Alignment.centerLeft,
      child: Container(
        constraints: const BoxConstraints(maxWidth: 480),
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: message.fromOwner
              ? colors.primary
              : colors.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SelectableText(
              message.content,
              style: TextStyle(
                color: message.fromOwner ? colors.onPrimary : colors.onSurface,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              time,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: message.fromOwner ? colors.onPrimary : colors.onSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReplyComposer extends StatefulWidget {
  const new();

  @override
  State<_ReplyComposer> createState() => _ReplyComposerState();
}

class _ReplyComposerState extends State<_ReplyComposer> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final sent = await context.read<ChatThreadCubit>().reply(_controller.text);
    if (sent) _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<ChatThreadCubit>().state;
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (state.error.isNotEmpty && state.status == LoadStatus.ready)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(
                  state.error,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ),
            Row(
              children: [
                Expanded(
                  child: CallbackShortcuts(
                    bindings: {
                      const SingleActivator(LogicalKeyboardKey.enter): _send,
                    },
                    child: TextField(
                      controller: _controller,
                      enabled: !state.sending,
                      minLines: 1,
                      maxLines: 4,
                      decoration: const InputDecoration(
                        hintText: 'Reply… (Shift+Enter for a new line)',
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  tooltip: 'Send reply',
                  onPressed: state.sending ? null : _send,
                  icon: const Icon(Icons.send),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _CallButton extends StatelessWidget {
  const new({required this.chatId});

  final String chatId;

  @override
  Widget build(BuildContext context) {
    final inCall = context.select<CallsCubit, bool>(
      (cubit) => cubit.state.inCall,
    );
    return IconButton(
      tooltip: inCall ? 'Already in a call' : 'Call visitor',
      icon: const Icon(Icons.call_outlined),
      onPressed: inCall
          ? null
          : () => context.read<CallsCubit>().callChat(chatId),
    );
  }
}
