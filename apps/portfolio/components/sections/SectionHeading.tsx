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
