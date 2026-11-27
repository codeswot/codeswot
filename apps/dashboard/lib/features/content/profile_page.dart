import 'package:codeswot_dashboard/backend/backend.dart';
import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:codeswot_dashboard/features/content/content_repository.dart';
import 'package:codeswot_dashboard/features/content/record_editor.dart';
import 'package:codeswot_dashboard/features/content/record_editor_cubit.dart';
import 'package:codeswot_dashboard/shared/feedback.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:pocketbase/pocketbase.dart';

class ProfilePage extends StatefulWidget {
  const new({super.key});

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  Future<RecordModel?>? _profile;

  void _load() {
    setState(() {
      _profile = context.read<ContentRepository>().first(profileSpec);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_profile == null) _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: FutureBuilder<RecordModel?>(
        future: _profile,
        builder: (context, snapshot) {
          final error = snapshot.error;
          if (error != null) {
            return MessageView(message: readableError(error), onRetry: _load);
          }
          if (snapshot.connectionState != ConnectionState.done) {
            return const LoadingView();
          }
          return BlocProvider(
            create: (context) => RecordEditorCubit(
              context.read<ContentRepository>(),
              profileSpec,
              record: snapshot.data,
            ),
            child: RecordEditor(onSaved: () {}),
          );
        },
      ),
    );
  }
}
