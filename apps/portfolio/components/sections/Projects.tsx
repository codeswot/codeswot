'use client';

import { useState } from 'react';
import type { Project } from '@/lib/portfolio';
import { splitProjects } from '@/lib/work';
import { CaseStudy } from './CaseStudy';
import { FunCard } from './FunCard';
import { MoreWork } from './MoreWork';
import { ProjectDetails } from './ProjectDetails';
import { SectionEyebrow } from './SectionHeading';

export const Projects = ({ projects }: { projects: Project[] }) => {
  const [selected, setSelected] = useState<Project | null>(null);
  const { featured, more } = splitProjects(projects);
  const rest = featured.length > 0 ? more : projects;

  return (
    <section id="projects" data-reveal aria-labelledby="projects-heading" className="px-6 py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 lg:px-24">
        <div className="reveal mb-12 space-y-3">
          <SectionEyebrow number="02" label="selected work" />
          <h2
            id="projects-heading"
            className="max-w-2xl text-3xl font-bold leading-tight tracking-[-0.02em] text-ink"
          >
            Software that keeps working when the network doesn&apos;t.
          </h2>
        </div>

        {featured.map((project, index) => (
          <div key={project.id} className={index > 0 ? 'mt-16' : undefined}>
            <CaseStudy
              project={project}
              index={index}
              total={featured.length}
              lead={index === 0}
              onOpen={() => setSelected(project)}
            />
          </div>
        ))}

        <FunCard />

        <MoreWork projects={rest} onOpen={setSelected} spaced={featured.length > 0} />
      </div>

      <ProjectDetails
        project={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </section>
  );
};
