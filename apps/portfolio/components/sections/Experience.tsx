'use client';

import { useState } from 'react';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import { formatPeriod } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { LinkList } from './LinkList';
import { SectionHeading } from './SectionHeading';

const STAGGER_MS = 200;

const TimelineDot = ({ current }: { current: boolean }) => (
  <div className="relative z-10 flex-shrink-0">
    <div
      className={`w-3 h-3 rounded-full border-2 hover:scale-110 transition-transform duration-300 ${
        current ? 'bg-brand border-brand' : 'bg-navy border-brand/30'
      }`}
      aria-hidden="true"
    >
      {current && (
        <div className="absolute inset-0 rounded-full bg-brand animate-ping opacity-75" />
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
}) => (
  <article
    className="relative flex items-start space-x-8 cursor-pointer hover:scale-[1.01] focus-within:ring-2 focus-within:ring-brand/50 rounded reveal"
    style={{ transitionDelay: `${index * STAGGER_MS}ms` }}
  >
    <TimelineDot current={item.current} />
    <div className="flex-1 pb-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-2">
        <h3 className="text-xl font-semibold text-white hover:text-brand transition-colors duration-300">
          <CardTrigger onOpen={onOpen} label={`View details for ${item.title} at ${item.company}`}>
            {item.title}
          </CardTrigger>
        </h3>
        <time className="text-brand text-sm">{formatPeriod(item, now)}</time>
      </div>
      <h4 className="text-brand font-medium mb-3 hover:scale-[1.02] transition-transform duration-300">
        {item.company}
      </h4>
      <p className="text-gray-300 leading-relaxed">{item.description}</p>
    </div>
  </article>
);

const ExperienceDetail = ({ item, now }: { item: ExperienceItem; now: Date }) => (
  <div className="px-5 py-5 space-y-4">
    <div className="space-y-1">
      <h4 className="text-brand font-medium">{item.company}</h4>
      <time className="text-gray-400 text-sm block">{formatPeriod(item, now)}</time>
      {item.location && <p className="text-gray-400 text-sm">{item.location}</p>}
    </div>
    <p className="text-gray-300 leading-relaxed whitespace-pre-line">{item.description}</p>
    <LinkList links={item.links} />
  </div>
);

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
      <div className="max-w-4xl mx-auto px-8 lg:px-24">
        <SectionHeading id="experience-heading" number="02">
          Experience
        </SectionHeading>

        <div className="relative">
          <div
            className="absolute left-6 top-0 bottom-0 w-px bg-brand/30 origin-top scale-y-0 transition-transform duration-1000 [[data-visible]_&]:scale-y-100"
            aria-hidden="true"
          />
          <div className="space-y-12">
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
