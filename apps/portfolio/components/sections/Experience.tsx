'use client';

import { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import { descriptionPoints, formatPeriod } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { LinkList } from './LinkList';
import { SectionHeading } from './SectionHeading';

const STAGGER_MS = 100;

const TimelineDot = ({ current }: { current: boolean }) => (
  <div className="relative z-10 mt-1.5 flex h-6 w-6 flex-shrink-0 items-center justify-center">
    <div
      className={`h-3 w-3 rounded-full border-2 transition-[background-color,border-color,box-shadow] duration-200 ${
        current
          ? 'bg-brand border-brand shadow-[0_0_12px_rgba(100,255,218,0.75)]'
          : 'bg-navy border-brand/40 group-hover:border-brand group-hover:bg-brand/30 group-hover:shadow-[0_0_10px_rgba(100,255,218,0.5)]'
      }`}
      aria-hidden="true"
    >
      {current && (
        <div className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-brand animate-ping opacity-75" />
      )}
    </div>
  </div>
);

const ExperienceEntry = ({
  item,
  index,
  now,
  onOpen,
}: {
  item: ExperienceItem;
  index: number;
  now: Date;
  onOpen: () => void;
}) => {
  const points = descriptionPoints(item.description);
  const summary = points.join(' · ');

  return (
    <article
      className="group relative flex items-start gap-6 reveal"
      style={{ animationDelay: `${index * STAGGER_MS}ms` }}
    >
      <TimelineDot current={item.current} />
      <div className="relative flex-1 pb-6 rounded-lg transition-transform duration-200 ease-out group-hover:translate-x-1 focus-within:ring-2 focus-within:ring-brand/50">
        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-1 mb-1.5">
          <h3 className="text-xl font-semibold text-white group-hover:text-brand transition-colors duration-200">
            <CardTrigger
              onOpen={onOpen}
              label={`View details for ${item.title} at ${item.company}`}
            >
              {item.title}
            </CardTrigger>
          </h3>
          <time className="text-brand text-sm font-mono flex-shrink-0">
            {formatPeriod(item, now)}
          </time>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
          <h4 className="text-brand font-medium text-sm">{item.company}</h4>
          {item.location && (
            <span className="inline-flex items-center gap-1 text-gray-400 text-xs">
              <MapPin size={12} aria-hidden="true" />
              {item.location}
            </span>
          )}
        </div>
        <p className="text-gray-300 leading-relaxed line-clamp-3 mb-2">{summary}</p>
        <div className="inline-flex items-center gap-1 text-xs font-mono text-gray-400 group-hover:text-brand transition-colors duration-200">
          <span>View details</span>
          <ArrowUpRight
            size={14}
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
      </div>
    </article>
  );
};

const ExperienceDetail = ({ item, now }: { item: ExperienceItem; now: Date }) => {
  const points = descriptionPoints(item.description);

  return (
    <div className="px-6 py-5 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <h4 className="text-brand font-semibold text-base">{item.company}</h4>
          {item.location && (
            <p className="inline-flex items-center gap-1.5 text-gray-400 text-sm">
              <MapPin size={14} aria-hidden="true" />
              {item.location}
            </p>
          )}
        </div>
        <time className="text-brand text-sm font-mono flex-shrink-0">
          {formatPeriod(item, now)}
        </time>
      </div>
      {points.length > 1 ? (
        <ul className="space-y-3">
          {points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 text-gray-200 text-sm leading-relaxed"
            >
              <span
                className="mt-2 h-1.5 w-1.5 rounded-full bg-brand flex-shrink-0"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-line">
          {item.description}
        </p>
      )}
      <LinkList links={item.links} />
    </div>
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
  const [active, setActive] = useState<ExperienceItem | null>(null);

  return (
    <section
      id="experience"
      data-reveal
      className="py-32 px-6"
      aria-labelledby="experience-heading"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-8 lg:px-24">
        <SectionHeading id="experience-heading" number="02">
          Experience
        </SectionHeading>

        <div className="relative">
          <div
            className="absolute left-[11px] top-3 bottom-3 w-px bg-gradient-to-b from-brand/60 via-brand/25 to-transparent origin-top scale-y-0 transition-transform duration-700 ease-out [[data-visible]_&]:scale-y-100"
            aria-hidden="true"
          />
          <div className="space-y-8">
            {experience.map((item, index) => (
              <ExperienceEntry
                now={now}
                key={item.id}
                item={item}
                index={index}
                onOpen={() => setActive(item)}
              />
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={active !== null}
        onClose={() => setActive(null)}
        size="md"
        title={
          <>
            <span className="text-brand">{'>'} </span>
            {active?.title}
          </>
        }
        closeLabel="Close experience details"
      >
        {active && <ExperienceDetail item={active} now={now} />}
      </Modal>
    </section>
  );
};
