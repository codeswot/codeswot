import 'package:pocketbase/pocketbase.dart';

class AuthRepository {
  const new(this._backend);

  final PocketBase _backend;

  static const ownerCollection = '_superusers';

  bool get isSignedIn =>
      _backend.authStore.isValid &&
      _backend.authStore.record?.collectionName == ownerCollection;

  String get ownerEmail =>
      _backend.authStore.record?.getStringValue('email') ?? '';

  Future<void> signIn({required String email, required String password}) =>
      _backend.collection(ownerCollection).authWithPassword(email, password);

  Future<void> refresh() => _backend.collection(ownerCollection).authRefresh();

  void signOut() => _backend.authStore.clear();
}
