'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import type { Project } from '@/lib/portfolio';
import { LinkList } from './LinkList';
import { SectionHeading } from './SectionHeading';

const STAGGER_MS = 200;

const TechList = ({ project, className }: { project: Project; className: string }) => (
  <div className="flex flex-wrap gap-1" role="list" aria-label="Technologies used">
    {project.technologies.map((tech) => (
      <span
        key={tech.id}
        className={`px-2 py-1 text-brand text-xs rounded ${className}`}
        role="listitem"
      >
        {tech.name}
      </span>
    ))}
  </div>
);

const ProjectCard = ({
  project,
  index,
  onOpen,
}: {
  project: Project;
  index: number;
  onOpen: () => void;
}) => (
  <article
    className="group relative bg-navy rounded-lg overflow-hidden transform-gpu hover:scale-[1.01] transition-transform duration-300 cursor-pointer reveal focus-within:ring-2 focus-within:ring-brand/50"
    style={{ transitionDelay: `${index * STAGGER_MS}ms` }}
  >
    <div className="relative overflow-hidden bg-black rounded-lg">
      <img
        src={project.cover ?? '/placeholder.svg'}
        alt={`${project.title} project screenshot`}
        className="w-full h-40 object-cover transition-transform duration-500 transform-gpu group-hover:scale-[1.02] rounded-lg"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-black/60 backdrop-blur-md rounded-lg"
        aria-hidden="true"
      />
      <div className="absolute bottom-4 left-4 right-4">
        <h3 className="text-lg font-semibold text-white mb-2 hover:text-brand transition-colors duration-300">
          <CardTrigger onOpen={onOpen} label={`View details for ${project.title} project`}>
            {project.title}
          </CardTrigger>
        </h3>
        <p className="text-gray-300 mb-3 text-sm leading-relaxed line-clamp-3">
          {project.description}
        </p>
        <TechList
          project={project}
          className="bg-brand/20 hover:scale-[1.02] transition-transform duration-300"
        />
      </div>
    </div>
  </article>
);

const ProjectTile = ({ project, onOpen }: { project: Project; onOpen: () => void }) => (
  <article className="group relative focus-within:ring-2 focus-within:ring-brand/50 bg-navy-deep border border-brand/20 rounded-lg overflow-hidden hover:border-brand/50 transition-all duration-300 cursor-pointer">
    <div className="relative overflow-hidden bg-black">
      <img
        src={project.cover ?? '/placeholder.svg'}
        alt={`${project.title} screenshot`}
        className="w-full h-32 object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>
    <div className="p-4 space-y-3">
      <h3 className="text-base font-semibold text-white group-hover:text-brand transition-colors duration-300">
        <CardTrigger onOpen={onOpen} label={`View details for ${project.title}`}>
          {project.title}
        </CardTrigger>
      </h3>
      <p className="text-gray-400 text-sm leading-relaxed">{project.description}</p>
      <TechList project={project} className="bg-brand/15" />
    </div>
  </article>
);

const ProjectDetail = ({ project }: { project: Project }) => (
  <>
    <div className="relative bg-black">
      <img
        src={project.cover ?? '/placeholder.svg'}
        alt={`${project.title} screenshot`}
        className="w-full max-h-[40vh] object-cover"
      />
    </div>
    <div className="px-5 py-5 space-y-4">
      <p className="text-gray-300 leading-relaxed whitespace-pre-line">{project.description}</p>
      {project.technologies.length > 0 && (
        <div>
          <h4 className="text-brand text-xs font-semibold mb-2 uppercase tracking-wide">
            Technologies
          </h4>
          <TechList project={project} className="bg-brand/15" />
        </div>
      )}
      <LinkList links={project.links} />
    </div>
  </>
);

export const Projects = ({ projects }: { projects: Project[] }) => {
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState<Project | null>(null);

  return (
    <section id="projects" data-reveal className="py-32 px-6" aria-labelledby="projects-heading">
      <div className="max-w-6xl mx-auto px-8 lg:px-24">
        <SectionHeading id="projects-heading" number="03">
          Projects
        </SectionHeading>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onOpen={() => setActive(project)}
            />
          ))}
        </div>

        <div className="text-center reveal delay-[400ms]">
          <Button
            onClick={() => setShowAll(true)}
            variant="brand"
            className="px-6 py-2"
            aria-label="Show more projects"
          >
            {'>'} Show More_
          </Button>
        </div>
      </div>

      <Modal
        open={showAll && active === null}
        onClose={() => setShowAll(false)}
        title={
          <>
            <span className="text-brand">{'>'} 03.</span> All Projects
          </>
        }
        closeLabel="Close projects list"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 px-5 py-5">
          {projects.map((project) => (
            <ProjectTile key={project.id} project={project} onOpen={() => setActive(project)} />
          ))}
          {projects.length === 0 && (
            <p className="col-span-full text-gray-400 text-sm text-center py-8">
              No projects available.
            </p>
          )}
        </div>
      </Modal>

      <Modal
        open={active !== null}
        onClose={() => setActive(null)}
        title={
          <>
            <span className="text-brand">{'>'} </span>
            {active?.title}
          </>
        }
        closeLabel="Close project details"
      >
        {active && <ProjectDetail project={active} />}
      </Modal>
    </section>
  );
};
