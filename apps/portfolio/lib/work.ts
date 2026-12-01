import type { Project } from './portfolio';

export type FilterMode = 'industry' | 'stack';

export const PAGE_SIZE = 4;

export function splitProjects(projects: Project[]): { featured: Project[]; more: Project[] } {
  return {
    featured: projects.filter((p) => p.featured),
    more: projects.filter((p) => !p.featured),
  };
}

const valuesFor = (project: Project, mode: FilterMode): string[] =>
  mode === 'industry' ? project.industries : project.technologies.map((t) => t.name);

export const STACK_FILTER_LIMIT = 8;

export function filterOptions(
  projects: Project[],
  mode: FilterMode,
  { limit }: { limit?: number } = {},
): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const project of projects) {
    for (const label of new Set(valuesFor(project, mode))) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  const options = [...counts].map(([label, count]) => ({ label, count }));
  options.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const capped = limit === undefined ? options : options.slice(0, limit);
  return [{ label: 'All', count: projects.length }, ...capped];
}

export function defaultFilterMode(projects: Project[]): FilterMode {
  return filterOptions(projects, 'industry').length > 1 ? 'industry' : 'stack';
}

export function matchesFilter(project: Project, mode: FilterMode, filter: string): boolean {
  return filter === 'All' || valuesFor(project, mode).includes(filter);
}

export function paginate<T>(
  items: T[],
  shown: number,
): { visible: T[]; remaining: number; canShowMore: boolean; canShowLess: boolean } {
  const visible = items.slice(0, shown);
  const remaining = items.length - visible.length;
  return {
    visible,
    remaining,
    canShowMore: remaining > 0,
    canShowLess: remaining === 0 && shown > PAGE_SIZE,
  };
}

export function stackLabel(project: Project, max = 3): string {
  const names = project.technologies.map((t) => t.name);
  const label = names.slice(0, max).join(' · ');
  return names.length > max ? `${label} +${names.length - max}` : label;
}

const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto']);

export function normalizeLink(link: string): string | undefined {
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(link)?.[1];
  if (!scheme) return `https://${link}`;
  return ALLOWED_SCHEMES.has(scheme.toLowerCase()) ? link : undefined;
}

export function projectHref(project: Project): string | undefined {
  const link = project.links[0];
  return link ? normalizeLink(link) : undefined;
}

export function linkLabel(href: string): string {
  return href.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/\/$/, '');
}

export const firstParagraph = (text?: string): string | undefined =>
  text
    ?.trim()
    .split(/\n\s*\n/)[0]
    .trim();

export function projectMeta(project: Project): string {
  const parts: string[] = [];
  if (project.role?.trim()) parts.push(`Role: ${project.role.trim()}`);
  if (project.year?.trim()) parts.push(`Year: ${project.year.trim()}`);
  if (project.team?.trim()) parts.push(`Team: ${project.team.trim()}`);
  return parts.join(' · ');
}

export function heroWorkEntries(projects: Project[]): { featured: Project[]; moreCount: number } {
  const featured = projects.filter((p) => p.featured);
  const shown = (featured.length > 0 ? featured : projects).slice(0, 3);
  const moreCount =
    featured.length > 0 ? projects.length - featured.length : projects.length - shown.length;
  return { featured: shown, moreCount };
}

/** Projects with a hand-drawn architecture diagram in components/sections/diagrams. */
export const BUILT_IN_DIAGRAMS = ['bookify', 'zendial', 'zapbook', 'codeswot'] as const;

const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, '');
const firstSentence = (text: string) => {
  const trimmed = text.trim();
  const match = /^.*?[.!?](?=\s|$)/.exec(trimmed);
  return match ? match[0] : trimmed;
};

/**
 * Until the owner marks case studies in the CMS, feature the projects that have a built-in
 * diagram (matched by title) so "selected work" is never empty. Once any project is featured
 * in the CMS, the CMS choice wins and the input is returned unchanged.
 */
export const applyCaseStudyFallback = (projects: Project[]): Project[] => {
  if (projects.some((p) => p.featured)) return projects;
  return projects.map((p) => {
    const key = BUILT_IN_DIAGRAMS.find((d) => d === slug(p.title));
    if (!key) return p;
    return {
      ...p,
      featured: true,
      diagram: p.diagram ?? key,
      pitch: p.pitch ?? (firstSentence(p.description) || undefined),
    };
  });
};
