import type { Portfolio } from './portfolio';

export interface TerminalLine {
  id: number;
  kind: 'input' | 'output' | 'error';
  text: string;
}

export const QUICK_COMMANDS = ['help', 'whois', 'stack', 'projects', 'contact', 'sudo'] as const;
export const MAX_LINES = 8;

const FALLBACK_MOTTO = 'Always believe in your ability to achieve greatness';
const PROJECT_LIMIT = 8;

type Reply = Omit<TerminalLine, 'id'>;

function respond(cmd: string, { profile, quotes, experience, projects }: Portfolio): Reply {
  const out = (text: string): Reply => ({ kind: 'output', text });
  switch (cmd) {
    case 'help':
      return out('commands: whois · stack · projects · experience · contact · motto · clear');
    case 'whois':
    case 'whoami':
      return out(
        `Mubarak Saeed Ibrahim. ${(profile.headline ?? 'Software engineer').replace(/\.$/, '')}`,
      );
    case 'stack':
      return out(profile.favoriteTools.join(' · '));
    case 'projects': {
      const names = projects.slice(0, PROJECT_LIMIT).map((p) => p.title.toLowerCase());
      const extra = projects.length - names.length;
      const list = names.join('  ') + (extra > 0 ? `  +${extra}` : '');
      return out(`${list}\nscroll to 02. projects`);
    }
    case 'experience': {
      const ordered = [
        ...experience.filter((e) => e.current),
        ...experience.filter((e) => !e.current),
      ];
      return out(ordered.map((e) => e.company.toLowerCase()).join(' < '));
    }
    case 'contact':
      return out(`${profile.email} · ${profile.github.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')}`);
    case 'motto':
      return out(`"${quotes[0]?.quote ?? FALLBACK_MOTTO}"`);
    case 'sudo':
      return out(`nice try. hire me instead: ${profile.email}`);
    default:
      return { kind: 'error', text: `command not found: ${cmd}. try help` };
  }
}

export function runCommand(
  raw: string,
  lines: TerminalLine[],
  portfolio: Portfolio,
): TerminalLine[] {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return lines;
  if (cmd === 'clear') return [];
  const first = (lines[lines.length - 1]?.id ?? 0) + 1;
  const input: TerminalLine = { id: first, kind: 'input', text: `$ ${cmd}` };
  const reply: TerminalLine = { id: first + 1, ...respond(cmd, portfolio) };
  return [...lines, input, reply].slice(-MAX_LINES);
}
