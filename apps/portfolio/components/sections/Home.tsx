'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Profile, Quote } from '@/lib/portfolio';

const FALLBACK_QUOTE: Quote = {
  id: 'fallback',
  quote: 'Always believe in your ability to achieve greatness',
  author: 'Codeswot',
};
const TYPING_INTERVAL_MS = 50;
const PAUSE_BETWEEN_QUOTES_MS = 1500;
const CURSOR_BLINK_MS = 500;

const useTypewriter = (text: string, onDone: () => void) => {
  const [typed, setTyped] = useState('');

  useEffect(() => {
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
  }, [text, onDone]);

  return typed;
};

const useBlink = () => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const blink = setInterval(() => setVisible((previous) => !previous), CURSOR_BLINK_MS);
    return () => clearInterval(blink);
  }, []);
  return visible;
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

const TerminalDots = () => (
  <div className="flex items-center px-3 sm:px-4 py-2 sm:py-3 border-b border-brand">
    <div className="flex space-x-2" aria-hidden="true">
      {['bg-red-500', 'bg-yellow-500', 'bg-green-500'].map((color) => (
        <div key={color} className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${color} rounded-full`} />
      ))}
    </div>
  </div>
);

export const Home = ({ profile, quotes }: { profile: Profile; quotes: Quote[] }) => {
  const { quote, next } = useRotatingQuote(quotes);
  const typed = useTypewriter(quote.quote, next);
  const cursorVisible = useBlink();

  return (
    <section
      id="home"
      className="relative overflow-hidden min-h-screen flex items-start md:items-center justify-center px-4 sm:px-6 pt-32"
    >
      <div
        className="hero-glow pointer-events-none absolute -inset-x-24 -top-24 bottom-0"
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-4xl mx-auto w-full px-4 sm:px-8 lg:px-24">
        <div className="border border-brand rounded-lg overflow-hidden bg-navy">
          <TerminalDots />
          <div className="p-4 sm:p-6 lg:p-8 font-mono h-[500px] sm:h-[520px] lg:h-[450px] flex flex-col justify-between">
            <div className="text-brand text-sm sm:text-base lg:text-lg leading-relaxed whitespace-pre-line">
              <h1 className="font-normal">$ {profile.introHeader}</h1>
              <p className="mt-5">{profile.intro}</p>
              <div className="mt-4">
                $ &quot;{typed}&quot;
                {cursorVisible && (
                  <span className="bg-brand text-navy" aria-hidden="true">
                    |
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-4 sm:space-y-6">
              <div className="text-brand/70 text-xs sm:text-sm">--- {quote.author}</div>
              <div className="flex justify-center sm:justify-end">
                <Button
                  asChild
                  variant="brand"
                  className="px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-mono w-full sm:w-auto"
                >
                  <a href="#about" aria-label="Learn more about me">
                    {'>'} Know me_
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
