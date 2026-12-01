import 'package:equatable/equatable.dart';

enum FieldKind {
  text,
  multiline,
  email,
  url,
  toggle,
  date,
  integer,
  stringList,
  image,
  pdf,
  relation,
}

final class FieldSpec extends Equatable {
  const new(
    this.name,
    this.label,
    this.kind, {
    this.required = false,
    this.relationCollection = '',
  });

  final String name;
  final String label;
  final FieldKind kind;
  final bool required;
  final String relationCollection;

  bool get isFile => kind == FieldKind.image || kind == FieldKind.pdf;

  @override
  List<Object> get props => [name, label, kind, required, relationCollection];
}

final class CollectionSpec extends Equatable {
  const new({
    required this.name,
    required this.title,
    required this.itemLabel,
    required this.titleField,
    required this.fields,
    this.subtitleField = '',
    this.sort = '-created',
  });

  final String name;
  final String title;
  final String itemLabel;
  final String titleField;
  final String subtitleField;
  final String sort;
  final List<FieldSpec> fields;

  String get expand => fields
      .where((field) => field.kind == FieldKind.relation)
      .map((field) => field.name)
      .join(',');

  @override
  List<Object> get props => [name, title, itemLabel, titleField, sort, fields];
}

const profileSpec = CollectionSpec(
  name: 'profile',
  title: 'Profile',
  itemLabel: 'profile',
  titleField: 'introHeader',
  fields: [
    FieldSpec('introHeader', 'Intro header', FieldKind.text),
    FieldSpec('intro', 'Intro', FieldKind.multiline),
    FieldSpec('headline', 'Hero headline', FieldKind.text),
    FieldSpec('tagline', 'Tagline', FieldKind.text),
    FieldSpec('aboutHeadline', 'About headline', FieldKind.text),
    FieldSpec('location', 'Location', FieldKind.text),
    FieldSpec('about', 'About', FieldKind.multiline),
    FieldSpec('email', 'Email', FieldKind.email),
    FieldSpec('favoriteTools', 'Favourite tools', FieldKind.stringList),
    FieldSpec('footTag', 'Footer tagline', FieldKind.text),
    FieldSpec('github', 'GitHub', FieldKind.url),
    FieldSpec('twitter', 'Twitter / X', FieldKind.url),
    FieldSpec('linkedIn', 'LinkedIn', FieldKind.url),
    FieldSpec('photo', 'Photo', FieldKind.image),
    FieldSpec('resume', 'Resume (PDF)', FieldKind.pdf),
  ],
);

const experienceSpec = CollectionSpec(
  name: 'experience',
  title: 'Experience',
  itemLabel: 'role',
  titleField: 'title',
  subtitleField: 'company',
  sort: '-start',
  fields: [
    FieldSpec('title', 'Role', FieldKind.text, required: true),
    FieldSpec('company', 'Company', FieldKind.text, required: true),
    FieldSpec('location', 'Location', FieldKind.text),
    FieldSpec('start', 'Start date', FieldKind.date, required: true),
    FieldSpec('end', 'End date', FieldKind.date),
    FieldSpec('current', 'Current role', FieldKind.toggle),
    FieldSpec('description', 'Description', FieldKind.multiline),
    FieldSpec('links', 'Links', FieldKind.stringList),
  ],
);

const projectsSpec = CollectionSpec(
  name: 'projects',
  title: 'Projects',
  itemLabel: 'project',
  titleField: 'title',
  subtitleField: 'description',
  sort: 'order,created',
  fields: [
    FieldSpec('title', 'Title', FieldKind.text, required: true),
    FieldSpec('description', 'Description', FieldKind.multiline),
    FieldSpec('cover', 'Cover image', FieldKind.image),
    FieldSpec(
      'technologies',
      'Technologies',
      FieldKind.relation,
      relationCollection: 'technologies',
    ),
    FieldSpec('links', 'Links', FieldKind.stringList),
    FieldSpec('featured', 'Case study', FieldKind.toggle),
    FieldSpec('kicker', 'Case study kicker', FieldKind.text),
    FieldSpec('pitch', 'Pitch', FieldKind.text),
    FieldSpec('problem', 'The problem', FieldKind.multiline),
    FieldSpec('built', 'What I built', FieldKind.multiline),
    FieldSpec('role', 'My role', FieldKind.text),
    FieldSpec('year', 'Year', FieldKind.text),
    FieldSpec('team', 'Team', FieldKind.text),
    FieldSpec('industries', 'Industries', FieldKind.stringList),
    FieldSpec(
      'diagram',
      'Diagram key (bookify, zapbook, codeswot, zendial)',
      FieldKind.text,
    ),
    FieldSpec('order', 'Order', FieldKind.integer),
  ],
);

const mentorsSpec = CollectionSpec(
  name: 'mentors',
  title: 'Mentors',
  itemLabel: 'mentor',
  titleField: 'name',
  subtitleField: 'title',
  sort: 'order,created',
  fields: [
    FieldSpec('name', 'Name', FieldKind.text, required: true),
    FieldSpec('title', 'Title', FieldKind.text),
    FieldSpec('bio', 'Bio', FieldKind.multiline),
    FieldSpec('avatar', 'Avatar', FieldKind.image),
    FieldSpec('github', 'GitHub', FieldKind.url),
    FieldSpec('twitter', 'Twitter / X', FieldKind.url),
    FieldSpec('linkedin', 'LinkedIn', FieldKind.url),
    FieldSpec('email', 'Email', FieldKind.email),
    FieldSpec('order', 'Order', FieldKind.integer),
  ],
);

const quotesSpec = CollectionSpec(
  name: 'quotes',
  title: 'Quotes',
  itemLabel: 'quote',
  titleField: 'quote',
  subtitleField: 'author',
  fields: [
    FieldSpec('quote', 'Quote', FieldKind.multiline, required: true),
    FieldSpec('author', 'Author', FieldKind.text),
    FieldSpec('featured', 'Show on the site', FieldKind.toggle),
  ],
);

const technologiesSpec = CollectionSpec(
  name: 'technologies',
  title: 'Technologies',
  itemLabel: 'technology',
  titleField: 'name',
  sort: 'name',
  fields: [FieldSpec('name', 'Name', FieldKind.text, required: true)],
);

const List<CollectionSpec> listedCollections = [
  experienceSpec,
  projectsSpec,
  mentorsSpec,
  quotesSpec,
  technologiesSpec,
];

CollectionSpec? listedCollectionNamed(String name) {
  for (final spec in listedCollections) {
    if (spec.name == name) return spec;
  }
  return null;
}
