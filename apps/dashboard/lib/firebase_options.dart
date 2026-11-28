import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError(
        'DefaultFirebaseOptions have not been configured for web.',
      );
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      case TargetPlatform.macOS:
        return macos;
      case TargetPlatform.windows:
      case TargetPlatform.linux:
      case TargetPlatform.fuchsia:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyBuUUr1DwS-TZeeejq6dNCYmR9ms1mb4Mw',
    appId: '1:886657193194:android:6ba8e9243539fd27d33393',
    messagingSenderId: '886657193194',
    projectId: 'codeswot',
    databaseURL: 'https://codeswot-default-rtdb.firebaseio.com',
    storageBucket: 'codeswot.appspot.com',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyDp41bZdzRjK9wnRrrMeHnyCqWMtXcAIyY',
    appId: '1:886657193194:ios:c9681a5cff31d4b2d33393',
    messagingSenderId: '886657193194',
    projectId: 'codeswot',
    databaseURL: 'https://codeswot-default-rtdb.firebaseio.com',
    storageBucket: 'codeswot.appspot.com',
    iosClientId: '886657193194-p1t3taqtmh9oj255prd9olo0sthvm9o5.apps.googleusercontent.com',
    iosBundleId: 'dev.codeswot.app.codeswot',
  );

  static const FirebaseOptions macos = FirebaseOptions(
    apiKey: 'AIzaSyDp41bZdzRjK9wnRrrMeHnyCqWMtXcAIyY',
    appId: '1:886657193194:ios:c9681a5cff31d4b2d33393',
    messagingSenderId: '886657193194',
    projectId: 'codeswot',
    databaseURL: 'https://codeswot-default-rtdb.firebaseio.com',
    storageBucket: 'codeswot.appspot.com',
    iosClientId: '886657193194-p1t3taqtmh9oj255prd9olo0sthvm9o5.apps.googleusercontent.com',
    iosBundleId: 'dev.codeswot.app.codeswot',
  );
}
