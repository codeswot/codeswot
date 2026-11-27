import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_pages.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

String callPhaseLabel(CallPhase phase) => switch (phase) {
  CallPhase.connecting => 'Connecting…',
  CallPhase.waiting => 'Ringing…',
  CallPhase.connected => 'In call',
  CallPhase.failed => 'Call failed',
  CallPhase.idle => '',
};

class CallOverlay extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return BlocListener<CallsCubit, CallsState>(
      listenWhen: (previous, current) =>
          current.error.isNotEmpty && current.error != previous.error,
      listener: (context, state) => showFailure(context, state.error),
      child: Stack(
        children: [
          child,
          const Positioned(left: 16, right: 16, bottom: 16, child: _CallBar()),
        ],
      ),
    );
  }
}

class _CallBar extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final state = context.watch<CallsCubit>().state;
    final incoming = state.incoming;
    if (state.inCall) return _ActiveCall(state: state);
    if (incoming != null) return _IncomingCall(call: incoming);
    return const SizedBox.shrink();
  }
}

class _CallCard extends StatelessWidget {
  const new({required this.title, required this.actions});

  final String title;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Align(
        alignment: Alignment.bottomCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: Card(
            elevation: 8,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                children: [
                  const Icon(Icons.call),
                  const SizedBox(width: 12),
                  Expanded(child: Text(title)),
                  ...actions,
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _IncomingCall extends StatelessWidget {
  const new({required this.call});

  final CallRecord call;

  @override
  Widget build(BuildContext context) {
    final cubit = context.read<CallsCubit>();
    return _CallCard(
      title: '${shortChatName(call.chatId)} is calling',
      actions: [
        TextButton(onPressed: cubit.decline, child: const Text('Decline')),
        const SizedBox(width: 8),
        FilledButton.icon(
          onPressed: cubit.accept,
          icon: const Icon(Icons.call),
          label: const Text('Answer'),
        ),
      ],
    );
  }
}

class _ActiveCall extends StatelessWidget {
  const new({required this.state});

  final CallsState state;

  @override
  Widget build(BuildContext context) {
    final cubit = context.read<CallsCubit>();
    final chatId = state.active?.chatId ?? '';
    final who = chatId.isEmpty ? 'Visitor' : shortChatName(chatId);
    return _CallCard(
      title: '$who · ${callPhaseLabel(state.phase)}',
      actions: [
        IconButton(
          tooltip: state.muted ? 'Unmute' : 'Mute',
          icon: Icon(state.muted ? Icons.mic_off : Icons.mic),
          onPressed: cubit.toggleMute,
        ),
        IconButton.filled(
          tooltip: 'Hang up',
          style: IconButton.styleFrom(
            backgroundColor: Theme.of(context).colorScheme.error,
          ),
          icon: const Icon(Icons.call_end),
          onPressed: cubit.hangUp,
        ),
      ],
    );
  }
}
