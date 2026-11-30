'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, MessageSquare } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import type { Profile } from '@/lib/portfolio';
import { ContactForm } from './ContactForm';
import { SectionEyebrow } from './SectionHeading';

const COPIED_MS = 1600;

export const Contact = ({ profile }: { profile: Profile }) => {
  const [formOpen, setFormOpen] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copyEmail = async () => {
    let next: 'copied' | 'failed' = 'failed';
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(profile.email);
        next = 'copied';
      }
    } catch {
      next = 'failed';
    }
    setCopy(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopy('idle'), COPIED_MS);
  };

  return (
    <section id="contact" data-reveal aria-labelledby="contact-heading" className="px-6 py-32">
      <div className="reveal mx-auto max-w-2xl px-4 text-center sm:px-8 lg:px-0">
        <div className="mb-10 space-y-3">
          <SectionEyebrow number="04" label="contact" />
          <h2
            id="contact-heading"
            className="text-3xl font-bold leading-tight tracking-[-0.02em] text-ink"
          >
            Need something built that can&apos;t afford to break? Let&apos;s talk.
          </h2>
        </div>
        {profile.email && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="break-all font-mono text-lg text-ink">{profile.email}</span>
            <button
              type="button"
              onClick={() => void copyEmail()}
              aria-label="Copy email address"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/5 px-3 font-mono text-xs text-[#c3d0dd] transition-colors duration-200 hover:text-brand"
            >
              {copy === 'copied' ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>
                {copy === 'copied' ? 'copied ✓' : copy === 'failed' ? 'copy failed' : 'copy'}
              </span>
            </button>
            <span className="sr-only" aria-live="polite">
              {copy === 'copied' ? 'Email copied' : copy === 'failed' ? 'Copy failed' : ''}
            </span>
          </div>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-white/[0.08] pt-8">
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 font-mono text-sm font-semibold text-[#04201a] transition-colors duration-200 hover:bg-brand/90"
            >
              Email me_
            </a>
          )}
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand/45 px-6 font-mono text-sm text-brand transition-colors duration-200 hover:bg-brand/10"
          >
            <MessageSquare size={16} aria-hidden="true" />
            Contact form
          </button>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Contact Me"
        size="sm"
        closeLabel="Close contact form"
      >
        <ContactForm />
      </Modal>
    </section>
  );
};
