import { describe, expect, test } from 'bun:test';
import type { Project } from './portfolio';
import {
  applyCaseStudyFallback,
  defaultFilterMode,
  filterOptions,
  firstParagraph,
  heroWorkEntries,
  linkLabel,
  matchesFilter,
  normalizeLink,
  paginate,
  projectHref,
  projectMeta,
  splitProjects,
  stackLabel,
} from './work';

let n = 0;
const project = (overrides: Partial<Project> = {}): Project => ({
  id: `p${++n}`,
  title: 'T',
  description: '',
  technologies: [],
  links: [],
  featured: false,
  industries: [],
  ...overrides,
});
const techs = (...names: string[]) => names.map((name) => ({ id: name, name }));

describe('splitProjects', () => {
  test('keeps order and partitions on featured', () => {
    const a = project({ featured: true });
    const b = project();
    const c = project({ featured: true });
    const d = project();
    const { featured, more } = splitProjects([a, b, c, d]);
    expect(featured).toEqual([a, c]);
    expect(more).toEqual([b, d]);
  });
});

describe('filterOptions', () => {
  test('industry', () => {
    const ps = [
      project({ industries: ['Wallets', 'Crypto'] }),
      project({ industries: ['Wallets'] }),
      project({ industries: ['E-commerce'] }),
    ];
    expect(filterOptions(ps, 'industry')).toEqual([
      { label: 'All', count: 3 },
      { label: 'Wallets', count: 2 },
      { label: 'Crypto', count: 1 },
      { label: 'E-commerce', count: 1 },
    ]);
  });
  test('stack', () => {
    const ps = [
      project({ technologies: techs('Go', 'React') }),
      project({ technologies: techs('Go') }),
      project({ technologies: techs('Dart') }),
    ];
    expect(filterOptions(ps, 'stack')).toEqual([
      { label: 'All', count: 3 },
      { label: 'Go', count: 2 },
      { label: 'Dart', count: 1 },
      { label: 'React', count: 1 },
    ]);
  });
});

describe('filterOptions limit', () => {
  test('caps to All plus the top N by count', () => {
    const ps = [
      project({ technologies: techs('Go', 'React', 'Dart') }),
      project({ technologies: techs('Go', 'React') }),
      project({ technologies: techs('Go') }),
    ];
    expect(filterOptions(ps, 'stack', { limit: 2 })).toEqual([
      { label: 'All', count: 3 },
      { label: 'Go', count: 3 },
      { label: 'React', count: 2 },
    ]);
  });
});

describe('matchesFilter', () => {
  const p = project({ industries: ['Wallets'], technologies: techs('Go') });
  test('All always matches', () => {
    expect(matchesFilter(p, 'industry', 'All')).toBe(true);
  });
  test('industry membership', () => {
    expect(matchesFilter(p, 'industry', 'Wallets')).toBe(true);
    expect(matchesFilter(p, 'industry', 'Crypto')).toBe(false);
  });
  test('stack membership', () => {
    expect(matchesFilter(p, 'stack', 'Go')).toBe(true);
    expect(matchesFilter(p, 'stack', 'Dart')).toBe(false);
  });
});

describe('paginate', () => {
  const nine = Array.from({ length: 9 }, (_, i) => i);
  test('first page', () => {
    const r = paginate(nine, 4);
    expect(r.visible.length).toBe(4);
    expect(r.remaining).toBe(5);
    expect(r.canShowMore).toBe(true);
    expect(r.canShowLess).toBe(false);
  });
  test('all shown', () => {
    const r = paginate(nine, 12);
    expect(r.visible.length).toBe(9);
    expect(r.remaining).toBe(0);
    expect(r.canShowMore).toBe(false);
    expect(r.canShowLess).toBe(true);
  });
  test('fewer than a page', () => {
    const r = paginate([1, 2, 3], 4);
    expect(r.canShowMore).toBe(false);
    expect(r.canShowLess).toBe(false);
  });
});

describe('stackLabel', () => {
  test('truncates with +N', () => {
    expect(stackLabel(project({ technologies: techs('A', 'B', 'C', 'D', 'E') }))).toBe(
      'A · B · C +2',
    );
  });
  test('no overflow and empty', () => {
    expect(stackLabel(project({ technologies: techs('A', 'B') }))).toBe('A · B');
    expect(stackLabel(project())).toBe('');
  });
});

describe('projectHref', () => {
  test('adds https when no scheme', () => {
    expect(projectHref(project({ links: ['vappconsulting.com'] }))).toBe(
      'https://vappconsulting.com',
    );
  });
  test('keeps existing scheme', () => {
    expect(projectHref(project({ links: ['http://x.dev'] }))).toBe('http://x.dev');
  });
  test('undefined without links', () => {
    expect(projectHref(project({ links: [] }))).toBeUndefined();
  });
});

describe('heroWorkEntries', () => {
  test('falls back to first 3 when none featured', () => {
    const ps = Array.from({ length: 5 }, () => project());
    const r = heroWorkEntries(ps);
    expect(r.featured).toEqual(ps.slice(0, 3));
    expect(r.moreCount).toBe(2);
  });
  test('moreCount counts only non-featured when some are featured', () => {
    const ps = [...Array.from({ length: 5 }, () => project({ featured: true })), project()];
    expect(heroWorkEntries(ps).moreCount).toBe(1);
    expect(
      heroWorkEntries(Array.from({ length: 2 }, () => project({ featured: true }))).moreCount,
    ).toBe(0);
  });
  test('caps featured at 3', () => {
    const ps = [...Array.from({ length: 4 }, () => project({ featured: true })), project()];
    const r = heroWorkEntries(ps);
    expect(r.featured.length).toBe(3);
    expect(r.moreCount).toBe(1);
  });
});

describe('normalizeLink / linkLabel', () => {
  test('normalizes bare domains', () => {
    expect(normalizeLink('zapbook.space')).toBe('https://zapbook.space');
    expect(normalizeLink('mailto:a@b.c')).toBe('mailto:a@b.c');
  });
  test('rejects non http/https/mailto schemes', () => {
    expect(normalizeLink('javascript:alert(1)')).toBeUndefined();
    expect(normalizeLink('JavaScript:alert(1)')).toBeUndefined();
    expect(normalizeLink('data:text/html,x')).toBeUndefined();
    expect(normalizeLink('http://x.dev')).toBe('http://x.dev');
    expect(projectHref(project({ links: ['javascript:alert(1)'] }))).toBeUndefined();
  });
  test('labels strip scheme and trailing slash', () => {
    expect(linkLabel('https://zendial.geeksaxis.com/')).toBe('zendial.geeksaxis.com');
    expect(linkLabel('https://github.com/a/b')).toBe('github.com/a/b');
  });
});

describe('projectMeta', () => {
  test('joins only the parts that exist', () => {
    expect(projectMeta(project({ role: 'Lead', team: '3' }))).toBe('Role: Lead · Team: 3');
    expect(projectMeta(project({ year: ' 2025 ' }))).toBe('Year: 2025');
  });
  test('empty when nothing is set', () => {
    expect(projectMeta(project({ role: '  ' }))).toBe('');
  });
});

describe('defaultFilterMode', () => {
  test('industry when any project has industries', () => {
    expect(defaultFilterMode([project(), project({ industries: ['Fintech'] })])).toBe('industry');
  });
  test('stack when no project has industries', () => {
    expect(defaultFilterMode([project(), project({ technologies: techs('Go') })])).toBe('stack');
    expect(defaultFilterMode([])).toBe('stack');
  });
});

describe('applyCaseStudyFallback', () => {
  test('features projects that have a built-in diagram when none is featured', () => {
    const result = applyCaseStudyFallback([
      project({ title: 'Bookify', description: 'Offline-first ERP. Devices sync over mDNS.' }),
      project({ title: 'Zendial', description: 'A dialer' }),
      project({ title: 'Whitenoise' }),
    ]);
    expect(result.map((p) => [p.title, p.featured, p.diagram])).toEqual([
      ['Bookify', true, 'bookify'],
      ['Zendial', true, 'zendial'],
      ['Whitenoise', false, undefined],
    ]);
    expect(result[0].pitch).toBe('Offline-first ERP.');
    expect(result[1].pitch).toBe('A dialer');
  });

  test('leaves projects alone once any project is featured in the CMS', () => {
    const input = [project({ title: 'Bookify' }), project({ title: 'Other', featured: true })];
    expect(applyCaseStudyFallback(input)).toBe(input);
  });

  test('keeps a pitch the CMS already has', () => {
    const [bookify] = applyCaseStudyFallback([project({ title: 'Bookify', pitch: 'Mine.' })]);
    expect(bookify.pitch).toBe('Mine.');
  });
});

describe('firstParagraph', () => {
  test('returns the text before the first blank line', () => {
    expect(firstParagraph('One.\nStill one.\n\nTwo.')).toBe('One.\nStill one.');
  });

  test('trims, and treats whitespace-only lines as blank', () => {
    expect(firstParagraph('  One.  \n \nTwo.')).toBe('One.');
  });

  test('passes through missing text', () => {
    expect(firstParagraph(undefined)).toBeUndefined();
  });
});
