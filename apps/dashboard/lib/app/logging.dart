import 'dart:developer' as developer;

import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:logging/logging.dart';

final _blocLogger = Logger('bloc');

void configureLogging() {
  Logger.root.level = Level.INFO;
  Logger.root.onRecord.listen(
    (record) => developer.log(
      record.message,
      name: record.loggerName,
      level: record.level.value,
      error: record.error,
      stackTrace: record.stackTrace,
    ),
  );
  Bloc.observer = const LoggingBlocObserver();
}

class LoggingBlocObserver extends BlocObserver {
  const new();

  @override
  void onError(BlocBase<Object?> bloc, Object error, StackTrace stackTrace) {
    _blocLogger.severe('${bloc.runtimeType} failed', error, stackTrace);
    super.onError(bloc, error, stackTrace);
  }
}
