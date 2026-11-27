import { Github, Linkedin, Twitter } from 'lucide-react';
import type { Profile } from '@/lib/portfolio';

export const socialLinks = (profile: Profile) => [
  { label: 'GitHub', href: profile.github, Icon: Github },
  { label: 'Twitter', href: profile.twitter, Icon: Twitter },
  { label: 'LinkedIn', href: profile.linkedIn, Icon: Linkedin },
];

export const FloatingLinks = ({ profile }: { profile: Profile }) => (
  <>
    <div className="fixed left-6 bottom-0 z-20 hidden lg:flex flex-col items-center space-y-4">
      {socialLinks(profile).map(({ label, href, Icon }) => (
        <a
          key={label}
          href={href}
          className="p-2 text-gray-400 hover:text-brand transition-all duration-300 hover:scale-105"
          aria-label={`${label} Profile`}
        >
          <Icon size={20} />
        </a>
      ))}
      <div className="w-px h-24 bg-gray-600" aria-hidden="true" />
    </div>

    <div className="fixed right-[-5rem] top-32 z-20 hidden lg:flex justify-center items-center">
      <div className="rotate-90 origin-center hover:scale-105 transition-transform duration-300">
        <a
          href={`mailto:${profile.email}`}
          className="text-gray-400 text-sm tracking-widest whitespace-nowrap hover:text-brand transition-colors duration-300"
          aria-label={`Send email to ${profile.email}`}
        >
          {profile.email}
        </a>
      </div>
      <div className="w-px h-24 bg-gray-600 ml-6 rotate-90 origin-center" aria-hidden="true" />
    </div>
  </>
);
