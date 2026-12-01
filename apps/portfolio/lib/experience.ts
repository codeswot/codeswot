import type { ExperienceItem } from './portfolio';

const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const pluralize = (count: number, singular: string, plural: string) =>
  `${count} ${count === 1 ? singular : plural}`;

const monthsBetween = (from: Date, to: Date) => {
  const months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  return to.getUTCDate() < from.getUTCDate() ? months - 1 : months;
};

export const formatDuration = (from: Date, to: Date) => {
  const months = Math.max(0, monthsBetween(from, to));
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const parts = years > 0 ? [pluralize(years, 'yr', 'yrs')] : [];
  if (remainingMonths > 0 || parts.length === 0)
    parts.push(pluralize(remainingMonths, 'mo', 'mos'));
  return parts.join(' ');
};

export const formatPeriod = (
  item: Pick<ExperienceItem, 'start' | 'end' | 'current'>,
  now = new Date(),
) => {
  const start = new Date(item.start);
  const end = item.current || !item.end ? now : new Date(item.end);
  const endLabel = item.current ? 'Present' : item.end ? monthYear.format(end) : '';
  return `${monthYear.format(start)} - ${endLabel} · ${formatDuration(start, end)}`;
};

export const descriptionPoints = (description: string): string[] =>
  description
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[•\-*]\s*/, '')
        .trim(),
    )
    .filter((line) => line.length > 0);

export interface FigureSegment {
  text: string;
  strong: boolean;
}

const FIGURE =
  /(?<![\w.])~?\d(?:[\d.,]*\d)?(?:[–-]\d(?:[\d.,]*\d)?)?[%+Mk]*(?:\s+(?:engineers|users|platforms|coverage)\b)?/g;

export const highlightFigures = (text: string): FigureSegment[] => {
  const segments: FigureSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(FIGURE)) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index), strong: false });
    segments.push({ text: match[0], strong: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), strong: false });
  return segments;
};

const startYear = (item: Pick<ExperienceItem, 'start'>) => new Date(item.start).getUTCFullYear();

export const formatYearRange = (item: Pick<ExperienceItem, 'start' | 'end' | 'current'>) => {
  const from = startYear(item);
  if (item.current || !item.end) return `${from} - now`;
  const to = new Date(item.end).getUTCFullYear();
  return from === to ? `${from}` : `${from} - ${to}`;
};

export const nextTabIndex = (current: number, key: string, length: number): number | undefined => {
  if (length === 0) return undefined;
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return (current + 1) % length;
    case 'ArrowUp':
    case 'ArrowLeft':
      return (current - 1 + length) % length;
    case 'Home':
      return 0;
    case 'End':
      return length - 1;
    default:
      return undefined;
  }
};
