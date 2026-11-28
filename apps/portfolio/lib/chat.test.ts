import { describe, expect, test } from 'bun:test';
import {
  applyMessageChange,
  isCall,
  isFromOwner,
  mergeMessages,
  newVisitorCredentials,
  formatMessageTime,
  parseVisitorCredentials,
  toChatMessage,
  toMessageAction,
  type ChatMessage,
} from './chat';

const message = (id: string, overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  content: 'hi',
  sender: 'visitor',
  kind: 'text',
  created: '2026-11-12T10:00:00.000Z',
  ...overrides,
});

describe('applyMessageChange', () => {
  const existing = [message('a'), message('b')];

  test('appends a created message', () => {
    expect(applyMessageChange(existing, 'create', message('c')).map((each) => each.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  test('does not duplicate a message created twice', () => {
    expect(applyMessageChange(existing, 'create', message('a'))).toHaveLength(2);
  });

  test('replaces an updated message in place', () => {
    const updated = applyMessageChange(existing, 'update', message('a', { content: 'edited' }));
    expect(updated.map((each) => each.content)).toEqual(['edited', 'hi']);
  });

  test('removes a deleted message', () => {
    expect(applyMessageChange(existing, 'delete', message('a')).map((each) => each.id)).toEqual([
      'b',
    ]);
  });

  test('does not mutate the previous list', () => {
    applyMessageChange(existing, 'create', message('c'));
    expect(existing).toHaveLength(2);
  });
});

describe('mergeMessages', () => {
  test('keeps messages that arrived while the history was loading', () => {
    const loaded = [message('a', { created: '2026-11-12T10:00:00.000Z' })];
    const received = [message('b', { created: '2026-11-12T10:00:05.000Z' })];
    expect(mergeMessages(loaded, received).map((each) => each.id)).toEqual(['a', 'b']);
  });

  test('deduplicates and orders by creation time', () => {
    const late = message('late', { created: '2026-11-12T10:00:09.000Z' });
    const early = message('early', { created: '2026-11-12T10:00:01.000Z' });
    expect(mergeMessages([late, early], [late]).map((each) => each.id)).toEqual(['early', 'late']);
  });
});

describe('toChatMessage', () => {
  test('normalises the stored timestamp', () => {
    const converted = toChatMessage({
      id: 'm1',
      collectionId: 'messages',
      collectionName: 'messages',
      chat: 'c1',
      content: 'hello',
      sender: 'owner',
      kind: 'text',
      created: '2026-11-12 10:00:00.000Z',
    });
    expect(converted).toEqual({
      id: 'm1',
      content: 'hello',
      sender: 'owner',
      kind: 'text',
      created: '2026-11-12T10:00:00.000Z',
    });
  });

  test('preserves replyTo when set', () => {
    const converted = toChatMessage({
      id: 'm2',
      collectionId: 'messages',
      collectionName: 'messages',
      chat: 'c1',
      content: 'reply body',
      sender: 'owner',
      kind: 'text',
      replyTo: 'm1',
      created: '2026-11-12 10:01:00.000Z',
    });
    expect(converted.replyTo).toBe('m1');
  });
});

describe('message predicates', () => {
  test('recognises messages from the owner', () => {
    expect(isFromOwner(message('a', { sender: 'owner' }))).toBe(true);
    expect(isFromOwner(message('a'))).toBe(false);
  });

  test('recognises call entries', () => {
    expect(isCall(message('a', { kind: 'call' }))).toBe(true);
    expect(isCall(message('a'))).toBe(false);
  });
});

describe('visitor credentials', () => {
  test('uses separate random ids for the email and the password', () => {
    let counter = 0;
    const credentials = newVisitorCredentials(() => `id${(counter += 1)}`);
    expect(credentials).toEqual({ email: 'id1@visitors.codeswot.invalid', password: 'id2' });
  });

  test('keeps the password within the 71 character bcrypt limit', () => {
    const { password } = newVisitorCredentials(() => crypto.randomUUID());
    expect(password.length).toBeLessThanOrEqual(71);
    expect(password.length).toBeGreaterThanOrEqual(32);
  });

  test('round-trips through storage', () => {
    const credentials = { email: 'a@visitors.codeswot.invalid', password: 'secret' };
    expect(parseVisitorCredentials(JSON.stringify(credentials))).toEqual(credentials);
  });

  test('rejects missing, malformed or incomplete storage', () => {
    expect(parseVisitorCredentials(null)).toBeNull();
    expect(parseVisitorCredentials('{not json')).toBeNull();
    expect(parseVisitorCredentials('"text"')).toBeNull();
    expect(parseVisitorCredentials('{"email":"a@b.c"}')).toBeNull();
  });
});

describe('toMessageAction', () => {
  test('accepts the realtime actions', () => {
    expect(toMessageAction('create')).toBe('create');
    expect(toMessageAction('delete')).toBe('delete');
  });

  test('ignores anything else', () => {
    expect(toMessageAction('connect')).toBeUndefined();
  });
});

describe('formatMessageTime', () => {
  test('shows hours and minutes in 12-hour time', () => {
    const time = formatMessageTime('2026-11-12T15:04:00.000Z', 'en-US');
    expect(time).toMatch(/^\d{2}:04 (AM|PM)$/);
  });
});
