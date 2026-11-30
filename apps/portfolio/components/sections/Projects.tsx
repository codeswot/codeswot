'use client';

import { useState } from 'react';
import type { Project } from '@/lib/portfolio';
import { splitProjects } from '@/lib/work';
import { CaseStudy } from './CaseStudy';
import { MoreWork } from './MoreWork';
import { ProjectDetails } from './ProjectDetails';
import { SectionEyebrow, SectionTitle } from './SectionHeading';

export const Projects = ({ projects }: { projects: Project[] }) => {
  const [selected, setSelected] = useState<Project | null>(null);
  const { featured, more } = splitProjects(projects);
  const rest = featured.length > 0 ? more : projects;

  return (
    <section
      id="projects"
      data-reveal
      aria-labelledby="projects-heading"
      className="mx-auto max-w-[1240px] px-[clamp(16px,3vw,40px)] py-[clamp(80px,9vw,128px)]"
    >
      <div className="reveal mb-14 flex max-w-[900px] flex-col gap-4">
        <SectionEyebrow number="02" label="selected work" />
        <SectionTitle id="projects-heading">
          Software that keeps working when the network doesn&apos;t.
        </SectionTitle>
      </div>

      {featured.map((project, index) => (
        <div key={project.id} className={index > 0 ? 'mt-[clamp(80px,10vw,160px)]' : undefined}>
          <CaseStudy
            project={project}
            index={index}
            total={featured.length}
            lead={index === 0}
            onOpen={() => setSelected(project)}
          />
        </div>
      ))}

      <MoreWork projects={rest} onOpen={setSelected} spaced={featured.length > 0} />

      <ProjectDetails
        project={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </section>
  );
};
