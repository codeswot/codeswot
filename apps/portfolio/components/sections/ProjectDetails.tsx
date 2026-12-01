'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { Project } from '@/lib/portfolio';
import { linkLabel, normalizeLink, projectMeta } from '@/lib/work';

const LABEL = 'font-mono text-xs uppercase tracking-[0.08em] text-ink-muted';

const Block = ({ label, text }: { label: string; text?: string }) =>
  text ? (
    <div className="flex flex-col gap-2">
      <span className={LABEL}>{label}</span>
      <p className="whitespace-pre-line text-base leading-[1.7] text-ink-body">{text}</p>
    </div>
  ) : null;

export const ProjectDetails = ({
  project,
  open,
  onClose,
}: {
  project: Project | null;
  open: boolean;
  onClose: () => void;
}) => {
  const titleId = useId();
  const eyebrow = project?.kicker?.trim()
    ? project.kicker
    : (project?.industries.join(' · ') ?? '');
  const summary = project?.pitch?.trim() ? project.pitch : (project?.description ?? '');
  const meta = project ? projectMeta(project) : '';
  const links = project
    ? [
        ...new Set(
          project.links
            .filter((l) => l.trim())
            .map((l) => normalizeLink(l.trim()))
            .filter((href): href is string => href !== undefined),
        ),
      ]
    : [];

  return (
    <Modal
      open={open && project !== null}
      onClose={onClose}
      labelledBy={titleId}
      closeLabel="Close project details"
      title={
        eyebrow ? <span className="font-mono text-xs font-normal text-brand">{eyebrow}</span> : null
      }
    >
      {project && (
        <div className="flex flex-col gap-5 p-[clamp(24px,4vw,44px)] pt-6">
          <h3
            id={titleId}
            className="text-[clamp(30px,4vw,40px)] font-bold leading-tight tracking-[-0.035em] text-ink"
          >
            {project.title}
          </h3>
          {summary && (
            <p className="whitespace-pre-line text-lg leading-[1.6] text-[#dce6f0]">{summary}</p>
          )}
          <Block label="The problem" text={project.problem} />
          <Block label="What I built" text={project.built} />
          {project.technologies.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <span className={LABEL}>Stack</span>
              <ul className="flex flex-wrap gap-1.5">
                {project.technologies.map((tech) => (
                  <li
                    key={tech.id}
                    className="rounded-lg bg-brand/[0.07] px-2.5 py-[5px] font-mono text-[13px] text-[#9ff5df]"
                  >
                    {tech.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {project.industries.length > 0 && (
            <p className="font-mono text-[13px] text-ink-body">
              Industries: <span className="text-[#9ff5df]">{project.industries.join(' · ')}</span>
            </p>
          )}
          {meta && <p className="font-mono text-xs text-ink-muted">{meta}</p>}
          {links.length > 0 && (
            <div className="flex flex-wrap gap-2.5 border-t border-white/[0.08] pt-4">
              {links.map((href) => (
                <Button
                  key={href}
                  asChild
                  variant="brand"
                  className="h-auto min-h-11 break-all px-5 font-mono"
                >
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {linkLabel(href)} <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (opens in new tab)</span>
                  </a>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
