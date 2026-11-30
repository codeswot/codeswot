export const NAV_SECTIONS = [
  { key: '0', label: 'Home', section: 'home' },
  { key: '1', label: 'About', section: 'about' },
  { key: '2', label: 'Projects', section: 'projects' },
  { key: '3', label: 'Experience', section: 'experience' },
  { key: '4', label: 'Contact', section: 'contact' },
] as const;

export const RESUME_KEY = 'r';

export type NavSection = (typeof NAV_SECTIONS)[number];
export type ShortcutTarget = NavSection | 'resume';

export const sectionNumber = (section: NavSection) => section.key.padStart(2, '0');

export interface ShortcutContext {
  key: string;
  withModifier: boolean;
  typingInField: boolean;
  modalOpen: boolean;
}

export const shortcutTarget = ({
  key,
  withModifier,
  typingInField,
  modalOpen,
}: ShortcutContext): ShortcutTarget | undefined => {
  if (withModifier || typingInField || modalOpen) return undefined;
  const pressed = key.toLowerCase();
  if (pressed === RESUME_KEY) return 'resume';
  return NAV_SECTIONS.find((section) => section.key === pressed);
};
