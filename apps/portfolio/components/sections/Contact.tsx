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
    <section
      id="contact"
      data-reveal
      aria-labelledby="contact-heading"
      className="mx-auto max-w-[1240px] px-[clamp(16px,3vw,40px)] pb-[clamp(96px,9vw,128px)] pt-[clamp(80px,9vw,128px)]"
    >
      <div
        className="reveal flex flex-col gap-7 rounded-2xl border border-white/[0.08] bg-navy p-[clamp(32px,6vw,80px)]"
        style={{
          backgroundImage:
            'radial-gradient(80% 120% at 100% 0%, rgba(100,255,218,0.1), transparent 60%)',
        }}
      >
        <SectionEyebrow number="04" label="contact" />
        <h2
          id="contact-heading"
          className="max-w-[900px] text-[clamp(36px,5vw,64px)] font-bold leading-[1.02] tracking-[-0.04em] text-ink"
        >
          Need something built that can&apos;t afford to break? Let&apos;s talk.
        </h2>
        {profile.email && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="break-all font-mono text-xl text-ink">{profile.email}</span>
            <button
              type="button"
              onClick={() => void copyEmail()}
              aria-label="Copy email address"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/5 px-3 font-mono text-[13px] text-[#c3d0dd] transition-colors duration-200 hover:text-brand"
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
        <div className="flex flex-wrap items-center gap-3">
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-[52px] items-center rounded-full bg-brand px-7 font-mono transition-colors duration-200 hover:bg-brand/90 text-base font-semibold text-[#04201a]"
            >
              Email me_
            </a>
          )}
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-brand/45 px-6 font-mono text-base text-brand transition-colors duration-200 hover:bg-brand/10"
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
