'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { descriptionPoints, formatPeriod, formatYearRange, nextTabIndex } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { linkLabel, normalizeLink } from '@/lib/work';
import { HighlightedText, NowBadge } from './ExperienceParts';
import { SectionEyebrow } from './SectionHeading';

const Dot = ({ current, selected }: { current: boolean; selected: boolean }) => (
  <span
    aria-hidden="true"
    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
      current
        ? 'bg-brand shadow-[0_0_0_4px_rgba(100,255,218,0.18)]'
        : 'bg-[#4a5d72] shadow-[0_0_0_1px_#8597ab]'
    } ${selected ? 'ring-2 ring-brand/40 ring-offset-2 ring-offset-navy' : ''}`}
  />
);

const RolePanel = ({
  item,
  now,
  tabId,
  panelId,
}: {
  item: ExperienceItem;
  now: Date;
  tabId: string;
  panelId: string;
}) => {
  const points = descriptionPoints(item.description);
  const meta = [formatPeriod(item, now), item.location].filter(Boolean).join(' · ');
  const links = [
    ...new Set(
      item.links
        .filter((link) => link.trim().length > 0)
        .map((link) => normalizeLink(link.trim()))
        .filter((href): href is string => href !== undefined),
    ),
  ];

  return (
    <div
      key={item.id}
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      tabIndex={0}
      className="panel-in flex min-w-0 flex-col gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
    >
      <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold leading-7 tracking-[-0.01em] text-ink">
        <span>
          {item.title} <span className="font-medium text-brand">@ {item.company}</span>
        </span>
        {item.current && <NowBadge />}
      </h3>
      <p className="font-mono text-xs text-ink-muted">{meta}</p>
      {points.length > 0 && (
        <ul className="flex flex-col space-y-2.5">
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
      {links.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {links.map((link) => (
            <a
              key={link}
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-lg font-mono text-xs text-brand hover:underline"
            >
              <span aria-hidden="true">{linkLabel(link)} ↗</span>
              <span className="sr-only">{linkLabel(link)} (opens in new tab)</span>
            </a>
          ))}
        </div>
      )}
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
  const baseId = useId();
  const currentIndex = experience.findIndex((item) => item.current);
  const [selectedIndex, setSelectedIndex] = useState(Math.max(0, currentIndex));
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    const update = () => setOrientation(query.matches ? 'vertical' : 'horizontal');
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  if (experience.length === 0) return null;

  const active = Math.min(selectedIndex, experience.length - 1);
  const activeItem = experience[active];
  const tabId = (index: number) => `${baseId}-tab-${index}`;
  const panelId = `${baseId}-panel`;

  const onKeyDown = (event: React.KeyboardEvent) => {
    const next = nextTabIndex(active, event.key, experience.length);
    if (next === undefined) return;
    event.preventDefault();
    setSelectedIndex(next);
    tabRefs.current[next]?.focus();
  };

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
        <div
          className="reveal grid gap-y-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-x-12"
          style={{ animationDelay: '60ms' }}
        >
          {/* Vertical (md+): each row is 56px tall with the dot vertically centred (centre at 28px).
              The connector starts 3px below the dot (28 + 5 + 3 = 36) and ends 3px above the next
              dot (56 + 28 - 5 - 3 = 76), i.e. 20px past the row. Its 2px border is centred on
              x=17 (12px padding + 5px dot radius). On phones the row is horizontal with a dotted
              bottom border instead. */}
          <div
            role="tablist"
            aria-label="Experience"
            aria-orientation={orientation}
            onKeyDown={onKeyDown}
            className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-dotted border-[#8597ab]/55 px-4 pb-2 sm:-mx-8 sm:px-8 md:mx-0 md:flex-col md:gap-0 md:overflow-visible md:border-b-0 md:p-0"
          >
            {experience.map((item, index) => {
              const selected = index === active;
              return (
                <div key={item.id} className="relative shrink-0">
                  <button
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    id={tabId(index)}
                    aria-selected={selected}
                    aria-controls={panelId}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSelectedIndex(index)}
                    className={`flex min-h-11 w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 md:h-14 ${
                      selected ? 'bg-brand/[0.06] text-brand' : 'text-ink-body hover:text-ink'
                    }`}
                  >
                    <Dot current={item.current} selected={selected} />
                    <span className="flex flex-col">
                      <span className="text-sm font-medium leading-5">{item.company}</span>
                      <span className="hidden font-mono text-xs leading-4 text-ink-muted md:block">
                        {formatYearRange(item)}
                      </span>
                    </span>
                  </button>
                  {index < experience.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-[-20px] left-4 top-9 hidden w-0 border-l-2 border-dotted border-[#8597ab]/55 md:block"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <RolePanel item={activeItem} now={now} tabId={tabId(active)} panelId={panelId} />
        </div>
      </div>
    </section>
  );
};
