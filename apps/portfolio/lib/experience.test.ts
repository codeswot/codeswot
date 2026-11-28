import { describe, expect, test } from 'bun:test';
import { descriptionPoints, formatDuration, formatPeriod } from './experience';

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
