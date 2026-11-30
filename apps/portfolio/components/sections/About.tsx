'use client';

import { useState } from 'react';
import { ExternalLink, Github, Mail, Twitter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import type { Mentor, Profile } from '@/lib/portfolio';
import { SectionHeading } from './SectionHeading';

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
  <Card className="group relative flex flex-col rounded-2xl border border-white/[0.08] bg-navy text-ink shadow-none overflow-hidden transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/40 focus-within:ring-2 focus-within:ring-brand/50">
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
    <section id="about" data-reveal className="px-6 py-32" aria-labelledby="about-heading">
      {/* Mirrors the original codeswot.dev About: text left, framed photo right, mentors below */}
      <div className="mx-auto max-w-6xl px-4 sm:px-8 lg:px-24">
        <SectionHeading id="about-heading" number="01">
          About
        </SectionHeading>

        <div className="mb-20 grid items-start gap-14 lg:grid-cols-2">
          <div className="reveal space-y-6" style={{ animationDelay: '100ms' }}>
            <p className="whitespace-pre-line leading-relaxed text-ink-body">{profile.about}</p>
            {profile.favoriteTools.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-mono font-semibold text-brand">{'>'} I Love_</h3>
                <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5">
                  {profile.favoriteTools.map((tool) => (
                    <li
                      key={tool}
                      className="flex items-center gap-2 font-mono text-sm text-ink-body transition-[color,transform] duration-200 hover:translate-x-1 hover:text-brand"
                    >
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
            className="reveal m-0 flex justify-center lg:justify-end"
            style={{ animationDelay: '180ms' }}
          >
            <div className="group relative h-72 w-72">
              <div
                className="absolute inset-0 translate-x-3 translate-y-3 rounded-lg border-2 border-brand/30 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2"
                aria-hidden="true"
              />
              <img
                src={profile.profilePhoto}
                alt="Mubarak Ibrahim, portrait"
                className="relative h-full w-full rounded-lg object-cover"
              />
            </div>
          </figure>
        </div>

        {mentors.length > 0 && (
          <div className="reveal" style={{ animationDelay: '220ms' }}>
            <h3 className="mb-8 font-mono text-xl font-semibold text-brand">{'>'} Mentors_</h3>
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
