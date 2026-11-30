import type { Project } from '@/lib/portfolio';
import { linkLabel, projectHref, projectMeta, stackLabel } from '@/lib/work';
import { DIAGRAMS } from './diagrams';

const pad = (n: number) => String(n).padStart(2, '0');

const LABEL = 'font-mono text-xs uppercase tracking-[0.08em] text-ink-muted';

const Block = ({ label, text }: { label: string; text?: string }) =>
  text ? (
    <div className="flex flex-col gap-2">
      <span className={LABEL}>{label}</span>
      <p className="text-[17px] leading-[1.7] text-ink-body">{text}</p>
    </div>
  ) : null;

const DiagramPanel = ({ diagramKey, lead }: { diagramKey?: string; lead: boolean }) => {
  const diagram = diagramKey ? DIAGRAMS[diagramKey] : undefined;
  if (!diagram) return null;
  const { Component, ariaLabel } = diagram;
  return (
    <div
      className={`bg-navy-panel ${
        lead
          ? 'border-b border-white/[0.06] p-[clamp(24px,4vw,48px)]'
          : 'flex flex-col justify-center p-[clamp(24px,4vw,44px)]'
      }`}
    >
      <p className="mb-5 font-mono text-xs uppercase tracking-[0.06em] text-ink-muted">
        how it works
      </p>
      <div role="img" aria-label={ariaLabel}>
        <Component />
      </div>
    </div>
  );
};

export const CaseStudy = ({
  project,
  index,
  total,
  lead = false,
  onOpen,
}: {
  project: Project;
  index: number;
  total: number;
  lead?: boolean;
  onOpen: () => void;
}) => {
  const href = projectHref(project);
  const meta = projectMeta(project);
  const stack = stackLabel(project, 99);
  const pitch = project.pitch?.trim() ? project.pitch : project.description;
  const kicker = `${pad(index + 1)} / ${pad(total)}${project.kicker?.trim() ? ` · ${project.kicker.trim()}` : ''}`;
  const hasDiagram = Boolean(project.diagram && DIAGRAMS[project.diagram]);
  const titleId = `case-${project.id}-title`;

  const header = (
    <div className="flex items-center justify-between gap-3">
      <span className="font-mono text-xs text-brand">{kicker}</span>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 break-all font-mono text-[13px] text-ink-body transition-colors hover:text-brand"
        >
          {linkLabel(href)} <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in new tab)</span>
        </a>
      )}
    </div>
  );
  const title = (
    <h3 id={titleId} className="text-[clamp(30px,4vw,40px)] font-bold tracking-[-0.035em] text-ink">
      {project.title}
    </h3>
  );
  const pitchEl = pitch ? (
    <p className="text-[19px] leading-[1.55] text-[#dce6f0]">{pitch}</p>
  ) : null;
  const stackEl = stack ? (
    <p className="font-mono text-[13px] leading-[1.7] text-[#9ff5df]">{stack}</p>
  ) : null;
  const metaEl = meta ? <p className="font-mono text-xs text-ink-muted">{meta}</p> : null;
  const button = (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-brand/45 px-5 font-mono text-sm text-brand transition-colors hover:bg-brand/10"
    >
      View details <span aria-hidden="true">→</span>
      <span className="sr-only"> for {project.title}</span>
    </button>
  );

  const shell =
    'group reveal overflow-hidden rounded-2xl border border-white/[0.08] bg-navy transition-colors duration-200 hover:border-brand/30';

  if (lead) {
    return (
      <article
        id={`case-${project.id}`}
        aria-labelledby={titleId}
        className={`${shell} scroll-mt-24`}
      >
        <DiagramPanel diagramKey={project.diagram} lead />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-x-14 gap-y-10 p-[clamp(24px,4vw,48px)]">
          <div className="flex flex-col gap-[18px]">
            {header}
            {title}
            {pitchEl}
            {metaEl}
            {button}
          </div>
          <div className="flex flex-col gap-[22px]">
            <Block label="The problem" text={project.problem} />
            <Block label="What I built" text={project.built} />
            {stackEl}
          </div>
        </div>
      </article>
    );
  }

  // Mirrors board D: the second case has the diagram on the left, the third on the right.
  const diagramFirst = index % 2 === 1;
  const text = (
    <div className="flex flex-col gap-[18px] p-[clamp(24px,4vw,48px)]">
      {header}
      {title}
      {pitchEl}
      <Block label="The problem" text={project.problem} />
      <Block label="What I built" text={project.built} />
      {stackEl}
      {metaEl}
      {button}
    </div>
  );
  const diagram = <DiagramPanel diagramKey={project.diagram} lead={false} />;

  return (
    <article
      id={`case-${project.id}`}
      aria-labelledby={titleId}
      className={`${shell} scroll-mt-24 ${
        hasDiagram ? 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))]' : ''
      }`}
    >
      {diagramFirst ? (
        <>
          {diagram}
          {text}
        </>
      ) : (
        <>
          {text}
          {diagram}
        </>
      )}
    </article>
  );
};
