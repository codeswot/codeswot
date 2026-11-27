import 'package:bloc_test/bloc_test.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:codeswot_dashboard/features/content/record_editor_cubit.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:pocketbase/pocketbase.dart';

class _MockContentRepository extends Mock implements ContentRepository;

void main() {
  late _MockContentRepository repository;

  setUpAll(() => registerFallbackValue(technologiesSpec));
  setUp(() => repository = _MockContentRepository());

  blocTest<RecordEditorCubit, RecordEditorState>(
    'refuses to save while a required field is empty',
    build: () => RecordEditorCubit(repository, technologiesSpec),
    act: (cubit) => cubit.save(),
    verify: (cubit) {
      expect(cubit.state.status, EditorStatus.failed);
      expect(cubit.state.fieldErrors, {'name': 'Name is required'});
      verifyNever(() => repository.save(any(), any(), id: any(named: 'id')));
    },
  );

  blocTest<RecordEditorCubit, RecordEditorState>(
    'saves a valid draft and adopts the saved record',
    build: () {
      when(
        () => repository.save(technologiesSpec, any(), id: any(named: 'id')),
      ).thenAnswer(
        (_) async => RecordModel.fromJson({'id': 'go', 'name': 'Go'}),
      );
      return RecordEditorCubit(repository, technologiesSpec);
    },
    act: (cubit) async {
      cubit.change('name', const TextValue('Go'));
      await cubit.save();
    },
    verify: (cubit) {
      expect(cubit.state.status, EditorStatus.saved);
      expect(cubit.state.record?.id, 'go');
      expect(cubit.state.isNew, isFalse);
    },
  );

  blocTest<RecordEditorCubit, RecordEditorState>(
    'clears a field error as soon as the field changes',
    build: () => RecordEditorCubit(repository, technologiesSpec),
    act: (cubit) async {
      await cubit.save();
      cubit.change('name', const TextValue('G'));
    },
    verify: (cubit) => expect(cubit.state.fieldErrors, isEmpty),
  );

  blocTest<RecordEditorCubit, RecordEditorState>(
    'loads options for relation fields',
    build: () {
      when(() => repository.relationOptions('technologies')).thenAnswer(
        (_) async => const [RelationOption(id: 'go', label: 'Go')],
      );
      return RecordEditorCubit(repository, projectsSpec);
    },
    act: (cubit) => cubit.loadRelationOptions(),
    verify: (cubit) => expect(cubit.state.relationOptions, {
      'technologies': const [RelationOption(id: 'go', label: 'Go')],
    }),
  );
}
