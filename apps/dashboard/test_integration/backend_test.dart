import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:codeswot_dashboard/features/auth/auth_repository.dart';
import 'package:codeswot_dashboard/features/calls/call_api.dart';
import 'package:codeswot_dashboard/features/chats/chat_models.dart';
import 'package:codeswot_dashboard/features/chats/chat_repository.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:codeswot_dashboard/features/inbox/inbox.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:pocketbase/pocketbase.dart';

const _backendUrl = String.fromEnvironment('BACKEND_URL');
const _ownerEmail = String.fromEnvironment('OWNER_EMAIL');
const _ownerPassword = String.fromEnvironment('OWNER_PASSWORD');

final Uint8List _onePixelPng = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/'
  'eL9GtQAAAABJRU5ErkJggg==',
);

Future<PocketBase> _visitorClient() async {
  final visitor = PocketBase(_backendUrl);
  final email = 'visitor-${DateTime.now().microsecondsSinceEpoch}@test.invalid';
  const password = 'integration-visitor-password';
  await visitor
      .collection('visitors')
      .create(
        body: {
          'email': email,
          'password': password,
          'passwordConfirm': password,
        },
      );
  await visitor.collection('visitors').authWithPassword(email, password);
  return visitor;
}

void main() {
  final owner = PocketBase(_backendUrl);
  final content = ContentRepository(owner);

  setUpAll(() async {
    expect(_backendUrl, isNotEmpty, reason: 'run through `just integration`');
    await AuthRepository(
      owner,
    ).signIn(email: _ownerEmail, password: _ownerPassword);
  });

  test('the owner session is recognised', () {
    expect(AuthRepository(owner).isSignedIn, isTrue);
    expect(AuthRepository(owner).ownerEmail, _ownerEmail);
  });

  test('a project is created with a cover and technologies', () async {
    final technology = await content.save(technologiesSpec, {
      'name': const TextValue('Dart'),
    });

    final project = await content.save(projectsSpec, {
      ...draftFromRecord(projectsSpec, null),
      'title': const TextValue('Dashboard'),
      'technologies': ListValue([technology.id]),
      'cover': const FileValue().pick(
        PickedFile(name: 'cover.png', bytes: _onePixelPng),
      ),
    });

    final cover = project.getStringValue('cover');
    expect(cover, isNotEmpty);
    final response = await http.get(content.fileUrl(project, cover));
    expect(response.statusCode, 200);

    final listed = await content.list(projectsSpec);
    final expanded = listed
        .singleWhere((record) => record.id == project.id)
        .get<List<RecordModel>>('expand.technologies');
    expect(expanded.map((record) => record.getStringValue('name')), ['Dart']);
  });

  test('removing a file clears it on save', () async {
    final mentor = await content.save(mentorsSpec, {
      ...draftFromRecord(mentorsSpec, null),
      'name': const TextValue('Ada'),
      'avatar': const FileValue().pick(
        PickedFile(name: 'ada.png', bytes: _onePixelPng),
      ),
    });
    expect(mentor.getStringValue('avatar'), isNotEmpty);

    final draft = draftFromRecord(mentorsSpec, mentor);
    final cleared = await content.save(mentorsSpec, {
      ...draft,
      'avatar': FileValue(existing: mentor.getStringValue('avatar')).remove(),
    }, id: mentor.id);

    expect(cleared.getStringValue('avatar'), isEmpty);
    await content.delete(mentorsSpec, mentor.id);
  });

  test('the profile is created once and then updated', () async {
    final created = await content.save(profileSpec, {
      ...draftFromRecord(profileSpec, null),
      'introHeader': const TextValue('Hello'),
      'favoriteTools': const ListValue(['Go', 'Flutter']),
    });
    final found = await content.first(profileSpec);
    expect(found?.id, created.id);
    expect(found?.getListValue<String>('favoriteTools'), ['Go', 'Flutter']);
  });

  test('contact messages reach the inbox and can be handled', () async {
    final guest = PocketBase(_backendUrl);
    await guest
        .collection('contacts')
        .create(
          body: {
            'name': 'Grace',
            'email': 'grace@example.com',
            'message': 'Hello from the integration test',
          },
        );

    final inbox = InboxRepository(owner);
    final message = (await inbox.list()).firstWhere(
      (message) => message.name == 'Grace',
    );
    expect(message.read, isFalse);

    await inbox.markRead(message.id);
    expect(
      (await inbox.list()).firstWhere((each) => each.id == message.id).read,
      isTrue,
    );

    await inbox.delete(message.id);
    expect(
      (await inbox.list()).where((each) => each.id == message.id),
      isEmpty,
    );
  });

  test('calls report that they are not configured yet', () async {
    final visitor = await _visitorClient();
    final chat = await visitor
        .collection('chats')
        .create(body: {'visitor': visitor.authStore.record?.id});

    await expectLater(
      CallApi(owner).start(chat.id),
      throwsA(
        isA<ClientException>().having(
          (error) => error.statusCode,
          'statusCode',
          503,
        ),
      ),
    );
  });

  test('the owner sees visitor messages live and can reply', () async {
    final visitor = await _visitorClient();
    final chat = await visitor
        .collection('chats')
        .create(body: {'visitor': visitor.authStore.record?.id});

    final chats = ChatRepository(owner);
    final received = Completer<ChatMessage>();
    final unsubscribe = await chats.watch((change, message) {
      if (change == MessageChange.create && !message.fromOwner) {
        received.complete(message);
      }
    }, chatId: chat.id);

    await visitor
        .collection('messages')
        .create(
          body: {
            'chat': chat.id,
            'sender': 'visitor',
            'kind': 'text',
            'content': 'Are you available?',
          },
        );
    final live = await received.future.timeout(const Duration(seconds: 5));
    expect(live.content, 'Are you available?');
    await unsubscribe();

    await chats.reply(chat.id, 'Yes, tell me more.');
    final thread = await chats.thread(chat.id);
    expect(thread.map((message) => message.sender), [
      Sender.owner,
      Sender.visitor,
      Sender.owner,
    ]);

    final summary = summarizeChats(
      await chats.recentMessages(),
    ).firstWhere((summary) => summary.chatId == chat.id);
    expect(summary.awaitingReply, isFalse);
  });
}
