import 'package:codeswot_dashboard/features/content/collection_spec.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('projects spec exposes case study fields', () {
    final names = projectsSpec.fields.map((f) => f.name).toList();
    expect(
      names,
      containsAll([
        'featured',
        'kicker',
        'pitch',
        'problem',
        'built',
        'role',
        'year',
        'team',
        'industries',
        'diagram',
      ]),
    );
    FieldKind kind(String n) =>
        projectsSpec.fields.firstWhere((f) => f.name == n).kind;
    expect(kind('industries'), FieldKind.stringList);
    expect(kind('featured'), FieldKind.toggle);
  });

  test('profile spec exposes headline fields', () {
    final names = profileSpec.fields.map((f) => f.name).toList();
    expect(
      names,
      containsAll(['headline', 'tagline', 'aboutHeadline', 'location']),
    );
  });
}
