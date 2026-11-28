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
  <Card className="group relative flex flex-col rounded-lg border border-brand/20 bg-navy text-white shadow-none overflow-hidden transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/50 focus-within:ring-2 focus-within:ring-brand/50">
    <CardContent className="flex flex-1 flex-col p-5">
      <div className="flex items-start space-x-3 mb-3">
        <img
          src={mentor.avatar ?? '/placeholder.svg'}
          alt={mentor.name}
          className="w-11 h-11 rounded-full border border-brand/30 object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold mb-1 text-white group-hover:text-brand transition-colors duration-200 line-clamp-1">
            <CardTrigger onOpen={onOpen} label={`View more details about ${mentor.name}`}>
              {mentor.name}
            </CardTrigger>
          </h4>
          {mentor.title && (
            <p className="text-xs mb-2 text-brand/85 font-mono line-clamp-1">{mentor.title}</p>
          )}
          <p className="text-xs leading-relaxed text-gray-300 line-clamp-5">{previewBio(mentor)}</p>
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

const ProfilePhoto = ({ src }: { src: string }) => (
  <div className="flex justify-center lg:justify-end reveal" style={{ animationDelay: '180ms' }}>
    <div className="relative hover:scale-[1.02] transition-transform duration-500 rounded-lg overflow-hidden">
      <div
        className="w-35 h-35 overflow-hidden rounded-lg border-2 border-brand/30 rotate-120"
        aria-hidden="true"
      />
      <div className="w-35 h-35 overflow-hidden rotate-90">
        <img
          src={`${src}?height=156&width=156`}
          alt="Mubarak Ibrahim - Professional headshot"
          className="w-full h-full object-cover -rotate-90 scale-30 hover:scale-105 transition-transform duration-500"
        />
      </div>
    </div>
  </div>
);

export const About = ({ profile, mentors }: { profile: Profile; mentors: Mentor[] }) => {
  const [activeMentor, setActiveMentor] = useState<Mentor | null>(null);
  const closeMentor = () => setActiveMentor(null);

  return (
    <section id="about" data-reveal className="py-32 px-6" aria-labelledby="about-heading">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-24">
        <SectionHeading id="about-heading" number="01">
          About
        </SectionHeading>

        <div className="grid lg:grid-cols-2 gap-14 items-start mb-20">
          <div className="space-y-6 reveal" style={{ animationDelay: '100ms' }}>
            <p className="text-gray-300 leading-relaxed whitespace-pre-line">{profile.about}</p>
            <div className="space-y-4">
              <h3 className="text-brand font-semibold font-mono">{'>'} I Love_</h3>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
                {profile.favoriteTools.map((tool) => (
                  <div
                    key={tool}
                    className="flex items-center gap-2 font-mono text-sm text-gray-300 hover:text-brand hover:translate-x-1 transition-[color,transform] duration-200"
                  >
                    <span className="text-brand" aria-hidden="true">
                      ▹
                    </span>
                    <span>{tool}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <ProfilePhoto src={profile.profilePhoto} />
        </div>

        <div className="reveal" style={{ animationDelay: '220ms' }}>
          <h3 className="text-brand font-semibold font-mono text-xl mb-8">{'>'} Mentors_</h3>
          <div className="grid md:grid-cols-3 gap-6">
            {mentors.map((mentor) => (
              <MentorCard key={mentor.id} mentor={mentor} onOpen={() => setActiveMentor(mentor)} />
            ))}
          </div>
        </div>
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
