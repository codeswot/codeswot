import 'package:codeswot_dashboard/features/notifications/notification_payload.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('NotificationPayload', () {
    test('parses chat payload and resolves chat route', () {
      final payload = NotificationPayload.fromData(const {
        'type': 'chat',
        'chatId': 'chat-123',
        'title': 'New message',
        'body': 'Hello',
      });

      expect(payload.kind, NotificationKind.chat);
      expect(payload.chatId, 'chat-123');
      expect(routeForPayload(payload), '/chats/chat-123');
    });

    test('parses call payload with callId and chatId', () {
      final payload = NotificationPayload.fromData(const {
        'type': 'call',
        'callId': 'call-1',
        'chatId': 'chat-1',
      });

      expect(payload.kind, NotificationKind.call);
      expect(payload.callId, 'call-1');
      expect(routeForPayload(payload), isNull);
    });

    test('parses inbox payload and resolves inbox route', () {
      final payload = NotificationPayload.fromData(const {'type': 'inbox'});

      expect(payload.kind, NotificationKind.inbox);
      expect(routeForPayload(payload), '/inbox');
    });

    test('handles unknown payload safely', () {
      final payload = NotificationPayload.fromData(const {'type': 123});

      expect(payload.kind, NotificationKind.unknown);
      expect(routeForPayload(payload), isNull);
    });
  });
}
