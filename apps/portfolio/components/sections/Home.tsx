'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Portfolio, Quote } from '@/lib/portfolio';
import { runCommand, type TerminalLine } from '@/lib/terminal';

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

export const Home = ({ portfolio }: { portfolio: Portfolio }) => {
  const { profile, quotes } = portfolio;
  const { quote, next } = useRotatingQuote(quotes);
  const reducedMotion = useReducedMotion();
  const typed = useTypewriter(quote.quote, next, reducedMotion);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [value, setValue] = useState('');

  const run = (command: string) => setLines((previous) => runCommand(command, previous, portfolio));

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

          <div className="flex flex-col gap-5 px-[clamp(20px,4vw,44px)] pb-6 pt-[clamp(24px,4vw,40px)] font-mono text-sm leading-relaxed sm:text-base">
            <div>
              <h1 className="whitespace-pre-line font-normal text-ink">
                <span className="text-brand" aria-hidden="true">
                  ${' '}
                </span>
                {profile.introHeader || "Hi 👋 I'm Codeswot."}
              </h1>
              <p className="mt-4 whitespace-pre-line text-ink-body">{profile.intro}</p>
              <p className="mt-4 text-ink">
                <span className="text-brand" aria-hidden="true">
                  ${' '}
                </span>
                &quot;{typed}&quot;
                <span className="term-cursor" aria-hidden="true" />
              </p>
              <p className="mt-3 text-xs text-ink-muted sm:text-sm">--- {quote.author}</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <div role="log" aria-live="polite" className="flex flex-col gap-1.5">
                {lines.slice(-8).map((line) => (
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
                <span className="text-ink-muted" aria-hidden="true">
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
                  className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-muted focus-visible:outline-none"
                />
              </form>
            </div>

            <div className="flex justify-center sm:justify-end">
              <Button
                asChild
                variant="brand"
                className="min-h-11 w-full px-4 py-2 font-mono text-sm sm:w-auto sm:px-6 sm:py-3 sm:text-base"
              >
                <a href="#about" aria-label="Learn more about me">
                  {'>'} Know me_
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
