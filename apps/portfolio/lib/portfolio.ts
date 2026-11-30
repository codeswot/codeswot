import {
  fromStoredDate,
  optional,
  optionalDate,
  optionalFile,
  type FileUrl,
  type StoredRecord,
} from './records';

export interface Profile {
  about: string;
  email: string;
  favoriteTools: string[];
  footTag: string;
  github: string;
  intro: string;
  introHeader: string;
  linkedIn: string;
  profilePhoto: string;
  resume: string;
  twitter: string;
  headline?: string;
  tagline?: string;
  aboutHeadline?: string;
  location?: string;
}

export interface Quote {
  id: string;
  author: string;
  quote: string;
}

export interface Mentor {
  id: string;
  name: string;
  title?: string;
  bio?: string;
  avatar?: string;
  github?: string;
  twitter?: string;
  linkedin?: string;
  email?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  title: string;
  description: string;
  start: string;
  end?: string;
  current: boolean;
  location?: string;
  links: string[];
}

export interface Tech {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  cover?: string;
  technologies: Tech[];
  links: string[];
  featured: boolean;
  industries: string[];
  kicker?: string;
  pitch?: string;
  problem?: string;
  built?: string;
  role?: string;
  year?: string;
  team?: string;
  diagram?: string;
}

export interface Portfolio {
  profile: Profile;
  quotes: Quote[];
  mentors: Mentor[];
  experience: ExperienceItem[];
  projects: Project[];
}

export interface ProfileRecord extends StoredRecord {
  introHeader: string;
  intro: string;
  about: string;
  email: string;
  favoriteTools: string[] | null;
  footTag: string;
  github: string;
  twitter: string;
  linkedIn: string;
  photo: string;
  resume: string;
  headline?: string;
  tagline?: string;
  aboutHeadline?: string;
  location?: string;
}

export interface QuoteRecord extends StoredRecord {
  quote: string;
  author: string;
}

export interface MentorRecord extends StoredRecord {
  name: string;
  title: string;
  bio: string;
  avatar: string;
  github: string;
  twitter: string;
  linkedin: string;
  email: string;
}

export interface ExperienceRecord extends StoredRecord {
  company: string;
  title: string;
  description: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  links: string[] | null;
}

export interface TechnologyRecord extends StoredRecord {
  name: string;
}

export interface ProjectRecord extends StoredRecord {
  title: string;
  description: string;
  cover: string;
  links: string[] | null;
  featured?: boolean;
  industries?: string[] | null;
  kicker?: string;
  pitch?: string;
  problem?: string;
  built?: string;
  role?: string;
  year?: string;
  team?: string;
  diagram?: string;
  expand?: { technologies?: TechnologyRecord[] };
}

export interface StoredPortfolio {
  profile?: ProfileRecord;
  quotes: QuoteRecord[];
  mentors: MentorRecord[];
  experience: ExperienceRecord[];
  projects: ProjectRecord[];
}

export const DEFAULT_PROFILE: Profile = {
  about: '',
  email: 'mubarak@codeswot.dev',
  favoriteTools: ['Flutter', 'ReactJs', 'NodeJs'],
  footTag: 'Built with coffee ☕, ReactJs and fun stuff by codeswot',
  github: 'https://github.com/codeswot',
  intro:
    'Your Friendly neighbourhood developer With great power comes great responsibilities, Hard work, studies and constant coding I have acquired the awesome power of building amazing applications and software solutions. I am a mobile developer with a passion for creating beautiful and functional user experiences.',
  introHeader: 'Hi 👋 I am Codeswot I Turn code into Stuff.',
  linkedIn: 'https://www.linkedin.com/in/codeswot/',
  profilePhoto: '/mubarak.jpg',
  resume: '',
  twitter: 'https://x.com/codeswot',
};

const orDefault = <Key extends keyof Profile>(
  key: Key,
  value: Profile[Key] | undefined,
): Profile[Key] => (value && value.length > 0 ? value : DEFAULT_PROFILE[key]);

export const toProfile = (record: ProfileRecord | undefined, fileUrl: FileUrl): Profile => {
  if (!record) return DEFAULT_PROFILE;
  return {
    about: orDefault('about', record.about),
    email: orDefault('email', record.email),
    favoriteTools: orDefault('favoriteTools', record.favoriteTools ?? undefined),
    footTag: orDefault('footTag', record.footTag),
    github: orDefault('github', record.github),
    intro: orDefault('intro', record.intro),
    introHeader: orDefault('introHeader', record.introHeader),
    linkedIn: orDefault('linkedIn', record.linkedIn),
    profilePhoto: orDefault('profilePhoto', optionalFile(record, record.photo, fileUrl)),
    resume: orDefault('resume', optionalFile(record, record.resume, fileUrl)),
    twitter: orDefault('twitter', record.twitter),
    headline: optional(record.headline),
    tagline: optional(record.tagline),
    aboutHeadline: optional(record.aboutHeadline),
    location: optional(record.location),
  };
};

export const toQuote = ({ id, quote, author }: QuoteRecord): Quote => ({ id, quote, author });

export const toMentor = (record: MentorRecord, fileUrl: FileUrl): Mentor => ({
  id: record.id,
  name: record.name,
  title: optional(record.title),
  bio: optional(record.bio),
  avatar: optionalFile(record, record.avatar, fileUrl),
  github: optional(record.github),
  twitter: optional(record.twitter),
  linkedin: optional(record.linkedin),
  email: optional(record.email),
});

export const toExperience = (record: ExperienceRecord): ExperienceItem => ({
  id: record.id,
  company: record.company,
  title: record.title,
  description: record.description,
  start: fromStoredDate(record.start),
  end: optionalDate(record.end),
  current: record.current,
  location: optional(record.location),
  links: record.links ?? [],
});

export const toProject = (record: ProjectRecord, fileUrl: FileUrl): Project => ({
  id: record.id,
  title: record.title,
  description: record.description,
  cover: optionalFile(record, record.cover, fileUrl),
  technologies: (record.expand?.technologies ?? []).map(({ id, name }) => ({ id, name })),
  links: record.links ?? [],
  featured: record.featured ?? false,
  industries: (record.industries ?? []).filter(Boolean),
  kicker: optional(record.kicker),
  pitch: optional(record.pitch),
  problem: optional(record.problem),
  built: optional(record.built),
  role: optional(record.role),
  year: optional(record.year),
  team: optional(record.team),
  diagram: optional(record.diagram),
});

export const buildPortfolio = (stored: StoredPortfolio, fileUrl: FileUrl): Portfolio => ({
  profile: toProfile(stored.profile, fileUrl),
  quotes: stored.quotes.map(toQuote),
  mentors: stored.mentors.map((mentor) => toMentor(mentor, fileUrl)),
  experience: stored.experience.map(toExperience),
  projects: stored.projects.map((project) => toProject(project, fileUrl)),
});

export const emptyPortfolio = (): Portfolio => ({
  profile: DEFAULT_PROFILE,
  quotes: [],
  mentors: [],
  experience: [],
  projects: [],
});
