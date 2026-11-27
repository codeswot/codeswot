import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/field_value.dart';
import 'package:codeswot_dashboard/features/content/record_draft.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

enum EditorStatus { editing, saving, saved, failed }

final class RecordEditorState extends Equatable {
  const new({
    required this.draft,
    this.record,
    this.status = EditorStatus.editing,
    this.fieldErrors = const {},
    this.error = '',
    this.relationOptions = const {},
  });

  final RecordDraft draft;
  final RecordModel? record;
  final EditorStatus status;
  final Map<String, String> fieldErrors;
  final String error;
  final Map<String, List<RelationOption>> relationOptions;

  bool get isNew => record == null;

  RecordEditorState copyWith({
    RecordDraft? draft,
    RecordModel? record,
    EditorStatus? status,
    Map<String, String>? fieldErrors,
    String? error,
    Map<String, List<RelationOption>>? relationOptions,
  }) => RecordEditorState(
    draft: draft ?? this.draft,
    record: record ?? this.record,
    status: status ?? this.status,
    fieldErrors: fieldErrors ?? this.fieldErrors,
    error: error ?? this.error,
    relationOptions: relationOptions ?? this.relationOptions,
  );

  @override
  List<Object?> get props => [
    draft,
    record?.id,
    record?.get<String>('updated', ''),
    status,
    fieldErrors,
    error,
    relationOptions,
  ];
}

class RecordEditorCubit extends Cubit<RecordEditorState> {
  new(this._repository, this.spec, {RecordModel? record})
    : super(
        RecordEditorState(
          draft: draftFromRecord(spec, record),
          record: record,
        ),
      );

  final ContentRepository _repository;
  final CollectionSpec spec;

  Future<void> loadRelationOptions() async {
    final relations = spec.fields.where(
      (field) => field.kind == FieldKind.relation,
    );
    try {
      final options = {
        for (final field in relations)
          field.name: await _repository.relationOptions(
            field.relationCollection,
          ),
      };
      emit(state.copyWith(relationOptions: options));
    } on Object catch (error) {
      emit(state.copyWith(error: readableError(error)));
    }
  }

  void change(String field, FieldValue value) {
    final errors = {...state.fieldErrors}..remove(field);
    emit(
      state.copyWith(
        draft: {...state.draft, field: value},
        fieldErrors: errors,
        status: EditorStatus.editing,
        error: '',
      ),
    );
  }

  Future<void> save() async {
    final errors = validateDraft(spec, state.draft);
    if (errors.isNotEmpty) {
      emit(state.copyWith(fieldErrors: errors, status: EditorStatus.failed));
      return;
    }
    emit(state.copyWith(status: EditorStatus.saving, error: ''));
    try {
      final saved = await _repository.save(
        spec,
        state.draft,
        id: state.record?.id,
      );
      emit(
        RecordEditorState(
          draft: draftFromRecord(spec, saved),
          record: saved,
          status: EditorStatus.saved,
          relationOptions: state.relationOptions,
        ),
      );
    } on Object catch (error) {
      emit(
        state.copyWith(
          status: EditorStatus.failed,
          error: readableError(error),
        ),
      );
    }
  }
}
