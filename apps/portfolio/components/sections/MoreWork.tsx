'use client';

import { useRef, useState, type RefObject } from 'react';
import type { Project } from '@/lib/portfolio';
import {
  PAGE_SIZE,
  STACK_FILTER_LIMIT,
  defaultFilterMode,
  filterOptions,
  matchesFilter,
  paginate,
  stackLabel,
  type FilterMode,
} from '@/lib/work';

const MODES: { key: FilterMode; label: string }[] = [
  { key: 'industry', label: 'Industry' },
  { key: 'stack', label: 'Stack' },
];

export const MoreWork = ({
  projects,
  onOpen,
  spaced = true,
}: {
  projects: Project[];
  onOpen: (project: Project) => void;
  spaced?: boolean;
}) => {
  const [chosenMode, setChosenMode] = useState<FilterMode | null>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const lessRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [chosenFilter, setFilter] = useState('All');
  const [shown, setShown] = useState(PAGE_SIZE);

  if (projects.length === 0) return null;

  // The Industry option is always shown, but disabled until some project has an industry.
  const hasIndustries = filterOptions(projects, 'industry').length > 1;
  const mode: FilterMode = hasIndustries ? (chosenMode ?? defaultFilterMode(projects)) : 'stack';

  const options = filterOptions(
    projects,
    mode,
    mode === 'stack' ? { limit: STACK_FILTER_LIMIT } : {},
  );
  const filter = options.some((o) => o.label === chosenFilter) ? chosenFilter : 'All';
  const filtered = projects.filter((p) => matchesFilter(p, mode, filter));
  const { visible, remaining, canShowMore, canShowLess } = paginate(filtered, shown);
  const countLabel =
    `Showing ${visible.length} of ${filtered.length}` +
    (filter === 'All' ? ' projects' : `${mode === 'industry' ? ' in ' : ' using '}${filter}`);

  const pickMode = (next: FilterMode) => {
    setChosenMode(next);
    setFilter('All');
    setShown(PAGE_SIZE);
  };
  const pickFilter = (next: string) => {
    setFilter(next);
    setShown(PAGE_SIZE);
  };
  // After paging, the clicked button may disappear; keep focus on something that stays.
  const refocus = (other: RefObject<HTMLElement | null>, self: RefObject<HTMLElement | null>) =>
    requestAnimationFrame(() => {
      if (self.current?.isConnected) return;
      (other.current ?? listRef.current)?.focus();
    });
  const showMore = () => {
    setShown((s) => s + PAGE_SIZE);
    refocus(lessRef, moreRef);
  };
  const showLess = () => {
    setShown(PAGE_SIZE);
    refocus(moreRef, lessRef);
  };

  return (
    <div
      id="more-work"
      className={`reveal scroll-mt-24 ${spaced ? 'mt-[clamp(80px,10vw,160px)]' : ''}`}
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-2xl font-semibold tracking-[-0.02em] text-ink">More work</h3>
          <p aria-live="polite" className="font-mono text-xs text-ink-muted">
            {countLabel}
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter by"
          className="inline-flex rounded-lg border border-white/[0.08] bg-navy p-0.5 font-mono text-xs"
        >
          {MODES.map((m) => {
            const on = mode === m.key;
            const disabled = m.key === 'industry' && !hasIndustries;
            return (
              <button
                key={m.key}
                type="button"
                aria-pressed={on}
                disabled={disabled}
                title={disabled ? 'No industries tagged yet' : undefined}
                onClick={() => pickMode(m.key)}
                className={`min-h-8 rounded-md px-3 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                  on ? 'bg-brand/10 text-brand' : 'text-ink-muted enabled:hover:text-ink'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* One left-aligned row of chips: wraps on wide screens, scrolls sideways on phones */}
      <div
        role="group"
        aria-label={
          mode === 'industry' ? 'Filter more work by industry' : 'Filter more work by stack'
        }
        className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {options.map((option) => {
          const on = filter === option.label;
          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={on}
              onClick={() => pickFilter(option.label)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border py-1 pl-3 pr-1.5 font-mono text-xs transition-colors duration-200 [@media(pointer:fine)]:min-h-8 ${
                on
                  ? 'border-brand/50 bg-brand/10 text-brand'
                  : 'border-white/10 text-ink-body hover:border-brand/40 hover:text-ink'
              }`}
            >
              {option.label}
              <span
                className={`min-w-6 rounded-full px-1.5 text-center tabular-nums ${
                  on ? 'bg-brand/20 text-brand' : 'bg-white/[0.06] text-ink-muted'
                }`}
              >
                {option.count}
              </span>
            </button>
          );
        })}
      </div>

      <ul
        ref={listRef}
        tabIndex={-1}
        aria-label="More work"
        className="border-t border-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
      >
        {visible.map((project) => {
          const stack = stackLabel(project);
          return (
            <li key={project.id} className="border-b border-white/[0.08]">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => onOpen(project)}
                className="group grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] items-baseline gap-x-8 gap-y-2 px-2 py-6 text-left transition-colors duration-200 hover:bg-brand/[0.03]"
              >
                <span className="inline-block text-xl font-semibold tracking-[-0.02em] text-ink transition-transform duration-200 group-hover:translate-x-1">
                  {project.title}
                </span>
                <span className="line-clamp-3 text-[15px] leading-[1.6] text-ink-body">
                  {project.description}
                </span>
                <span className="flex flex-col gap-1 font-mono text-[13px] text-ink-muted">
                  {project.industries.length > 0 && (
                    <span className="text-[#9ff5df]">{project.industries.join(' · ')}</span>
                  )}
                  <span>
                    {stack}
                    {stack && ' '}
                    <span
                      aria-hidden="true"
                      className="text-ink-muted transition-colors group-hover:text-brand"
                    >
                      →
                    </span>
                    <span className="sr-only"> (view details)</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {(canShowMore || canShowLess) && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {canShowMore && (
            <button
              type="button"
              ref={moreRef}
              onClick={showMore}
              className="min-h-12 rounded-full border border-brand/45 px-6 font-mono text-sm text-brand transition-colors hover:bg-brand/10"
            >
              Show more ({remaining})
            </button>
          )}
          {canShowLess && (
            <button
              type="button"
              ref={lessRef}
              onClick={showLess}
              className="min-h-12 rounded-full border border-white/[0.14] px-6 font-mono text-sm text-[#c3d0dd] transition-colors hover:border-brand/45"
            >
              Show less
            </button>
          )}
        </div>
      )}
    </div>
  );
};
