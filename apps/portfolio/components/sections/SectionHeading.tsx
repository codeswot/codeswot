// The original codeswot.dev section heading: "> 01. About"
export const SectionHeading = ({
  id,
  number,
  children,
  className = 'mb-14',
}: {
  id: string;
  number: string;
  children: string;
  className?: string;
}) => (
  <h2 id={id} className={`reveal text-3xl font-bold text-ink ${className}`}>
    <span className="text-brand">
      {'>'} {number}.
    </span>{' '}
    {children}
  </h2>
);

export const SectionEyebrow = ({ number, label }: { number: string; label: string }) => (
  <p className="font-mono text-[13px] text-ink-muted">
    <span className="text-brand">{number}.</span> {'//'} {label}
  </p>
);

export const SectionTitle = ({ id, children }: { id?: string; children: React.ReactNode }) => (
  <h2
    id={id}
    className="text-[clamp(34px,5vw,56px)] font-bold leading-[1.05] tracking-[-0.035em] text-ink"
  >
    {children}
  </h2>
);
