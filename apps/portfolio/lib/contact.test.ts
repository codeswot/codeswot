import { describe, expect, test } from 'bun:test';
import { hasErrors, validateContact } from './contact';

const valid = { name: 'Ada', email: 'ada@example.com', message: 'Hello there, Codeswot!' };

describe('validateContact', () => {
  test('accepts a complete message', () => {
    expect(validateContact(valid)).toEqual({});
  });

  test('requires every field', () => {
    expect(validateContact({ name: ' ', email: '', message: '' })).toEqual({
      name: 'Name is required',
      email: 'Email is required',
      message: 'Message is required',
    });
  });

  test('rejects a malformed email', () => {
    expect(validateContact({ ...valid, email: 'ada@example' }).email).toBe(
      'Please enter a valid email address',
    );
  });

  test('rejects a message shorter than ten characters after trimming', () => {
    expect(validateContact({ ...valid, message: '   too short  ' }).message).toBe(
      'Message must be at least 10 characters long',
    );
  });
});

describe('hasErrors', () => {
  test('is false for no errors and true otherwise', () => {
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ name: 'Name is required' })).toBe(true);
  });
});
