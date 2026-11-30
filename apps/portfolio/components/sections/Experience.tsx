'use client';

import { useState } from 'react';
import { descriptionPoints, formatPeriod } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { HighlightedText, NowBadge, RoleDetails } from './RoleDetails';
import { SectionEyebrow, SectionTitle } from './SectionHeading';

const STAGGER_MS = 60;
const MAX_POINTS = 3;

const Dot = ({ current }: { current: boolean }) => (
  <span
    aria-hidden="true"
    className={
      current
        ? 'h-2.5 w-2.5 rounded-full bg-brand shadow-[0_0_0_4px_rgba(100,255,218,0.18)]'
        : 'h-2.5 w-2.5 rounded-full bg-[#4a5d72] shadow-[0_0_0_1px_#8597ab]'
    }
  />
);

const Row = ({
  item,
  index,
  last,
  now,
  onOpen,
}: {
  item: ExperienceItem;
  index: number;
  last: boolean;
  now: Date;
  onOpen: () => void;
}) => {
  const points = descriptionPoints(item.description).slice(0, MAX_POINTS);
  const period = formatPeriod(item, now).split(' · ')[0];

  return (
    <li
      className="reveal relative flex flex-wrap gap-x-10 gap-y-2 pb-14"
      style={{ animationDelay: `${index * STAGGER_MS}ms` }}
    >
      {!last && (
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 left-1 top-[22px] w-0 border-l-2 border-dotted border-[#8597ab]/55"
        />
      )}
      <div className="flex basis-[220px] flex-col gap-1 font-mono">
        <span className="inline-flex items-center gap-2.5 text-[13px] text-ink-body">
          <Dot current={item.current} />
          {period}
        </span>
        {item.location && <span className="pl-5 text-xs text-ink-muted">{item.location}</span>}
      </div>
      <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-3.5">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[22px] font-semibold tracking-[-0.015em] text-ink">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpen}
            className="min-h-11 rounded-lg text-left transition-colors duration-200 hover:text-brand"
          >
            {item.title} <span className="font-medium text-brand">@ {item.company}</span>{' '}
            <span className="font-normal text-ink-muted" aria-hidden="true">
              →
            </span>
          </button>
          {item.current && <NowBadge />}
        </h3>
        {points.length > 0 && (
          <ul className="flex flex-col gap-2.5">
            {points.map((point) => (
              <li key={point} className="flex gap-3 text-[17px] leading-[1.7] text-ink-body">
                <span className="font-mono text-brand" aria-hidden="true">
                  ▹
                </span>
                <span>
                  <HighlightedText text={point} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          className="min-h-11 self-start rounded-lg font-mono text-[13px] text-brand hover:underline"
        >
          details →
          <span className="sr-only">
            {' '}
            for {item.title} at {item.company}
          </span>
        </button>
      </div>
    </li>
  );
};

export const Experience = ({
  experience,
  renderedAt,
}: {
  experience: ExperienceItem[];
  renderedAt: string;
}) => {
  const now = new Date(renderedAt);
  const [selected, setSelected] = useState<ExperienceItem | null>(null);

  if (experience.length === 0) return null;

  return (
    <section
      id="experience"
      data-reveal
      aria-labelledby="experience-heading"
      className="border-y border-white/[0.06] bg-navy"
    >
      <div className="mx-auto max-w-[1240px] px-[clamp(16px,3vw,40px)] py-[clamp(80px,9vw,128px)]">
        <div className="reveal mb-14 flex flex-col gap-4">
          <SectionEyebrow number="03" label="experience" />
          <SectionTitle id="experience-heading">From mobile engineer to CTO.</SectionTitle>
        </div>
        <ol>
          {experience.map((item, index) => (
            <Row
              key={item.id}
              item={item}
              index={index + 1}
              last={index === experience.length - 1}
              now={now}
              onOpen={() => setSelected(item)}
            />
          ))}
        </ol>
      </div>
      <RoleDetails
        item={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
        now={now}
      />
    </section>
  );
};
