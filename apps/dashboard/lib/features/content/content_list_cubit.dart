import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

enum LoadStatus { loading, ready, failed }

final class ContentListState extends Equatable {
  const new({
    this.status = LoadStatus.loading,
    this.records = const [],
    this.error = '',
  });

  final LoadStatus status;
  final List<RecordModel> records;
  final String error;

  @override
  List<Object> get props => [status, records, error];
}

class ContentListCubit extends Cubit<ContentListState> {
  new(this._repository, this.spec) : super(const ContentListState());

  final ContentRepository _repository;
  final CollectionSpec spec;

  Future<void> load() async {
    emit(ContentListState(records: state.records));
    try {
      final records = await _repository.list(spec);
      emit(ContentListState(status: LoadStatus.ready, records: records));
    } on Object catch (error) {
      emit(
        ContentListState(
          status: LoadStatus.failed,
          records: state.records,
          error: readableError(error),
        ),
      );
    }
  }

  Future<void> delete(String id) async {
    try {
      await _repository.delete(spec, id);
      emit(
        ContentListState(
          status: LoadStatus.ready,
          records: [
            for (final record in state.records)
              if (record.id != id) record,
          ],
        ),
      );
    } on Object catch (error) {
      emit(
        ContentListState(
          status: LoadStatus.ready,
          records: state.records,
          error: readableError(error),
        ),
      );
    }
  }
}
