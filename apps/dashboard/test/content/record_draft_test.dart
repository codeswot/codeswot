import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pocketbase/pocketbase.dart';

RecordModel _experienceRecord() => RecordModel.fromJson({
  'id': 'job1',
  'collectionId': 'experience',
  'collectionName': 'experience',
  'title': 'Engineer',
  'company': 'Whitenoise',
  'location': '',
  'start': '2024-11-01 00:00:00.000Z',
  'end': '',
  'current': true,
  'description': 'Messaging',
  'links': ['https://whitenoise.chat'],
});

void main() {
  group('draftFromRecord', () {
    test('reads every field into a typed value', () {
      final draft = draftFromRecord(experienceSpec, _experienceRecord());

      expect(draft['title'], const TextValue('Engineer'));
      expect(draft['current'], const ToggleValue(enabled: true));
      expect(draft['start'], DateValue(DateTime.utc(2024, 11)));
      expect(draft['end'], const DateValue(null));
      expect(draft['links'], const ListValue(['https://whitenoise.chat']));
    });

    test('starts a new record with empty values', () {
      final draft = draftFromRecord(projectsSpec, null);

      expect(draft['title'], const TextValue(''));
      expect(draft['order'], const TextValue(''));
      expect(draft['cover'], const FileValue());
      expect(draft['technologies'], const ListValue([]));
    });
  });

  group('bodyFromDraft', () {
    test('trims text, parses numbers and serialises dates as UTC', () {
      final body = bodyFromDraft(experienceSpec, {
        ...draftFromRecord(experienceSpec, null),
        'title': const TextValue('  Lead  '),
        'start': DateValue(DateTime.utc(2025, 3, 2)),
        'links': const ListValue([' https://a.dev ', '  ']),
      });

      expect(body['title'], 'Lead');
      expect(body['start'], '2025-03-02T00:00:00.000Z');
      expect(body['end'], '');
      expect(body['links'], ['https://a.dev']);
    });

    test('turns the order field into a whole number', () {
      final body = bodyFromDraft(projectsSpec, {
        ...draftFromRecord(projectsSpec, null),
        'title': const TextValue('App'),
        'order': const TextValue(' 3 '),
      });

      expect(body['order'], 3);
    });

    test('leaves untouched files out of the body', () {
      final body = bodyFromDraft(mentorsSpec, {
        ...draftFromRecord(mentorsSpec, null),
        'avatar': const FileValue(existing: 'ada.png'),
      });

      expect(body.containsKey('avatar'), isFalse);
    });

    test('clears a removed file with null', () {
      final body = bodyFromDraft(mentorsSpec, {
        ...draftFromRecord(mentorsSpec, null),
        'avatar': const FileValue(existing: 'ada.png').remove(),
      });

      expect(body.containsKey('avatar'), isTrue);
      expect(body['avatar'], isNull);
    });
  });

  group('filesFromDraft', () {
    test('returns only newly picked files', () {
      const picked = PickedFile(name: 'cover.png', bytes: [1, 2, 3]);
      final files = filesFromDraft(projectsSpec, {
        ...draftFromRecord(projectsSpec, null),
        'cover': const FileValue().pick(picked),
      });

      expect(files, {'cover': picked});
    });
  });

  group('validateDraft', () {
    test('reports missing required fields', () {
      final errors = validateDraft(
        experienceSpec,
        draftFromRecord(experienceSpec, null),
      );

      expect(errors.keys, containsAll(['title', 'company', 'start']));
      expect(errors['title'], 'Role is required');
    });

    test('checks email, link and number formats', () {
      final errors = validateDraft(mentorsSpec, {
        ...draftFromRecord(mentorsSpec, null),
        'name': const TextValue('Ada'),
        'email': const TextValue('not-an-email'),
        'github': const TextValue('github.com/ada'),
        'order': const TextValue('first'),
      });

      expect(errors, {
        'email': 'Enter a valid email',
        'github': 'Enter a full link starting with https://',
        'order': 'Enter a whole number',
      });
    });

    test('accepts a complete record', () {
      expect(
        validateDraft(
          experienceSpec,
          draftFromRecord(experienceSpec, _experienceRecord()),
        ),
        isEmpty,
      );
    });
  });

  test('parseStoredDate accepts the stored format', () {
    expect(
      parseStoredDate('2026-11-12 10:30:00.000Z'),
      DateTime.utc(2026, 11, 12, 10, 30),
    );
    expect(parseStoredDate(''), isNull);
  });
}
