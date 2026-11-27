import 'package:codeswot_dashboard/app/router.dart';
import 'package:codeswot_dashboard/app/shell.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('authRedirect', () {
    test('sends signed-out users to sign in', () {
      expect(authRedirect(signedIn: false, location: '/inbox'), signInPath);
    });

    test('leaves signed-out users on the sign-in page', () {
      expect(authRedirect(signedIn: false, location: signInPath), isNull);
    });

    test('moves signed-in users off the sign-in page', () {
      expect(authRedirect(signedIn: true, location: signInPath), homePath);
    });

    test('leaves signed-in users where they are', () {
      expect(authRedirect(signedIn: true, location: '/profile'), isNull);
    });
  });

  group('destinationIndexFor', () {
    int indexOf(String label) =>
        destinations.indexWhere((destination) => destination.label == label);

    test('highlights the section for nested pages', () {
      expect(destinationIndexFor('/chats/abc'), indexOf('Chats'));
      expect(destinationIndexFor('/content/projects/new'), indexOf('Projects'));
    });

    test('does not confuse sections that share a prefix', () {
      expect(destinationIndexFor('/inbox'), indexOf('Inbox'));
    });

    test('falls back to the first section', () {
      expect(destinationIndexFor('/unknown'), 0);
    });
  });
}
