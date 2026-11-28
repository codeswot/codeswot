import 'package:codeswot_dashboard/app/theme.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/calls/call_overlay.dart';
import 'package:codeswot_dashboard/features/chats/chat_cubits.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/inbox/inbox.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

final class Destination extends Equatable {
  const new(this.label, this.icon, this.path);

  final String label;
  final IconData icon;
  final String path;

  @override
  List<Object> get props => [label, icon, path];
}

const Map<String, IconData> _collectionIcons = {
  'experience': Icons.work_history_outlined,
  'projects': Icons.rocket_launch_outlined,
  'mentors': Icons.school_outlined,
  'quotes': Icons.format_quote,
  'technologies': Icons.memory,
};

final List<Destination> destinations = [
  const Destination('Chats', Icons.chat_bubble_outline, '/chats'),
  const Destination('Inbox', Icons.inbox_outlined, '/inbox'),
  const Destination('Profile', Icons.person_outline, '/profile'),
  for (final spec in listedCollections)
    Destination(
      spec.title,
      _collectionIcons[spec.name] ?? Icons.folder_outlined,
      '/content/${spec.name}',
    ),
];

int destinationIndexFor(String location) {
  final index = destinations.indexWhere(
    (destination) =>
        location == destination.path ||
        location.startsWith('${destination.path}/'),
  );
  return index < 0 ? 0 : index;
}

const _wideLayoutWidth = 840.0;

class DashboardShell extends StatelessWidget {
  const new({required this.location, required this.child, super.key});

  final String location;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final selected = destinationIndexFor(location);
    void select(int index) => context.go(destinations[index].path);
    final wide = MediaQuery.sizeOf(context).width >= _wideLayoutWidth;
    if (!wide) {
      return Scaffold(
        drawer: _NavigationDrawer(selected: selected, onSelect: select),
        body: CallOverlay(child: child),
      );
    }
    return Scaffold(
      body: Row(
        children: [
          _Rail(selected: selected, onSelect: select),
          const VerticalDivider(width: 1),
          Expanded(child: CallOverlay(child: child)),
        ],
      ),
    );
  }
}

class _DestinationIcon extends StatelessWidget {
  const new({required this.destination});

  final Destination destination;

  @override
  Widget build(BuildContext context) {
    final count = switch (destination.path) {
      '/chats' => context.select<ChatsCubit, int>(
        (cubit) => cubit.state.awaitingReply,
      ),
      '/inbox' => context.select<InboxCubit, int>(
        (cubit) => cubit.state.unread,
      ),
      _ => 0,
    };
    return Badge.count(
      count: count,
      isLabelVisible: count > 0,
      child: Icon(destination.icon),
    );
  }
}

class _Rail extends StatelessWidget {
  const new({required this.selected, required this.onSelect});

  final int selected;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    return NavigationRail(
      extended: true,
      selectedIndex: selected,
      onDestinationSelected: onSelect,
      leading: Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Text(
          '{C}odeswot',
          style: brandMonospace(context).copyWith(color: BrandColors.accent),
        ),
      ),
      trailing: const Expanded(
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Padding(
            padding: EdgeInsets.only(bottom: 16),
            child: _SessionActions(),
          ),
        ),
      ),
      destinations: [
        for (final destination in destinations)
          NavigationRailDestination(
            icon: _DestinationIcon(destination: destination),
            label: Text(destination.label),
          ),
      ],
    );
  }
}

class _NavigationDrawer extends StatelessWidget {
  const new({required this.selected, required this.onSelect});

  final int selected;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    return NavigationDrawer(
      selectedIndex: selected,
      onDestinationSelected: (index) {
        Navigator.of(context).pop();
        onSelect(index);
      },
      children: [
        Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            '{C}odeswot',
            style: brandMonospace(context).copyWith(color: BrandColors.accent),
          ),
        ),
        for (final destination in destinations)
          NavigationDrawerDestination(
            icon: _DestinationIcon(destination: destination),
            label: Text(destination.label),
          ),
        const Padding(padding: EdgeInsets.all(16), child: _SessionActions()),
      ],
    );
  }
}

class _SessionActions extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final biometricEnabled = context.select<AuthCubit, bool>(
      (cubit) => cubit.state.biometricEnabled,
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (biometricEnabled)
          TextButton.icon(
            onPressed: context.read<AuthCubit>().lock,
            icon: const Icon(Icons.lock_outline),
            label: const Text('Lock'),
          ),
        TextButton.icon(
          onPressed: context.read<AuthCubit>().signOut,
          icon: const Icon(Icons.logout),
          label: const Text('Sign out'),
        ),
      ],
    );
  }
}
