import 'package:codeswot_dashboard/app/router.dart';
import 'package:codeswot_dashboard/app/theme.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/calls/call_media.dart';
import 'package:codeswot_dashboard/features/calls/calls_cubit.dart';
import 'package:codeswot_dashboard/features/chats/chat_cubits.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/inbox/inbox.dart';
import 'package:codeswot_dashboard/shared/started.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:pocketbase/pocketbase.dart';

class DashboardApp extends StatelessWidget {
  const new({required this.backend, super.key});

  final PocketBase backend;

  @override
  Widget build(BuildContext context) {
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider(create: (_) => AuthRepository(backend)),
        RepositoryProvider(create: (_) => ContentRepository(backend)),
        RepositoryProvider(create: (_) => InboxRepository(backend)),
        RepositoryProvider(create: (_) => ChatRepository(backend)),
        RepositoryProvider.value(value: backend),
      ],
      child: BlocProvider(
        create: (context) => started(
          AuthCubit(context.read<AuthRepository>()),
          (cubit) => cubit.refreshSession(),
        ),
        child: const _RoutedApp(),
      ),
    );
  }
}

class _RoutedApp extends StatefulWidget {
  const new();

  @override
  State<_RoutedApp> createState() => _RoutedAppState();
}

class _RoutedAppState extends State<_RoutedApp> {
  final AuthListenable _authListenable = AuthListenable();
  GoRouter? _router;

  GoRouter _routerFor(AuthCubit auth) {
    _authListenable.follow(auth);
    return _router ??= buildRouter(auth, _authListenable);
  }

  @override
  void dispose() {
    _authListenable.dispose();
    _router?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'codeswot dashboard',
      theme: buildTheme(),
      routerConfig: _routerFor(context.read<AuthCubit>()),
      builder: (context, child) => BlocBuilder<AuthCubit, AuthState>(
        buildWhen: (previous, current) =>
            previous.isSignedIn != current.isSignedIn,
        builder: (context, auth) => auth.isSignedIn
            ? _LiveData(child: child ?? const SizedBox.shrink())
            : child ?? const SizedBox.shrink(),
      ),
    );
  }
}

class _LiveData extends StatelessWidget {
  const new({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(
          create: (context) => started(
            ChatsCubit(context.read<ChatRepository>()),
            (cubit) => cubit.start(),
          ),
        ),
        BlocProvider(
          create: (context) => started(
            InboxCubit(context.read<InboxRepository>()),
            (cubit) => cubit.start(),
          ),
        ),
        BlocProvider(
          create: (context) {
            final api = CallApi(context.read<PocketBase>());
            return started(
              CallsCubit(api, () => WebRtcCallMedia(api)),
              (cubit) => cubit.start(),
            );
          },
        ),
      ],
      child: child,
    );
  }
}
