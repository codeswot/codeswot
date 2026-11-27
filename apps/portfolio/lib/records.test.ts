import { describe, expect, test } from 'bun:test';
import { fromStoredDate, optional, optionalDate, optionalFile } from './records';

const record = { id: 'r1', collectionId: 'c1', collectionName: 'projects' };

describe('records', () => {
  test('optional turns empty strings and nulls into undefined', () => {
    expect(optional('')).toBeUndefined();
    expect(optional(null)).toBeUndefined();
    expect(optional('value')).toBe('value');
  });

  test('fromStoredDate turns the stored format into ISO 8601', () => {
    expect(fromStoredDate('2026-11-12 10:00:00.000Z')).toBe('2026-11-12T10:00:00.000Z');
  });

  test('optionalDate leaves empty dates undefined', () => {
    expect(optionalDate('')).toBeUndefined();
    expect(optionalDate('2026-01-01 00:00:00.000Z')).toBe('2026-01-01T00:00:00.000Z');
  });

  test('optionalFile only builds a url when a file is set', () => {
    const fileUrl = (target: typeof record, filename: string) => `/files/${target.id}/${filename}`;
    expect(optionalFile(record, '', fileUrl)).toBeUndefined();
    expect(optionalFile(record, 'cover.png', fileUrl)).toBe('/files/r1/cover.png');
  });
});
