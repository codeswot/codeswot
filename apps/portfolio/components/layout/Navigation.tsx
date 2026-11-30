'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  NAV_SECTIONS,
  RESUME_KEY,
  sectionNumber,
  shortcutTarget,
  type NavSection,
} from '@/lib/navigation';

const HIGHLIGHT_MS = 1000;
const RESUME_INDEX = NAV_SECTIONS.length;

const isTypingInField = (target: EventTarget | null) =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable);

const scrollToSection = (section: string) =>
  document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const openResume = (resume: string) => {
  if (resume) window.open(resume, '_blank', 'noopener');
};

const useKeyboardShortcuts = (
  resume: string,
  onNavigate: (index: number, label: string) => void,
) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = shortcutTarget({
        key: event.key,
        withModifier: event.metaKey || event.ctrlKey || event.altKey,
        typingInField: isTypingInField(event.target),
        modalOpen: document.querySelector('dialog[open]') !== null,
      });
      if (!target) return;
      event.preventDefault();
      if (target === 'resume') {
        onNavigate(RESUME_INDEX, 'Resume');
        openResume(resume);
        return;
      }
      onNavigate(NAV_SECTIONS.indexOf(target), target.label);
      scrollToSection(target.section);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resume, onNavigate]);
};

const useShortcutFeedback = () => {
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (highlighted === null) return;
    const clear = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(clear);
  }, [highlighted]);

  const onNavigate = useCallback((index: number, label: string) => {
    setHighlighted(index);
    setAnnouncement(`Navigating to ${label} section`);
  }, []);

  return { highlighted, announcement, onNavigate };
};

const useActiveSection = () => {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const elements = NAV_SECTIONS.map(({ section }) => document.getElementById(section)).filter(
      (element): element is HTMLElement => element !== null,
    );
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActive(visible[visible.length - 1].target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return active;
};

const Kbd = ({ children }: { children: string }) => (
  <kbd
    aria-hidden="true"
    className="ml-1.5 hidden rounded border border-white/15 px-1 font-mono text-xs text-ink-muted group-hover:inline group-focus-visible:inline"
  >
    {children}
  </kbd>
);

const NavLink = ({
  section,
  highlighted,
  active,
  onClick,
  className,
}: {
  section: NavSection;
  highlighted: boolean;
  active: boolean;
  onClick: () => void;
  className: string;
}) => (
  <a
    href={`#${section.section}`}
    onClick={onClick}
    className={`group font-mono text-[13px] ${className} ${highlighted ? 'bg-brand/20 px-3 py-2 rounded-lg ring-2 ring-brand/50' : ''}`}
    aria-label={`Navigate to ${section.label} section (Press ${section.key})`}
    aria-current={active ? 'true' : undefined}
  >
    <span className="text-brand">{sectionNumber(section)}.</span>
    <span
      className={`ml-1 transition-colors duration-200 group-hover:text-ink ${active ? 'text-ink' : 'text-ink-body'}`}
    >
      {section.label.toLowerCase()}
    </span>
    <Kbd>{`[${section.key}]`}</Kbd>
  </a>
);

const ResumePill = ({
  highlighted,
  onClick,
  className = '',
}: {
  highlighted: boolean;
  onClick: () => void;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    title="Resume (press R)"
    aria-label="Open resume in a new tab (keyboard shortcut R)"
    className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border border-brand/40 px-4 font-sans text-sm font-medium text-brand transition-colors hover:bg-brand/15 ${highlighted ? 'ring-2 ring-brand/50 bg-brand/20' : 'bg-brand/10'} ${className}`}
  >
    <Download size={16} strokeWidth={2} aria-hidden="true" />
    Resume
  </button>
);

const Logo = () => (
  <a
    href="#home"
    aria-label="Codeswot - Home"
    className="flex items-center select-none font-mono text-2xl text-brand hover:opacity-90 transition-opacity duration-200"
  >
    <span className="font-bold">{'{'}</span>
    <span className="font-extrabold">C</span>
    <span className="font-bold">{'}'}</span>
    <span className="text-ink font-semibold">odeswot</span>
  </a>
);

const MenuToggle = ({ open, onToggle }: { open: boolean; onToggle: () => void }) => (
  <Button
    variant="ghost"
    size="sm"
    onClick={onToggle}
    className="md:hidden hover:bg-brand/10 transition-colors duration-200"
    aria-label={open ? 'Close menu' : 'Open menu'}
    aria-expanded={open}
  >
    <div className="relative w-5 h-5 flex items-center justify-center">
      <Menu
        size={20}
        className={`absolute text-brand transition-all duration-300 ${open ? 'opacity-0 rotate-180 scale-75' : 'opacity-100'}`}
      />
      <X
        size={20}
        className={`absolute text-brand transition-all duration-300 ${open ? 'opacity-100' : 'opacity-0 rotate-180 scale-75'}`}
      />
    </div>
  </Button>
);

export const Navigation = ({ resume }: { resume: string }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { highlighted, announcement, onNavigate } = useShortcutFeedback();
  const activeSection = useActiveSection();
  useKeyboardShortcuts(resume, onNavigate);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <p className="sr-only">
        Use keyboard shortcuts to navigate:{' '}
        {NAV_SECTIONS.map((section) => `Press ${section.key} for ${section.label}`).join(', ')}, or
        press {RESUME_KEY.toUpperCase()} for Resume
      </p>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {menuOpen && (
        <div
          data-scroll-lock
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <nav
        className="fixed top-0 left-0 right-0 z-30 bg-navy/85 backdrop-blur-md border-b border-white/10"
        aria-label="Main navigation"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo />
            <div className="hidden md:flex items-center space-x-8">
              {NAV_SECTIONS.map((section, index) =>
                section.section === 'home' ? null : (
                  <NavLink
                    key={section.key}
                    section={section}
                    highlighted={highlighted === index}
                    active={activeSection === section.section}
                    onClick={closeMenu}
                    className="transition-colors duration-200"
                  />
                ),
              )}
              <ResumePill
                highlighted={highlighted === RESUME_INDEX}
                onClick={() => openResume(resume)}
              />
            </div>
            <MenuToggle open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
          </div>
        </div>

        <div
          className={`md:hidden absolute top-full left-4 right-4 transition-[opacity,transform,visibility] duration-300 ease-out z-40 ${
            menuOpen ? 'opacity-100 translate-y-2 visible' : 'opacity-0 -translate-y-4 invisible'
          }`}
        >
          <div className="bg-navy-deep/95 backdrop-blur-lg border border-brand/30 rounded-xl shadow-2xl px-6 py-6 space-y-4">
            <div className="space-y-3">
              {NAV_SECTIONS.map((section) =>
                section.section === 'home' ? null : (
                  <NavLink
                    key={section.key}
                    section={section}
                    highlighted={false}
                    active={activeSection === section.section}
                    onClick={closeMenu}
                    className="block w-full text-left transition-colors duration-200 py-3 px-2 rounded-lg hover:bg-brand/10"
                  />
                ),
              )}
            </div>
            <div className="pt-4 border-t border-brand/20">
              <ResumePill
                highlighted={false}
                onClick={() => openResume(resume)}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};
