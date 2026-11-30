'use client';

import { useEffect, useMemo, useState } from 'react';
import { Chat } from '@/components/layout/Chat';
import { Footer } from '@/components/layout/Footer';
import { FloatingLinks } from '@/components/layout/FloatingLinks';
import { Navigation } from '@/components/layout/Navigation';
import { RevealObserver } from '@/components/layout/RevealObserver';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { Experience } from '@/components/sections/Experience';
import { Home } from '@/components/sections/Home';
import { Projects } from '@/components/sections/Projects';
import { getPortfolio } from '@/lib/db';
import type { Portfolio } from '@/lib/portfolio';
import { applyCaseStudyFallback } from '@/lib/work';

export const PortfolioView = ({
  initial,
  initialRenderedAt,
}: {
  initial: Portfolio;
  initialRenderedAt: string;
}) => {
  const [portfolio, setPortfolio] = useState(initial);
  const [renderedAt, setRenderedAt] = useState(initialRenderedAt);

  useEffect(() => {
    let active = true;
    void getPortfolio().then(
      (fresh) => {
        if (!active) return;
        setPortfolio(fresh);
        setRenderedAt(new Date().toISOString());
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, []);

  // Feature built-in-diagram projects until the owner marks case studies in the CMS.
  const projects = useMemo(() => applyCaseStudyFallback(portfolio.projects), [portfolio.projects]);
  const shown = useMemo(() => ({ ...portfolio, projects }), [portfolio, projects]);
  const { profile, mentors, experience } = portfolio;

  return (
    <div className="min-h-screen relative">
      <RevealObserver />
      <Navigation resume={profile.resume} />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Home portfolio={shown} />
        <About profile={profile} mentors={mentors} />
        <Projects projects={projects} />
        <Experience experience={experience} renderedAt={renderedAt} />
        <Contact profile={profile} />
      </main>
      <Footer profile={profile} year={new Date(renderedAt).getUTCFullYear()} />
      <FloatingLinks profile={profile} />
      <Chat avatar={profile.profilePhoto} />
    </div>
  );
};
