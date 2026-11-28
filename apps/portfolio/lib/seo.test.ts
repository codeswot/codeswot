import { describe, expect, test } from 'bun:test';
import { buildPortfolio } from './portfolio';
import { buildSameAs, buildStructuredData, serializeJsonLd, SITE_URL, toAbsoluteUrl } from './seo';

describe('toAbsoluteUrl', () => {
  test('joins relative paths to the canonical site URL', () => {
    expect(toAbsoluteUrl('/mubarak.jpg')).toBe(`${SITE_URL}/mubarak.jpg`);
    expect(toAbsoluteUrl('mubarak.jpg')).toBe(`${SITE_URL}/mubarak.jpg`);
  });

  test('preserves full HTTP and HTTPS URLs', () => {
    expect(toAbsoluteUrl('https://api.codeswot.dev/files/photo.jpg')).toBe(
      'https://api.codeswot.dev/files/photo.jpg',
    );
  });

  test('falls back to site root for blank input', () => {
    expect(toAbsoluteUrl('   ')).toBe(SITE_URL);
  });
});

describe('buildSameAs', () => {
  test('includes profile links, about.me, and linktree without duplicates', () => {
    const links = buildSameAs({
      github: 'https://github.com/codeswot',
      linkedIn: 'https://www.linkedin.com/in/codeswot',
      twitter: 'https://x.com/codeswot',
    });

    expect(links).toContain('https://github.com/codeswot');
    expect(links).toContain('https://www.linkedin.com/in/codeswot');
    expect(links).toContain('https://x.com/codeswot');
    expect(links).toContain('https://about.me/codeswot');
    expect(links).toContain('https://linktr.ee/codeswot');
  });

  test('ignores empty values and deduplicates case-insensitively', () => {
    const links = buildSameAs({
      github: ' ',
      linkedIn: 'https://ABOUT.ME/codeswot',
      twitter: '',
    });

    expect(links.filter((url) => url.toLowerCase() === 'https://about.me/codeswot')).toHaveLength(
      1,
    );
  });
});

describe('buildStructuredData', () => {
  test('outputs Person, WebSite, and ProfilePage graph with full name variants', () => {
    const portfolio = buildPortfolio(
      {
        profile: {
          id: 'p1',
          collectionId: 'profile',
          collectionName: 'profile',
          introHeader: 'Hi',
          intro: 'Intro',
          about: 'About',
          email: 'codeswot@proton.me',
          favoriteTools: ['Flutter', 'Rust'],
          footTag: 'Built by codeswot',
          github: 'https://github.com/codeswot',
          twitter: 'https://x.com/codeswot',
          linkedIn: 'https://www.linkedin.com/in/codeswot',
          photo: '',
          resume: '',
        },
        quotes: [],
        mentors: [],
        experience: [],
        projects: [],
      },
      (_, name) => name,
    );

    const graph = buildStructuredData(portfolio)['@graph'];
    const types = graph.map((node) => node['@type']);
    const person = graph[0];

    expect(types).toEqual(['Person', 'WebSite', 'ProfilePage']);
    expect(person.name).toBe('Mubarak Saeed Ibrahim');
    expect(person.alternateName).toEqual([
      'Mubarak Ibrahim',
      'Mubarak Saeed',
      'Mubarak Saeed Ibrahim',
      'Codeswot',
    ]);
    expect(person.email).toBe('mailto:codeswot@proton.me');
    expect(person.sameAs).toContain('https://about.me/codeswot');
    expect(person.sameAs).toContain('https://linktr.ee/codeswot');
  });
});

describe('serializeJsonLd', () => {
  test('escapes closing script tag brackets', () => {
    expect(serializeJsonLd({ text: '</script>' })).toBe('{"text":"\\u003c/script>"}');
  });
});
