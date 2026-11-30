import type { CSSProperties, ReactNode } from 'react';

const FLOW_DOT =
  'absolute h-1.5 w-1.5 rounded-full bg-brand opacity-0 shadow-[0_0_8px_#64ffda] transition-opacity duration-200 group-hover:opacity-100 motion-reduce:hidden';

export const Zone = ({
  label,
  children,
  className = '',
  style,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    className={`relative rounded-2xl border border-dashed border-brand/[0.28] bg-navy-deep/[0.35] px-4 pb-4 pt-[34px] ${className}`}
    style={style}
  >
    <span className="absolute left-3.5 top-2.5 font-mono text-xs uppercase tracking-[0.06em] text-brand">
      {label}
    </span>
    {children}
  </div>
);

const TONE = {
  default: 'border-white/[0.12] bg-navy-node',
  hi: 'border-brand/55 bg-brand/[0.07]',
  mute: 'border-dashed border-white/[0.12] bg-transparent',
} as const;

export const Node = ({
  title,
  sub,
  tone = 'default',
  className = '',
  style,
}: {
  title: string;
  sub?: string;
  tone?: keyof typeof TONE;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    className={`flex min-w-0 flex-col gap-[3px] rounded-lg border px-3 py-2.5 ${TONE[tone]} ${className}`}
    style={style}
  >
    <span className="font-mono text-[13px] text-ink">{title}</span>
    {sub && <span className="font-sans text-xs leading-[1.45] text-ink-body">{sub}</span>}
  </div>
);

export const EdgeLabel = ({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) => <span className={`font-mono text-xs text-ink-body ${className}`}>{children}</span>;

export const HArrow = ({
  label,
  sub,
  both = false,
  flow = false,
  className = '',
  style,
}: {
  label?: string;
  sub?: string;
  both?: boolean;
  flow?: boolean;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    className={`relative flex flex-none flex-col items-center justify-center gap-1.5 px-1.5 ${className}`}
    style={style}
  >
    {label && <EdgeLabel className={flow ? 'text-brand' : ''}>{label}</EdgeLabel>}
    <span className="relative w-full min-w-10 border-t-2 border-dotted border-brand/55">
      {both && (
        <span className="absolute -left-0.5 -top-1.5 border-y-[5px] border-r-[7px] border-y-transparent border-r-brand" />
      )}
      <span className="absolute -right-0.5 -top-1.5 border-y-[5px] border-l-[7px] border-y-transparent border-l-brand" />
      {flow && (
        <span className="absolute -top-1 left-0 right-1.5 h-1.5">
          <span className={`flow-dot-x top-0 ${FLOW_DOT}`} />
        </span>
      )}
    </span>
    {sub && <EdgeLabel className="text-center">{sub}</EdgeLabel>}
  </div>
);

export const VArrow = ({ label, flow = false }: { label: string; flow?: boolean }) => (
  <div className="relative flex min-h-[46px] items-center pl-11">
    <span className="absolute bottom-2 left-6 top-0.5 border-l-2 border-dotted border-brand/55" />
    <span className="absolute bottom-0.5 left-5 border-x-[5px] border-t-[7px] border-x-transparent border-t-brand" />
    {flow && (
      <span className="absolute bottom-4 left-[22px] top-0 w-1.5">
        <span className={`flow-dot-y left-0 ${FLOW_DOT}`} />
      </span>
    )}
    <EdgeLabel>{label}</EdgeLabel>
  </div>
);

export const Chip = ({ children }: { children: ReactNode }) => (
  <span className="rounded-lg bg-brand/[0.08] px-2.5 py-1 font-sans text-xs leading-[1.45] text-[#9ff5df]">
    {children}
  </span>
);
