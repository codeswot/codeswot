import { describe, expect, test } from 'bun:test';
import {
  descriptionPoints,
  formatDuration,
  formatPeriod,
  formatYearRange,
  highlightFigures,
  nextTabIndex,
} from './experience';

const date = (iso: string) => new Date(iso);

describe('formatDuration', () => {
  test('shows years and months', () => {
    expect(formatDuration(date('2020-01-15'), date('2022-04-15'))).toBe('2 yrs 3 mos');
  });

  test('uses singular units', () => {
    expect(formatDuration(date('2020-01-01'), date('2021-02-01'))).toBe('1 yr 1 mo');
  });

  test('omits months when the span is whole years', () => {
    expect(formatDuration(date('2020-03-01'), date('2023-03-01'))).toBe('3 yrs');
  });

  test('does not count a month that has not completed', () => {
    expect(formatDuration(date('2020-01-20'), date('2020-03-10'))).toBe('1 mo');
  });

  test('shows 0 mos for a span under a month', () => {
    expect(formatDuration(date('2020-01-01'), date('2020-01-20'))).toBe('0 mos');
  });

  test('never goes negative when the end precedes the start', () => {
    expect(formatDuration(date('2021-01-01'), date('2020-01-01'))).toBe('0 mos');
  });
});

describe('formatPeriod', () => {
  const now = date('2026-11-12');

  test('shows Present for a current role', () => {
    expect(formatPeriod({ start: '2024-11-01', current: true }, now)).toBe(
      'Nov 2024 - Present · 2 yrs',
    );
  });

  test('shows the end month for a finished role', () => {
    expect(formatPeriod({ start: '2019-01-01', end: '2020-07-01', current: false }, now)).toBe(
      'Jan 2019 - Jul 2020 · 1 yr 6 mos',
    );
  });

  test('treats a role with no end as running until now', () => {
    expect(formatPeriod({ start: '2026-05-01', current: false }, now)).toBe('May 2026 -  · 6 mos');
  });

  test('formats in UTC so server and browser agree', () => {
    expect(
      formatPeriod(
        { start: '2020-01-01T00:30:00Z', end: '2020-02-01T00:30:00Z', current: false },
        now,
      ),
    ).toBe('Jan 2020 - Feb 2020 · 1 mo');
  });
});

describe('descriptionPoints', () => {
  test('returns a single paragraph without bullets', () => {
    expect(descriptionPoints('Built scalable Flutter apps.')).toEqual([
      'Built scalable Flutter apps.',
    ]);
  });

  test('strips bullet markers and ignores blank lines', () => {
    expect(
      descriptionPoints(
        '• Lead 10-12 developers\n\n- Architect NestJS backends\r\n  * Deploy with Dokploy\n  ',
      ),
    ).toEqual(['Lead 10-12 developers', 'Architect NestJS backends', 'Deploy with Dokploy']);
  });

  test('returns an empty list for empty input', () => {
    expect(descriptionPoints('   \n  ')).toEqual([]);
  });
});

describe('highlightFigures', () => {
  test('marks a range with its noun', () => {
    expect(highlightFigures('Lead 10-12 engineers shipping products')).toEqual([
      { text: 'Lead ', strong: false },
      { text: '10-12 engineers', strong: true },
      { text: ' shipping products', strong: false },
    ]);
  });

  test('treats an en dash range as one figure', () => {
    const text = 'Lead a team of 10–12 developers delivering';
    const segments = highlightFigures(text);
    expect(segments.filter((s) => s.strong).map((s) => s.text)).toEqual(['10–12']);
    expect(segments.map((s) => s.text).join('')).toBe(text);
  });

  test('marks users with a 1M+ figure', () => {
    expect(highlightFigures('serving 1M+ users across').find((s) => s.strong)?.text).toBe(
      '1M+ users',
    );
  });

  test('marks ~80% without the following word', () => {
    expect(highlightFigures('with ~80% test coverage').find((s) => s.strong)?.text).toBe('~80%');
  });

  test('absorbs coverage directly after the figure', () => {
    expect(highlightFigures('roughly 80% coverage').find((s) => s.strong)?.text).toBe(
      '80% coverage',
    );
  });

  test('returns one plain segment when there are no digits', () => {
    expect(highlightFigures('no figures here')).toEqual([
      { text: 'no figures here', strong: false },
    ]);
  });

  test('returns nothing for empty text', () => {
    expect(highlightFigures('')).toEqual([]);
  });
});

describe('formatYearRange', () => {
  test('current role ends in now', () => {
    expect(formatYearRange({ start: '2025-02-01', current: true })).toBe('2025 - now');
  });

  test('past role shows both years', () => {
    expect(formatYearRange({ start: '2024-01-01', end: '2025-03-01', current: false })).toBe(
      '2024 - 2025',
    );
  });

  test('same year collapses', () => {
    expect(formatYearRange({ start: '2024-01-01', end: '2024-09-01', current: false })).toBe(
      '2024',
    );
  });
});

describe('nextTabIndex', () => {
  test('moves and wraps', () => {
    expect(nextTabIndex(0, 'ArrowDown', 3)).toBe(1);
    expect(nextTabIndex(2, 'ArrowRight', 3)).toBe(0);
    expect(nextTabIndex(0, 'ArrowUp', 3)).toBe(2);
    expect(nextTabIndex(1, 'ArrowLeft', 3)).toBe(0);
  });

  test('home, end and other keys', () => {
    expect(nextTabIndex(1, 'Home', 3)).toBe(0);
    expect(nextTabIndex(1, 'End', 3)).toBe(2);
    expect(nextTabIndex(1, 'a', 3)).toBeUndefined();
    expect(nextTabIndex(0, 'End', 0)).toBeUndefined();
  });
});
