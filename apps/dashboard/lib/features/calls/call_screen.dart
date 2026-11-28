import 'dart:async';

import 'package:codeswot_dashboard/app/theme.dart';
import 'package:codeswot_dashboard/features/calls/call_models.dart';
import 'package:codeswot_dashboard/features/calls/call_overlay.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_pages.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

class IncomingCallScreen extends StatelessWidget {
  const new({required this.call, super.key});

  final CallRecord call;

  @override
  Widget build(BuildContext context) {
    final cubit = context.read<CallsCubit>();
    final caller = shortChatName(call.chatId);
    return Material(
      color: BrandColors.background,
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: BrandColors.accent.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: BrandColors.accent.withValues(alpha: 0.35),
                  ),
                ),
                child: Text(
                  'Incoming voice call',
                  style: Theme.of(
                    context,
                  ).textTheme.labelLarge?.copyWith(color: BrandColors.accent),
                ),
              ),
              const Spacer(),
              const _PulsingCallerAvatar(),
              const SizedBox(height: 28),
              Text(
                caller,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: BrandColors.text,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                'Portfolio visitor',
                style: Theme.of(
                  context,
                ).textTheme.bodyLarge?.copyWith(color: BrandColors.muted),
              ),
              const Spacer(),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 320),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _CallActionButton(
                      icon: Icons.call_end,
                      label: 'Decline',
                      backgroundColor: BrandColors.danger,
                      foregroundColor: Colors.white,
                      size: 68,
                      onPressed: cubit.decline,
                    ),
                    _CallActionButton(
                      icon: Icons.call,
                      label: 'Answer',
                      backgroundColor: BrandColors.accent,
                      foregroundColor: BrandColors.background,
                      size: 68,
                      onPressed: cubit.accept,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}

class ActiveCallScreen extends StatelessWidget {
  const new({required this.state, super.key});

  final CallsState state;

  @override
  Widget build(BuildContext context) {
    final cubit = context.read<CallsCubit>();
    final chatId = state.active?.chatId ?? '';
    final caller = chatId.isEmpty ? 'Visitor' : shortChatName(chatId);
    final connectedAt = state.connectedAt;

    return Material(
      color: BrandColors.background,
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  IconButton(
                    tooltip: 'Minimize call',
                    icon: const Icon(Icons.keyboard_arrow_down, size: 28),
                    onPressed: cubit.minimize,
                  ),
                  if (chatId.isNotEmpty)
                    TextButton.icon(
                      onPressed: () {
                        cubit.minimize();
                        context.go('/chats/$chatId');
                      },
                      icon: const Icon(Icons.chat_bubble_outline, size: 18),
                      label: const Text('Open chat'),
                    ),
                ],
              ),
              const Spacer(),
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: BrandColors.surface,
                  border: Border.all(
                    color: state.phase == CallPhase.connected
                        ? BrandColors.accent
                        : BrandColors.accent.withValues(alpha: 0.4),
                    width: 2.5,
                  ),
                ),
                child: const Icon(
                  Icons.person,
                  size: 56,
                  color: BrandColors.accent,
                ),
              ),
              const SizedBox(height: 24),
              Text(
                caller,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: BrandColors.text,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              if (state.phase == CallPhase.connected && connectedAt != null)
                _CallDurationText(startedAt: connectedAt)
              else
                Text(
                  callPhaseLabel(state.phase),
                  style: brandMonospace(
                    context,
                  ).copyWith(color: BrandColors.accent),
                ),
              const Spacer(),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 360),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _CallActionButton(
                      icon: state.muted ? Icons.mic_off : Icons.mic,
                      label: state.muted ? 'Unmute' : 'Mute',
                      backgroundColor: state.muted
                          ? BrandColors.text
                          : BrandColors.surface,
                      foregroundColor: state.muted
                          ? BrandColors.background
                          : BrandColors.text,
                      onPressed: cubit.toggleMute,
                    ),
                    _CallActionButton(
                      icon: state.speakerOn
                          ? Icons.volume_up
                          : Icons.volume_down,
                      label: 'Speaker',
                      backgroundColor: state.speakerOn
                          ? BrandColors.text
                          : BrandColors.surface,
                      foregroundColor: state.speakerOn
                          ? BrandColors.background
                          : BrandColors.text,
                      onPressed: cubit.toggleSpeaker,
                    ),
                    _CallActionButton(
                      icon: Icons.call_end,
                      label: 'End',
                      backgroundColor: BrandColors.danger,
                      foregroundColor: Colors.white,
                      onPressed: cubit.hangUp,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }
}

class _CallActionButton extends StatelessWidget {
  const new({
    required this.icon,
    required this.label,
    required this.backgroundColor,
    required this.foregroundColor,
    required this.onPressed,
    this.size = 60,
  });

  final IconData icon;
  final String label;
  final Color backgroundColor;
  final Color foregroundColor;
  final VoidCallback onPressed;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: size,
          height: size,
          child: IconButton.filled(
            tooltip: label,
            onPressed: onPressed,
            style: IconButton.styleFrom(
              backgroundColor: backgroundColor,
              foregroundColor: foregroundColor,
            ),
            icon: Icon(icon, size: size * 0.44),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          label,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: BrandColors.muted),
        ),
      ],
    );
  }
}

class _PulsingCallerAvatar extends StatefulWidget {
  const new();

  @override
  State<_PulsingCallerAvatar> createState() => _PulsingCallerAvatarState();
}

class _PulsingCallerAvatarState extends State<_PulsingCallerAvatar>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..repeat();
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    return SizedBox(
      width: 176,
      height: 176,
      child: Stack(
        alignment: Alignment.center,
        children: [
          if (controller != null)
            AnimatedBuilder(
              animation: controller,
              builder: (context, _) {
                final scale = 1.0 + (controller.value * 0.42);
                final opacity = (1.0 - controller.value) * 0.45;
                return Transform.scale(
                  scale: scale,
                  child: Container(
                    width: 120,
                    height: 120,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: BrandColors.accent.withValues(alpha: opacity),
                        width: 2,
                      ),
                    ),
                  ),
                );
              },
            ),
          Container(
            width: 120,
            height: 120,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: BrandColors.surface,
              border: Border.all(color: BrandColors.accent, width: 2),
            ),
            child: const Icon(
              Icons.call,
              size: 48,
              color: BrandColors.accent,
            ),
          ),
        ],
      ),
    );
  }
}

class _CallDurationText extends StatefulWidget {
  const new({required this.startedAt});

  final DateTime startedAt;

  @override
  State<_CallDurationText> createState() => _CallDurationTextState();
}

class _CallDurationTextState extends State<_CallDurationText> {
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final elapsed = DateTime.now().difference(widget.startedAt);
    final totalSeconds = elapsed.isNegative ? 0 : elapsed.inSeconds;
    final minutes = (totalSeconds ~/ 60).toString().padLeft(2, '0');
    final seconds = (totalSeconds % 60).toString().padLeft(2, '0');
    return Text(
      '$minutes:$seconds',
      style: brandMonospace(context).copyWith(color: BrandColors.accent),
    );
  }
}
