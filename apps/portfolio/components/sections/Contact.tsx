'use client';

import { useState, type ReactNode } from 'react';
import { Github, Mail, MessageSquare } from 'lucide-react';
import { socialLinks } from '@/components/layout/FloatingLinks';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { Profile } from '@/lib/portfolio';
import { EXTRA_PROFILES } from '@/lib/seo';
import { ContactForm } from './ContactForm';
import { SectionHeading } from './SectionHeading';

const SocialIcons = ({
  profile,
  iconSize,
  linkClassName,
}: {
  profile: Profile;
  iconSize: number;
  linkClassName: string;
}) => (
  <>
    {socialLinks(profile).map(({ label, href, Icon }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="me noopener noreferrer"
        aria-label={`${label} Profile`}
        role="listitem"
        className={`border border-brand/25 rounded-full hover:border-brand hover:bg-brand hover:text-navy hover:-translate-y-0.5 hover:shadow-[0_0_20px_-4px_rgba(100,255,218,0.45)] transition-[transform,border-color,background-color,color,box-shadow] duration-200 ${linkClassName}`}
      >
        <Icon size={iconSize} />
      </a>
    ))}
  </>
);

const OptionCard = ({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) => (
  <div className="bg-navy-deep/65 border border-white/10 rounded-xl p-5 hover:-translate-y-0.5 hover:border-brand/45 hover:bg-navy-deep/90 hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.6),0_0_20px_-10px_rgba(100,255,218,0.2)] transition-[transform,border-color,background-color,box-shadow] duration-200">
    <h5 className="text-white font-medium mb-3 flex items-center justify-center gap-2">
      {icon}
      {title}
    </h5>
    {children}
  </div>
);

const MobileOptions = ({ profile, onOpenForm }: { profile: Profile; onOpenForm: () => void }) => (
  <div className="lg:hidden space-y-6">
    <p className="text-gray-300">through the following options:</p>
    <div className="space-y-4">
      <h4 className="text-brand font-semibold text-lg font-mono">Contact Me</h4>
      <OptionCard icon={<Github size={16} />} title="Socials">
        <div className="flex justify-center space-x-4" role="list" aria-label="Social media links">
          <SocialIcons profile={profile} iconSize={18} linkClassName="p-2.5 bg-brand/10" />
        </div>
      </OptionCard>
      <OptionCard icon={<Mail size={16} />} title="Email Me">
        <Button asChild variant="brand" className="w-full">
          <a href={`mailto:${profile.email}`} aria-label={`Send email to ${profile.email}`}>
            {profile.email}
          </a>
        </Button>
      </OptionCard>
      <OptionCard icon={<MessageSquare size={16} />} title="Send Message">
        <Button
          onClick={onOpenForm}
          variant="brand"
          className="w-full"
          aria-label="Open contact form"
        >
          Contact Form
        </Button>
      </OptionCard>
    </div>
  </div>
);

const DesktopOptions = ({ profile, onOpenForm }: { profile: Profile; onOpenForm: () => void }) => (
  <div className="hidden lg:block">
    <p className="text-gray-300 mb-3">with these hot corners</p>
    <div className="space-y-1.5 text-gray-300 font-mono text-sm">
      <div>• Top right (email)</div>
      <div>• Bottom left (socials)</div>
      <div>• Bottom right (chat)</div>
    </div>
    <div className="text-gray-400 my-8 font-mono text-sm">or</div>
    <div className="flex gap-4 justify-center">
      <Button asChild variant="brand" size="lg" className="px-6 py-2 font-mono">
        <a href={`mailto:${profile.email}`} aria-label={`Send email to ${profile.email}`}>
          Email me_
        </a>
      </Button>
      <Button
        onClick={onOpenForm}
        variant="brand"
        size="lg"
        className="px-6 py-2 font-mono"
        aria-label="Open contact form"
      >
        <MessageSquare className="h-4 w-4" />
        Contact Form
      </Button>
    </div>
  </div>
);

export const Contact = ({ profile, year }: { profile: Profile; year: number }) => {
  const [formOpen, setFormOpen] = useState(false);
  const openForm = () => setFormOpen(true);

  return (
    <section id="contact" data-reveal className="py-32 px-6" aria-labelledby="contact-heading">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 lg:px-24 text-center">
        <SectionHeading id="contact-heading" number="04" className="mb-12">
          Contact
        </SectionHeading>
        <h3
          className="text-4xl font-bold text-white mb-12 reveal"
          style={{ animationDelay: '100ms' }}
        >
          Get in Touch
        </h3>

        <div className="space-y-6 mb-12 reveal" style={{ animationDelay: '180ms' }}>
          <p className="text-gray-300">Want to say hello? You can easily reach me</p>
          <MobileOptions profile={profile} onOpenForm={openForm} />
          <DesktopOptions profile={profile} onOpenForm={openForm} />
        </div>

        <div
          className="hidden lg:flex justify-center space-x-6 mb-12 reveal"
          style={{ animationDelay: '260ms' }}
          role="list"
          aria-label="Social media links"
        >
          <SocialIcons profile={profile} iconSize={20} linkClassName="p-3 bg-navy-deep/70" />
        </div>

        <div
          className="text-center text-gray-500 text-sm reveal"
          style={{ animationDelay: '320ms' }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono text-gray-400">
            <span>Mubarak Saeed Ibrahim (Codeswot)</span>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${profile.email}`}
              className="hover:text-brand transition-colors duration-200"
            >
              {profile.email}
            </a>
            {EXTRA_PROFILES.map(({ label, href }) => (
              <span key={label} className="inline-flex items-center gap-3">
                <span aria-hidden="true">·</span>
                <a
                  href={href}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="hover:text-brand transition-colors duration-200"
                >
                  {label}
                </a>
              </span>
            ))}
          </div>
          <p className="mb-2">{profile.footTag}</p>
          <p className="mb-4">{year}</p>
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
