import { describe, expect, test } from 'bun:test';
import type { Portfolio } from './portfolio';
import { MAX_LINES, QUICK_COMMANDS, runCommand, type TerminalLine } from './terminal';

const portfolio = (overrides: Partial<Portfolio['profile']> = {}, rest: Partial<Portfolio> = {}) =>
  ({
    profile: {
      email: 'me@codeswot.com',
      github: 'https://github.com/codeswot',
      favoriteTools: ['Go', 'Flutter', 'React'],
      headline: 'Senior Software Architect.',
      ...overrides,
    },
    quotes: [{ id: 'q', author: 'A', quote: 'Stay curious' }],
    mentors: [],
    experience: [
      { company: 'Old Co', title: 't', current: false },
      { company: 'New Co', title: 't', current: true },
    ],
    projects: Array.from({ length: 10 }, (_, i) => ({ title: `Proj ${i}` })),
    ...rest,
  }) as unknown as Portfolio;

const last = (lines: TerminalLine[]) => lines[lines.length - 1];

describe('runCommand', () => {
  test('trims and lowercases', () => {
    const r = runCommand('  HELP ', [], portfolio());
    expect(r[0]).toEqual({ id: 1, kind: 'input', text: '$ help' });
    expect(last(r)).toEqual({
      id: 2,
      kind: 'output',
      text: 'commands: whois · stack · projects · experience · contact · motto · clear',
    });
  });
  test('empty returns same reference', () => {
    const lines: TerminalLine[] = [];
    expect(runCommand('   ', lines, portfolio())).toBe(lines);
  });
  test('clear', () => {
    const lines = runCommand('help', [], portfolio());
    expect(runCommand('clear', lines, portfolio())).toEqual([]);
  });
  test('unknown is an error', () => {
    const r = runCommand('foo', [], portfolio());
    expect(last(r)).toEqual({ id: 2, kind: 'error', text: 'command not found: foo. try help' });
  });
  test('keeps last 8 lines', () => {
    let lines: TerminalLine[] = [];
    for (let i = 0; i < 10; i++) lines = runCommand('help', lines, portfolio());
    expect(lines.length).toBe(MAX_LINES);
  });
  test('ids are unique and increasing across the cap', () => {
    let lines: TerminalLine[] = [];
    const seen: number[] = [];
    for (let i = 0; i < 10; i++) {
      lines = runCommand('help', lines, portfolio());
      seen.push(...lines.map((l) => l.id));
    }
    const ids = lines.map((l) => l.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[ids.length - 1]).toBe(20);
    expect(ids[0]).toBe(13);
  });
  test('whois strips trailing period', () => {
    expect(last(runCommand('whois', [], portfolio())).text).toBe(
      'Mubarak Saeed Ibrahim. Senior Software Architect',
    );
  });
  test('whoami remains a silent alias', () => {
    expect(last(runCommand('whoami', [], portfolio())).text).toBe(
      last(runCommand('whois', [], portfolio())).text,
    );
  });
  test('whois fallback', () => {
    expect(last(runCommand('whois', [], portfolio({ headline: undefined }))).text).toBe(
      'Mubarak Saeed Ibrahim. Software engineer',
    );
  });
  test('stack', () => {
    expect(last(runCommand('stack', [], portfolio())).text).toBe('Go · Flutter · React');
  });
  test('projects caps at 8 with +N', () => {
    expect(last(runCommand('projects', [], portfolio())).text).toBe(
      'proj 0  proj 1  proj 2  proj 3  proj 4  proj 5  proj 6  proj 7  +2\nscroll to 02. projects',
    );
  });
  test('projects without overflow', () => {
    const p = portfolio({}, { projects: [{ title: 'A' }, { title: 'B' }] as never });
    expect(last(runCommand('projects', [], p)).text).toBe('a  b\nscroll to 02. projects');
  });
  test('experience current first', () => {
    expect(last(runCommand('experience', [], portfolio())).text).toBe('new co < old co');
  });
  test('contact', () => {
    expect(last(runCommand('contact', [], portfolio())).text).toBe(
      'me@codeswot.com · github.com/codeswot',
    );
  });
  test('motto', () => {
    expect(last(runCommand('motto', [], portfolio())).text).toBe('"Stay curious"');
    expect(last(runCommand('motto', [], portfolio({}, { quotes: [] }))).text).toBe(
      '"Always believe in your ability to achieve greatness"',
    );
  });
  test('sudo', () => {
    expect(last(runCommand('sudo', [], portfolio())).text).toBe(
      'nice try. hire me instead: me@codeswot.com',
    );
  });
  test('quick commands', () => {
    expect(QUICK_COMMANDS).toEqual(['help', 'whois', 'stack', 'projects', 'contact', 'sudo']);
  });
  test('no dashes in any output', () => {
    for (const c of [...QUICK_COMMANDS, 'experience', 'motto', 'zzz']) {
      for (const l of runCommand(c, [], portfolio())) expect(l.text).not.toMatch(/[—–]/);
    }
  });
});
