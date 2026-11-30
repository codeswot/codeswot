import { describe, expect, test } from 'bun:test';
import { NAV_SECTIONS, sectionNumber, shortcutTarget } from './navigation';

const press = (key: string, overrides = {}) =>
  shortcutTarget({
    key,
    withModifier: false,
    typingInField: false,
    modalOpen: false,
    ...overrides,
  });

describe('shortcutTarget', () => {
  test('maps digit keys to their sections', () => {
    expect(press('0')).toEqual(NAV_SECTIONS[0]);
    expect(press('2')).toMatchObject({ section: 'projects' });
    expect(press('3')).toMatchObject({ section: 'experience' });
  });

  test('maps R to the resume in either case', () => {
    expect(press('R')).toBe('resume');
    expect(press('r')).toBe('resume');
    expect(press('5')).toBeUndefined();
  });

  test('ignores keys without a shortcut', () => {
    expect(press('9')).toBeUndefined();
    expect(press('a')).toBeUndefined();
  });

  test('leaves browser shortcuts like Cmd+1 alone', () => {
    expect(press('1', { withModifier: true })).toBeUndefined();
  });

  test('does not hijack typing in a form field', () => {
    expect(press('1', { typingInField: true })).toBeUndefined();
  });

  test('does not scroll the page behind an open modal', () => {
    expect(press('1', { modalOpen: true })).toBeUndefined();
  });
});

describe('sectionNumber', () => {
  test('pads the shortcut key to two digits', () => {
    expect(NAV_SECTIONS.map(sectionNumber)).toEqual(['00', '01', '02', '03', '04']);
  });
});
