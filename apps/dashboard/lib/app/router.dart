import 'dart:async';

import 'package:codeswot_dashboard/app/shell.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:codeswot_dashboard/features/auth/sign_in_page.dart';
import 'package:codeswot_dashboard/features/chats/chat_pages.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_list_page.dart';
import 'package:codeswot_dashboard/features/content/profile_page.dart';
import 'package:codeswot_dashboard/features/content/record_editor_page.dart';
import 'package:codeswot_dashboard/features/inbox/inbox_page.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';

const signInPath = '/sign-in';
const homePath = '/chats';

class AuthListenable extends ChangeNotifier {
  StreamSubscription<bool>? _subscription;

  void follow(AuthCubit auth) {
    _subscription ??= auth.stream
        .map((state) => state.isSignedIn)
        .distinct()
        .listen((_) => notifyListeners());
  }

  @override
  void dispose() {
    unawaited(_subscription?.cancel());
    super.dispose();
  }
}

String? authRedirect({required bool signedIn, required String location}) {
  final onSignIn = location == signInPath;
  if (!signedIn) return onSignIn ? null : signInPath;
  return onSignIn ? homePath : null;
}

Widget _collectionPage(
  GoRouterState state,
  Widget Function(CollectionSpec spec) build,
) {
  final spec = listedCollectionNamed(state.pathParameters['collection'] ?? '');
  if (spec == null) return const MessageView(message: 'Unknown section.');
  return build(spec);
}

GoRouter buildRouter(AuthCubit auth, Listenable refresh) => GoRouter(
  initialLocation: homePath,
  refreshListenable: refresh,
  redirect: (context, state) => authRedirect(
    signedIn: auth.state.isSignedIn,
    location: state.matchedLocation,
  ),
  routes: [
    GoRoute(path: signInPath, builder: (_, _) => const SignInPage()),
    ShellRoute(
      builder: (context, state, child) =>
          DashboardShell(location: state.matchedLocation, child: child),
      routes: [
        GoRoute(path: homePath, builder: (_, _) => const ChatsPage()),
        GoRoute(
          path: '/chats/:chatId',
          builder: (_, state) =>
              ChatThreadPage(chatId: state.pathParameters['chatId'] ?? ''),
        ),
        GoRoute(path: '/inbox', builder: (_, _) => const InboxPage()),
        GoRoute(path: '/profile', builder: (_, _) => const ProfilePage()),
        GoRoute(
          path: '/content/:collection',
          builder: (_, state) => _collectionPage(
            state,
            (spec) => ContentListPage(spec: spec),
          ),
        ),
        GoRoute(
          path: '/content/:collection/new',
          builder: (_, state) => _collectionPage(
            state,
            (spec) => RecordEditorPage(spec: spec),
          ),
        ),
        GoRoute(
          path: '/content/:collection/:recordId',
          builder: (_, state) => _collectionPage(
            state,
            (spec) => RecordEditorPage(
              spec: spec,
              recordId: state.pathParameters['recordId'],
            ),
          ),
        ),
      ],
    ),
  ],
);
