'use client';

import { useState } from 'react';
import { descriptionPoints, formatPeriod } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { HighlightedText, NowBadge, RoleDetails } from './RoleDetails';
import { SectionEyebrow } from './SectionHeading';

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
      className={`reveal relative md:grid md:grid-cols-[170px_minmax(0,1fr)] md:gap-x-10 ${last ? 'pb-0' : 'pb-10'}`}
      style={{ animationDelay: `${index * STAGGER_MS}ms` }}
    >
      {/* Dot is 10px, centred on the period's first line (leading-5 = 20px). On md+ the title
          button is min-h-11 with its 28px line centred (centre at 22px), so the left column is
          offset 12px to put the period line (and dot) on the same centre. The connector runs 4px
          below this dot to 4px above the next row's dot; its 2px border is centred on x=5. */}
      {!last && (
        <span
          aria-hidden="true"
          className="absolute bottom-[-1px] left-[4px] top-[19px] w-0 border-l-2 border-dotted border-[#8597ab]/55 md:bottom-[-13px] md:top-8"
        />
      )}
      <div className="mb-1 flex flex-col font-mono md:mb-0 md:pt-3">
        <span className="relative flex items-center gap-2.5 text-xs leading-5 text-ink-body">
          <Dot current={item.current} />
          {period}
        </span>
        {item.location && (
          <span className="pl-5 text-xs leading-5 text-ink-muted">{item.location}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold leading-7 tracking-[-0.01em] text-ink">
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
          <ul className="flex flex-col space-y-2">
            {points.map((point) => (
              <li key={point} className="flex gap-3 text-[15px] leading-relaxed text-ink-body">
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
          className="min-h-11 self-start rounded-lg font-mono text-xs text-brand hover:underline"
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
      <div className="mx-auto max-w-6xl px-4 py-32 sm:px-8 lg:px-24">
        <div className="reveal mb-12 space-y-3">
          <SectionEyebrow number="03" label="experience" />
          <h2
            id="experience-heading"
            className="max-w-2xl text-3xl font-bold leading-tight tracking-[-0.02em] text-ink"
          >
            From mobile engineer to CTO.
          </h2>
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
