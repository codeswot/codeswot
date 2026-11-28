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
