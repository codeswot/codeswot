import type { Portfolio, Profile } from './portfolio';

export const SITE_URL = 'https://codeswot.dev';
export const SITE_TITLE = 'Mubarak Ibrahim (Codeswot) · Senior Fullstack Engineer & CTO';
export const SITE_DESCRIPTION =
  'Portfolio of Mubarak Saeed Ibrahim (Mubarak Ibrahim / Codeswot) · Senior Fullstack Engineer & CTO with 7+ years of experience building Node.js/TypeScript backends, Next.js web apps, Flutter mobile apps, and offline-first systems.';

export const EXTRA_PROFILES = [
  { label: 'About.me', href: 'https://about.me/codeswot' },
  { label: 'Linktree', href: 'https://linktr.ee/codeswot' },
] as const;

export const EXTRA_SAME_AS = [
  'https://about.me/codeswot',
  'https://linktr.ee/codeswot',
  'https://codeswot.medium.com',
  'https://www.youtube.com/channel/UCcwc81oTwAz2XWGuoUDaW0g',
] as const;

const CORE_SKILLS = [
  'Flutter',
  'Next.js',
  'Node.js',
  'TypeScript',
  'PostgreSQL',
  'Redis',
  'PocketBase',
  'Go',
  'WebRTC',
  'Cloudflare',
  'Nostr',
  'Rust',
] as const;

export const toAbsoluteUrl = (pathOrUrl: string): string => {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return SITE_URL;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `${SITE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
};

const dedupePreserveOrder = (values: string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
};

export const buildSameAs = (profile: Pick<Profile, 'github' | 'linkedIn' | 'twitter'>): string[] =>
  dedupePreserveOrder([profile.github, profile.linkedIn, profile.twitter, ...EXTRA_SAME_AS]);

export const buildStructuredData = (portfolio: Portfolio) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: 'Mubarak Saeed Ibrahim',
      givenName: 'Mubarak',
      additionalName: 'Saeed',
      familyName: 'Ibrahim',
      alternateName: ['Mubarak Ibrahim', 'Mubarak Saeed', 'Mubarak Saeed Ibrahim', 'Codeswot'],
      url: SITE_URL,
      image: toAbsoluteUrl(portfolio.profile.profilePhoto || '/mubarak.jpg'),
      email: `mailto:${portfolio.profile.email}`,
      description: SITE_DESCRIPTION,
      jobTitle: 'Senior Fullstack Engineer & CTO',
      worksFor: {
        '@type': 'Organization',
        name: 'Stone Tech Square',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Kaduna',
        addressCountry: 'NG',
      },
      sameAs: buildSameAs(portfolio.profile),
      knowsAbout: dedupePreserveOrder([...portfolio.profile.favoriteTools, ...CORE_SKILLS]),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Codeswot · Mubarak Saeed Ibrahim',
      description: SITE_DESCRIPTION,
      author: {
        '@id': `${SITE_URL}/#person`,
      },
    },
    {
      '@type': 'ProfilePage',
      '@id': `${SITE_URL}/#profilepage`,
      url: SITE_URL,
      name: SITE_TITLE,
      mainEntity: {
        '@id': `${SITE_URL}/#person`,
      },
    },
  ],
});

export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');
