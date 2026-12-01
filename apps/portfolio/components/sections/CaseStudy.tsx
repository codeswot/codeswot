import type { Project } from '@/lib/portfolio';
import { Button } from '@/components/ui/button';
import { firstParagraph, linkLabel, projectHref, projectMeta, stackLabel } from '@/lib/work';
import { DIAGRAMS } from './diagrams';

const pad = (n: number) => String(n).padStart(2, '0');

const LABEL = 'font-mono text-xs uppercase tracking-[0.08em] text-ink-muted';

const Block = ({ label, text }: { label: string; text?: string }) =>
  text ? (
    <div className="flex flex-col gap-2">
      <span className={LABEL}>{label}</span>
      <p className="text-[15px] leading-relaxed text-ink-body">{text}</p>
    </div>
  ) : null;

const DiagramPanel = ({ diagramKey, lead }: { diagramKey?: string; lead: boolean }) => {
  const diagram = diagramKey ? DIAGRAMS[diagramKey] : undefined;
  if (!diagram) return null;
  const { Component, ariaLabel } = diagram;
  return (
    <div
      className={`bg-navy-panel ${
        lead ? 'border-b border-white/[0.06] p-6 md:p-8' : 'flex flex-col justify-center p-6 md:p-8'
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
          className="inline-flex items-center gap-1.5 break-all font-mono text-xs text-ink-body transition-colors hover:text-brand"
        >
          {linkLabel(href)} <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in new tab)</span>
        </a>
      )}
    </div>
  );
  const title = (
    <h3 id={titleId} className="text-2xl font-bold tracking-[-0.02em] text-ink">
      {project.title}
    </h3>
  );
  const pitchEl = pitch ? (
    <p className="text-base leading-relaxed text-[#dce6f0]">{pitch}</p>
  ) : null;
  const stackEl = stack ? (
    <p className="font-mono text-xs leading-relaxed text-[#9ff5df]">{stack}</p>
  ) : null;
  const metaEl = meta ? <p className="font-mono text-xs text-ink-muted">{meta}</p> : null;
  const button = (
    <Button
      onClick={onOpen}
      aria-haspopup="dialog"
      variant="brand"
      className="min-h-11 self-start px-5 font-mono"
    >
      View details <span aria-hidden="true">→</span>
      <span className="sr-only"> for {project.title}</span>
    </Button>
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
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-x-10 gap-y-8 p-6 md:p-8">
          <div className="flex flex-col gap-4">
            {header}
            {title}
            {pitchEl}
            {metaEl}
            {button}
          </div>
          <div className="flex flex-col gap-5">
            <Block label="The problem" text={firstParagraph(project.problem)} />
            <Block label="What I built" text={firstParagraph(project.built)} />
            {stackEl}
          </div>
        </div>
      </article>
    );
  }

  // Mirrors board D: the second case has the diagram on the left, the third on the right.
  const diagramFirst = index % 2 === 1;
  const text = (
    <div className="flex flex-col gap-4 p-6 md:p-8">
      {header}
      {title}
      {pitchEl}
      <Block label="The problem" text={firstParagraph(project.problem)} />
      <Block label="What I built" text={firstParagraph(project.built)} />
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
        hasDiagram ? 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))]' : ''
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
