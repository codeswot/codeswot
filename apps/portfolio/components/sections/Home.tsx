'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Portfolio, Quote } from '@/lib/portfolio';
import { QUICK_COMMANDS, runCommand, type TerminalLine } from '@/lib/terminal';
import { heroWorkEntries } from '@/lib/work';

const FALLBACK_QUOTE: Quote = {
  id: 'fallback',
  quote: 'Always believe in your ability to achieve greatness',
  author: 'Codeswot',
};
const TYPING_INTERVAL_MS = 50;
const PAUSE_BETWEEN_QUOTES_MS = 1500;

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

const useTypewriter = (text: string, onDone: () => void, instant: boolean) => {
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (instant) return;
    let length = 0;
    let pause: ReturnType<typeof setTimeout> | undefined;
    setTyped('');
    const typing = setInterval(() => {
      length += 1;
      setTyped(text.slice(0, length));
      if (length < text.length) return;
      clearInterval(typing);
      pause = setTimeout(onDone, PAUSE_BETWEEN_QUOTES_MS);
    }, TYPING_INTERVAL_MS);
    return () => {
      clearInterval(typing);
      clearTimeout(pause);
    };
  }, [text, onDone, instant]);

  return instant ? text : typed;
};

const useRotatingQuote = (quotes: Quote[]) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex(Math.floor(Math.random() * quotes.length));
  }, [quotes.length]);
  const next = useCallback(
    () => setIndex((previous) => (previous + 1) % Math.max(quotes.length, 1)),
    [quotes.length],
  );
  return { quote: quotes[index] ?? FALLBACK_QUOTE, next };
};

const toDirectory = (title: string) => `${title.toLowerCase().trim().replace(/\s+/g, '-')}/`;

const Prompt = ({ children }: { children: React.ReactNode }) => (
  <div className="text-ink-muted">
    <span className="text-brand" aria-hidden="true">
      ${' '}
    </span>
    {children}
  </div>
);

const Block = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">{children}</div>
);

export const Home = ({ portfolio }: { portfolio: Portfolio }) => {
  const { profile, quotes, experience, projects } = portfolio;
  const { quote, next } = useRotatingQuote(quotes);
  const reducedMotion = useReducedMotion();
  const typed = useTypewriter(quote.quote, next, reducedMotion);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [value, setValue] = useState('');
  const { featured, moreCount } = heroWorkEntries(projects);
  const current = experience.find((e) => e.current);

  const run = (command: string) => setLines((previous) => runCommand(command, previous, portfolio));

  const subline = [
    'Mubarak Saeed Ibrahim',
    current && `${current.title} @ ${current.company}`,
    profile.tagline,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      id="home"
      data-reveal
      className="relative flex min-h-screen items-start justify-center px-4 pt-28 sm:px-6 md:items-center"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 45%, rgba(100,255,218,0.05), transparent 70%)',
        }}
        aria-hidden="true"
      />
      {/* Same column as the original site's terminal: max-w-4xl with lg:px-24 (~700px card) */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-0 sm:px-2 lg:px-24">
        <div className="w-full overflow-hidden rounded-2xl border border-brand/25 bg-navy">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex gap-2" aria-hidden="true">
              {['#ef4444', '#eab308', '#22c55e'].map((color) => (
                <span
                  key={color}
                  className="h-[11px] w-[11px] rounded-full"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <span className="font-mono text-xs text-ink-muted">~/codeswot</span>
          </div>

          <div className="flex flex-col gap-6 px-[clamp(20px,4vw,44px)] pb-5 pt-[clamp(28px,4vw,44px)] font-mono text-[15px] leading-[1.7]">
            <Block>
              <Prompt>whois codeswot</Prompt>
              <h1 className="font-mono text-[clamp(26px,3.4vw,40px)] font-medium leading-tight tracking-[-0.02em] text-ink">
                Hi{' '}
                <span
                  aria-hidden="true"
                  className="inline-block align-[-0.05em] text-[0.8em] tracking-normal"
                >
                  👋
                </span>{' '}
                I&apos;m Codeswot.
                {profile.headline && (
                  <>
                    <br />
                    <span className="text-brand">{profile.headline}</span>
                  </>
                )}
              </h1>
              <p className="text-ink-body">{subline}</p>
            </Block>

            <Block>
              <Prompt>ls ~/work</Prompt>
              <div className="flex flex-wrap gap-x-6">
                {featured.map((project) => (
                  <a
                    key={project.id}
                    href={project.featured ? `#case-${project.id}` : '#projects'}
                    className="text-brand hover:underline"
                  >
                    {toDirectory(project.title)}
                  </a>
                ))}
                {moreCount > 0 && (
                  <a href="#more-work" className="text-ink-muted hover:underline">
                    +{moreCount} more
                  </a>
                )}
              </div>
            </Block>

            <Block>
              <Prompt>echo $MOTTO</Prompt>
              <p className="text-ink-body">
                &quot;{typed}&quot;
                <span className="term-cursor" aria-hidden="true" />
              </p>
            </Block>

            <Block>
              <div role="log" aria-live="polite" className="flex flex-col gap-1.5">
                {lines.map((line) => (
                  <div
                    key={line.id}
                    className={`whitespace-pre-line ${
                      line.kind === 'input'
                        ? 'text-ink-muted'
                        : line.kind === 'error'
                          ? 'text-red-400'
                          : 'text-ink-body'
                    }`}
                  >
                    {line.text}
                  </div>
                ))}
              </div>
              <form
                className="flex items-center gap-2 rounded-md focus-within:ring-2 focus-within:ring-brand/60"
                onSubmit={(event) => {
                  event.preventDefault();
                  run(value);
                  setValue('');
                }}
              >
                <label htmlFor="terminal-input" className="sr-only">
                  Terminal command
                </label>
                <span className="text-brand" aria-hidden="true">
                  $
                </span>
                <input
                  id="terminal-input"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="type help and press Enter"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent text-ink outline-none focus-visible:outline-none placeholder:text-[rgba(100,255,218,0.6)]"
                />
              </form>
            </Block>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 px-[clamp(20px,4vw,44px)] pb-[22px] pt-[18px]">
            <div
              className="-mx-1 -my-1.5 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1.5"
              style={{
                maskImage: 'linear-gradient(to right, black calc(100% - 32px), transparent)',
                WebkitMaskImage: 'linear-gradient(to right, black calc(100% - 32px), transparent)',
              }}
            >
              {QUICK_COMMANDS.map((command) => (
                <button
                  key={command}
                  type="button"
                  onClick={() => run(command)}
                  className="min-h-11 shrink-0 rounded-full border border-white/15 px-3.5 font-mono text-[13px] text-[#c3d0dd] hover:border-brand/50 [@media(pointer:fine)]:min-h-9"
                >
                  {command}
                </button>
              ))}
            </div>
            <a
              href="#about"
              aria-label="Learn more about me"
              className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-brand px-6 font-mono font-semibold text-[#04201a]"
            >
              {'>'} Know me_
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
