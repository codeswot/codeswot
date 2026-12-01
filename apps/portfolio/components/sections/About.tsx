'use client';

import { useState } from 'react';
import { ExternalLink, Github, Mail, Twitter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import type { Mentor, Profile } from '@/lib/portfolio';
import { SectionEyebrow } from './SectionHeading';

const BIO_PREVIEW_LENGTH = 200;

const mentorBio = (mentor: Mentor) => mentor.bio ?? '';

const previewBio = (mentor: Mentor) => {
  const bio = mentorBio(mentor);
  return bio.length > BIO_PREVIEW_LENGTH ? `${bio.slice(0, BIO_PREVIEW_LENGTH)}…` : bio;
};

const mentorLinks = (mentor: Mentor) =>
  [
    { label: 'GitHub', href: mentor.github, Icon: Github },
    { label: 'X', href: mentor.twitter, Icon: Twitter },
    { label: 'LinkedIn', href: mentor.linkedin, Icon: ExternalLink },
    { label: 'Email', href: mentor.email && `mailto:${mentor.email}`, Icon: Mail },
  ].filter((link): link is { label: string; href: string; Icon: typeof Github } => !!link.href);

const MentorLinks = ({ mentor, iconSize }: { mentor: Mentor; iconSize: number }) => (
  <>
    {mentorLinks(mentor).map(({ label, href, Icon }) => (
      <a
        key={label}
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel="noopener noreferrer"
        aria-label={`${mentor.name}'s ${label}`}
        className="relative z-10 rounded-md p-1 text-gray-400 hover:text-brand hover:bg-brand/10 transition-colors duration-200"
      >
        <Icon size={iconSize} />
      </a>
    ))}
  </>
);

const MentorCard = ({ mentor, onOpen }: { mentor: Mentor; onOpen: () => void }) => (
  <Card className="group relative flex flex-col rounded-2xl border border-white/[0.08] bg-navy text-ink shadow-none overflow-hidden transition-colors duration-200 ease-out hover:border-brand/40 focus-within:ring-2 focus-within:ring-brand/50">
    <CardContent className="flex flex-1 flex-col p-5">
      <div className="flex items-start space-x-3 mb-3">
        <img
          src={mentor.avatar ?? '/placeholder.svg'}
          alt={mentor.name}
          className="w-11 h-11 rounded-full border border-white/10 object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold mb-1 text-ink group-hover:text-brand transition-colors duration-200 line-clamp-1">
            <CardTrigger onOpen={onOpen} label={`View more details about ${mentor.name}`}>
              {mentor.name}
            </CardTrigger>
          </h3>
          {mentor.title && (
            <p className="text-xs mb-2 text-brand/85 font-mono line-clamp-1">{mentor.title}</p>
          )}
          <p className="text-xs leading-relaxed text-ink-body line-clamp-4">{previewBio(mentor)}</p>
        </div>
      </div>
      <div className="mt-auto flex justify-end space-x-1.5 pt-2">
        <MentorLinks mentor={mentor} iconSize={15} />
      </div>
    </CardContent>
  </Card>
);

const MentorTitle = ({ mentor }: { mentor: Mentor }) => (
  <div className="flex items-center space-x-3">
    <img
      src={mentor.avatar ?? '/placeholder.svg'}
      alt={mentor.name}
      className="w-10 h-10 rounded-full border border-brand/50 object-cover"
    />
    <div>
      <div className="text-white font-semibold text-sm">{mentor.name}</div>
      {mentor.title && <div className="text-brand text-xs font-mono">{mentor.title}</div>}
    </div>
  </div>
);

export const About = ({ profile, mentors }: { profile: Profile; mentors: Mentor[] }) => {
  const [activeMentor, setActiveMentor] = useState<Mentor | null>(null);
  const closeMentor = () => setActiveMentor(null);

  return (
    <section
      id="about"
      data-reveal
      className="overflow-x-clip px-6 py-32"
      aria-labelledby="about-heading"
    >
      {/* New board D styling (eyebrow, captioned photo, stack.txt card) at the original site's
          proportions: max-w-6xl column, body-size text, ~288px square photo, text left. */}
      <div className="mx-auto max-w-6xl px-4 sm:px-8 lg:px-24">
        <div className="reveal mb-12 space-y-3">
          <SectionEyebrow number="01" label="about" />
          {profile.aboutHeadline ? (
            <h2
              id="about-heading"
              className="max-w-2xl text-3xl font-bold leading-tight tracking-[-0.02em] text-ink"
            >
              {profile.aboutHeadline}
            </h2>
          ) : (
            <h2 id="about-heading" className="sr-only">
              About
            </h2>
          )}
        </div>

        <div className="mb-20 grid items-start gap-14 lg:gap-20 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="reveal space-y-6" style={{ animationDelay: '60ms' }}>
            <p className="whitespace-pre-line leading-relaxed text-ink-body">{profile.about}</p>
            {profile.favoriteTools.length > 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-navy px-5 py-4 font-mono text-sm">
                <p className="mb-3 text-ink-muted">
                  <span className="text-brand" aria-hidden="true">
                    ${' '}
                  </span>
                  cat stack.txt
                </p>
                <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-ink-body">
                  {profile.favoriteTools.map((tool) => (
                    <li key={tool} className="flex items-center gap-2">
                      <span className="text-brand" aria-hidden="true">
                        ▹
                      </span>
                      {tool}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <figure
            className="reveal m-0 flex flex-col items-center lg:items-end"
            style={{ animationDelay: '120ms' }}
          >
            {/* Artwork behind the photo: the original's rotated frame, plus a dot grid and
                {C}-style corner brackets. Decorative only. */}
            <div className="group relative w-80">
              <div
                aria-hidden="true"
                className="absolute -bottom-11 -right-11 h-52 w-52 rounded-2xl [background-image:radial-gradient(rgba(100,255,218,0.45)_1.2px,transparent_1.8px)] [background-size:14px_14px] [mask-image:linear-gradient(135deg,transparent_15%,#000_60%)]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 rotate-6 rounded-2xl border border-brand/35 transition-transform duration-500 ease-out group-hover:rotate-3 motion-reduce:transition-none"
              />
              <img
                src={profile.profilePhoto}
                alt="Mubarak Ibrahim, portrait"
                className="relative aspect-square w-80 rounded-2xl object-cover"
              />
              <span
                aria-hidden="true"
                className="absolute -left-4 -top-4 h-8 w-8 rounded-tl-lg border-l-2 border-t-2 border-brand"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-4 -right-4 h-8 w-8 rounded-br-lg border-b-2 border-r-2 border-brand"
              />
            </div>
            <figcaption className="mt-7 w-80 font-mono text-xs text-ink-muted">
              mubarak.jpg{profile.location ? ` · ${profile.location}` : ''}
            </figcaption>
          </figure>
        </div>

        {mentors.length > 0 && (
          <div className="reveal" style={{ animationDelay: '180ms' }}>
            <p className="mb-6 font-mono text-[13px] text-ink-muted">{'//'} mentors</p>
            <div className="grid gap-6 md:grid-cols-3">
              {mentors.map((mentor) => (
                <MentorCard
                  key={mentor.id}
                  mentor={mentor}
                  onOpen={() => setActiveMentor(mentor)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <Modal
        open={activeMentor !== null}
        onClose={closeMentor}
        size="md"
        title={activeMentor && <MentorTitle mentor={activeMentor} />}
        closeLabel="Close mentor details"
        footer={
          activeMentor && (
            <div className="flex items-center justify-end space-x-2">
              <MentorLinks mentor={activeMentor} iconSize={18} />
            </div>
          )
        }
      >
        <p className="text-gray-200 leading-relaxed whitespace-pre-line text-sm px-6 py-5">
          {activeMentor && (mentorBio(activeMentor) || 'No bio available.')}
        </p>
      </Modal>
    </section>
  );
};
