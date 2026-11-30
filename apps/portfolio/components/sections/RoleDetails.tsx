'use client';

import { useId } from 'react';
import { Modal } from '@/components/ui/modal';
import { descriptionPoints, formatPeriod, highlightFigures } from '@/lib/experience';
import type { ExperienceItem } from '@/lib/portfolio';
import { linkLabel, normalizeLink } from '@/lib/work';

export const NowBadge = () => (
  <span className="rounded-full bg-brand/[0.12] px-[9px] py-[3px] font-mono text-xs font-medium tracking-[0.04em] text-brand">
    now
  </span>
);

export const HighlightedText = ({ text }: { text: string }) => (
  <>
    {highlightFigures(text).map((segment, index) =>
      segment.strong ? (
        <strong key={index} className="font-semibold text-ink">
          {segment.text}
        </strong>
      ) : (
        <span key={index}>{segment.text}</span>
      ),
    )}
  </>
);

export const RoleDetails = ({
  item,
  open,
  onClose,
  now,
}: {
  item: ExperienceItem | null;
  open: boolean;
  onClose: () => void;
  now: Date;
}) => {
  const titleId = useId();
  const points = item ? descriptionPoints(item.description) : [];
  const meta = item ? [formatPeriod(item, now), item.location].filter(Boolean).join(' · ') : '';
  const links = [
    ...new Set(
      (item?.links ?? [])
        .filter((link) => link.trim().length > 0)
        .map((link) => normalizeLink(link.trim()))
        .filter((href): href is string => href !== undefined),
    ),
  ];

  return (
    <Modal
      open={open && item !== null}
      onClose={onClose}
      labelledBy={titleId}
      closeLabel="Close role details"
      title={null}
    >
      {item && (
        <div className="flex flex-col gap-[18px] p-[clamp(24px,4vw,44px)] pt-6">
          <h3
            id={titleId}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[clamp(26px,3.4vw,34px)] font-bold tracking-[-0.03em] text-ink"
          >
            <span>{item.title}</span>
            <span className="font-medium text-brand">@ {item.company}</span>
            {item.current && <NowBadge />}
          </h3>
          <p className="font-mono text-[13px] text-ink-muted">{meta}</p>
          {points.length > 0 && (
            <ul className="flex flex-col gap-3">
              {points.map((point) => (
                <li key={point} className="flex gap-3 text-base leading-[1.7] text-ink-body">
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
            <div className="flex flex-wrap gap-2.5 border-t border-white/[0.08] pt-4">
              {links.map((link) => (
                <a
                  key={link}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 transition-colors duration-200 hover:bg-brand/90 font-mono text-sm font-semibold text-[#04201a]"
                >
                  <span aria-hidden="true">{linkLabel(link)} ↗</span>
                  <span className="sr-only">{linkLabel(link)} (opens in new tab)</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
