const FUN_URL = 'https://fun.codeswot.dev';
const WAVE_BARS = 9;

export const FunCard = () => (
  <a
    href={FUN_URL}
    target="_blank"
    rel="noopener noreferrer"
    className="fun-card group reveal relative mt-16 flex items-center gap-5 rounded-2xl border border-white/[0.08] bg-navy px-5 py-4 transition-colors duration-200 hover:border-brand/30 md:px-6"
  >
    <span
      className="fun-wave flex h-12 w-20 flex-none items-center justify-center gap-[3px] rounded-lg bg-brand/[0.06]"
      aria-hidden="true"
    >
      {Array.from({ length: WAVE_BARS }, (_, index) => (
        <i key={index} />
      ))}
    </span>
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="font-mono text-xs uppercase tracking-[0.08em] text-brand">
        party tricks · fun.codeswot.dev
      </span>
      <span className="text-[15px] leading-snug text-ink-body">
        <span className="font-semibold text-ink">Fun, interactive projects.</span> Send a message
        between two phones as sound or light.
      </span>
    </span>
    <span
      className="hidden font-mono text-sm text-ink transition-transform duration-200 group-hover:translate-x-1 sm:block"
      aria-hidden="true"
    >
      →
    </span>
    <span className="sr-only"> (opens in new tab)</span>
  </a>
);
