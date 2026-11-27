import { Chat } from '@/components/layout/Chat';
import { FloatingLinks } from '@/components/layout/FloatingLinks';
import { Navigation } from '@/components/layout/Navigation';
import { RevealObserver } from '@/components/layout/RevealObserver';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { Experience } from '@/components/sections/Experience';
import { Home } from '@/components/sections/Home';
import { Projects } from '@/components/sections/Projects';
import { getPortfolio } from '@/lib/db';

export const revalidate = 3600;

export default async function Portfolio() {
  const { profile, quotes, mentors, experience, projects } = await getPortfolio();
  const renderedAt = new Date();

  return (
    <div className="min-h-screen relative">
      <RevealObserver />
      <FloatingLinks profile={profile} />
      <Navigation resume={profile.resume} />
      <main>
        <Home profile={profile} quotes={quotes} />
        <About profile={profile} mentors={mentors} />
        <Experience experience={experience} renderedAt={renderedAt.toISOString()} />
        <Projects projects={projects} />
        <Contact profile={profile} year={renderedAt.getUTCFullYear()} />
      </main>
      <Chat avatar={profile.profilePhoto} />
    </div>
  );
}
