import { describe, expect, test } from 'bun:test';
import {
  buildPortfolio,
  DEFAULT_PROFILE,
  emptyPortfolio,
  toExperience,
  toMentor,
  toProfile,
  toProject,
  type ExperienceRecord,
  type MentorRecord,
  type ProfileRecord,
  type ProjectRecord,
} from './portfolio';
import type { FileUrl } from './records';

const fileUrl: FileUrl = (record, filename) =>
  `https://files.test/${record.collectionName}/${record.id}/${filename}`;

const stored = { collectionId: 'collection', collectionName: 'test' };

const profileRecord = (overrides: Partial<ProfileRecord> = {}): ProfileRecord => ({
  ...stored,
  id: 'profile1',
  introHeader: '',
  intro: '',
  about: '',
  email: '',
  favoriteTools: null,
  footTag: '',
  github: '',
  twitter: '',
  linkedIn: '',
  photo: '',
  resume: '',
  ...overrides,
});

describe('toProfile', () => {
  test('returns the defaults when no profile exists', () => {
    expect(toProfile(undefined, fileUrl)).toEqual(DEFAULT_PROFILE);
  });

  test('falls back to defaults for every empty field', () => {
    expect(toProfile(profileRecord(), fileUrl)).toEqual(DEFAULT_PROFILE);
  });

  test('keeps stored values and resolves files to urls', () => {
    const profile = toProfile(
      profileRecord({
        email: 'me@codeswot.dev',
        photo: 'me.jpg',
        resume: 'cv.pdf',
        favoriteTools: ['Go'],
      }),
      fileUrl,
    );
    expect(profile.email).toBe('me@codeswot.dev');
    expect(profile.profilePhoto).toBe('https://files.test/test/profile1/me.jpg');
    expect(profile.resume).toBe('https://files.test/test/profile1/cv.pdf');
    expect(profile.favoriteTools).toEqual(['Go']);
  });

  test('maps headline fields', () => {
    const profile = toProfile(
      profileRecord({ headline: 'Senior Software Architect.', location: '' }),
      fileUrl,
    );
    expect(profile.headline).toBe('Senior Software Architect.');
    expect(profile.location).toBeUndefined();
  });

  test('treats an empty tools list as missing', () => {
    expect(toProfile(profileRecord({ favoriteTools: [] }), fileUrl).favoriteTools).toEqual(
      DEFAULT_PROFILE.favoriteTools,
    );
  });
});

describe('toMentor', () => {
  const mentor: MentorRecord = {
    ...stored,
    id: 'mentor1',
    name: 'Ada',
    title: '',
    bio: 'First programmer',
    avatar: 'ada.png',
    github: 'https://github.com/ada',
    twitter: '',
    linkedin: '',
    email: '',
  };

  test('drops empty optional fields', () => {
    const result = toMentor(mentor, fileUrl);
    expect(result.title).toBeUndefined();
    expect(result.twitter).toBeUndefined();
    expect(result.github).toBe('https://github.com/ada');
  });

  test('resolves the avatar to a url', () => {
    expect(toMentor(mentor, fileUrl).avatar).toBe('https://files.test/test/mentor1/ada.png');
    expect(toMentor({ ...mentor, avatar: '' }, fileUrl).avatar).toBeUndefined();
  });
});

describe('toExperience', () => {
  const record: ExperienceRecord = {
    ...stored,
    id: 'job1',
    company: 'Whitenoise',
    title: 'Engineer',
    description: 'Messaging',
    location: '',
    start: '2024-11-01 00:00:00.000Z',
    end: '',
    current: true,
    links: null,
  };

  test('converts stored dates to ISO strings browsers can parse', () => {
    expect(toExperience(record).start).toBe('2024-11-01T00:00:00.000Z');
    expect(new Date(toExperience(record).start).getUTCFullYear()).toBe(2024);
  });

  test('leaves a missing end date undefined and links empty', () => {
    const item = toExperience(record);
    expect(item.end).toBeUndefined();
    expect(item.links).toEqual([]);
    expect(item.location).toBeUndefined();
  });
});

describe('toProject', () => {
  const record: ProjectRecord = {
    ...stored,
    id: 'project1',
    title: 'Stonebook',
    description: 'POS',
    cover: '',
    links: ['https://play.google.com/app'],
    expand: { technologies: [{ ...stored, id: 'go', name: 'Go' }] },
  };

  test('flattens expanded technologies', () => {
    expect(toProject(record, fileUrl).technologies).toEqual([{ id: 'go', name: 'Go' }]);
  });

  test('keeps store and website links', () => {
    expect(toProject(record, fileUrl).links).toEqual(['https://play.google.com/app']);
    expect(toProject({ ...record, links: null }, fileUrl).links).toEqual([]);
  });

  test('maps case study fields', () => {
    const project = toProject(
      {
        ...record,
        featured: true,
        kicker: 'Offline-first ERP',
        industries: ['Wallets', 'Crypto'],
        role: '',
      },
      fileUrl,
    );
    expect(project.featured).toBe(true);
    expect(project.kicker).toBe('Offline-first ERP');
    expect(project.industries).toEqual(['Wallets', 'Crypto']);
    expect(project.role).toBeUndefined();
  });

  test('tolerates records created before the redesign', () => {
    const project = toProject(record, fileUrl);
    expect(project.featured).toBe(false);
    expect(project.industries).toEqual([]);
    expect(project.pitch).toBeUndefined();
  });

  test('handles a project without technologies or cover', () => {
    const project = toProject({ ...record, expand: undefined }, fileUrl);
    expect(project.technologies).toEqual([]);
    expect(project.cover).toBeUndefined();
  });
});

describe('buildPortfolio', () => {
  test('maps every collection into the page model', () => {
    const portfolio = buildPortfolio(
      {
        quotes: [{ ...stored, id: 'quote1', quote: 'Ship it', author: 'Me' }],
        mentors: [],
        experience: [],
        projects: [],
      },
      fileUrl,
    );
    expect(portfolio.profile).toEqual(DEFAULT_PROFILE);
    expect(portfolio.quotes).toEqual([{ id: 'quote1', quote: 'Ship it', author: 'Me' }]);
  });
});

describe('emptyPortfolio', () => {
  test('returns the default profile and empty lists', () => {
    expect(emptyPortfolio()).toEqual({
      profile: DEFAULT_PROFILE,
      quotes: [],
      mentors: [],
      experience: [],
      projects: [],
    });
  });
});
