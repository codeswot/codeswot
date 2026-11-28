'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardTrigger } from '@/components/ui/card-trigger';
import { Modal } from '@/components/ui/modal';
import type { Project } from '@/lib/portfolio';
import { LinkList } from './LinkList';
import { SectionHeading } from './SectionHeading';

const STAGGER_MS = 90;
const FEATURED_PROJECT_LIMIT = 6;
const CARD_TECH_LIMIT = 4;

const TechList = ({
  project,
  className,
  limit,
}: {
  project: Project;
  className: string;
  limit?: number;
}) => {
  const items = limit ? project.technologies.slice(0, limit) : project.technologies;
  const remaining = limit ? Math.max(0, project.technologies.length - limit) : 0;

  return (
    <div className="flex flex-wrap gap-1.5" role="list" aria-label="Technologies used">
      {items.map((tech) => (
        <span
          key={tech.id}
          className={`px-2 py-0.5 text-brand font-mono text-xs rounded-md ${className}`}
          role="listitem"
        >
          {tech.name}
        </span>
      ))}
      {remaining > 0 && (
        <span className="px-2 py-0.5 text-gray-400 font-mono text-xs rounded-md bg-white/5 border border-white/10">
          +{remaining}
        </span>
      )}
    </div>
  );
};

const ProjectBanner = ({
  project,
  alt,
  heightClass,
}: {
  project: Project;
  alt: string;
  heightClass: string;
}) => (
  <div className={`relative ${heightClass} overflow-hidden bg-navy border-b border-brand/15`}>
    {project.cover ? (
      <>
        <img
          src={project.cover}
          alt={alt}
          className="h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy via-navy/25 to-transparent"
          aria-hidden="true"
        />
      </>
    ) : (
      <div className="relative flex h-full w-full items-end bg-navy p-5" aria-hidden="true">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #64FFDA 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <span className="relative font-mono text-xs tracking-wider text-brand/80 truncate">
          {'>'} {project.title}
        </span>
      </div>
    )}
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
    className="group relative flex flex-col rounded-lg border border-brand/20 bg-navy overflow-hidden transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/50 focus-within:ring-2 focus-within:ring-brand/50 reveal"
    style={{ animationDelay: `${index * STAGGER_MS}ms` }}
  >
    <ProjectBanner
      project={project}
      alt={`${project.title} project screenshot`}
      heightClass="h-44"
    />
    <div className="flex flex-1 flex-col p-5">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-lg font-semibold text-white group-hover:text-brand transition-colors duration-200">
          <CardTrigger onOpen={onOpen} label={`View details for ${project.title} project`}>
            {project.title}
          </CardTrigger>
        </h3>
        <ArrowUpRight
          size={16}
          aria-hidden="true"
          className="mt-1 flex-shrink-0 text-gray-400 transition-[color,transform] duration-200 group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </div>
      <p className="text-gray-300 mb-4 text-sm leading-relaxed line-clamp-3">
        {project.description}
      </p>
      <div className="mt-auto pt-2">
        <TechList
          project={project}
          className="bg-brand/10 border border-brand/20"
          limit={CARD_TECH_LIMIT}
        />
      </div>
    </div>
  </article>
);

const ProjectTile = ({ project, onOpen }: { project: Project; onOpen: () => void }) => (
  <article className="group relative flex flex-col rounded-lg border border-brand/20 bg-navy overflow-hidden transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/50 focus-within:ring-2 focus-within:ring-brand/50">
    <ProjectBanner project={project} alt={`${project.title} screenshot`} heightClass="h-32" />
    <div className="flex flex-1 flex-col p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-white group-hover:text-brand transition-colors duration-200">
          <CardTrigger onOpen={onOpen} label={`View details for ${project.title}`}>
            {project.title}
          </CardTrigger>
        </h3>
        <ArrowUpRight
          size={15}
          aria-hidden="true"
          className="mt-0.5 flex-shrink-0 text-gray-400 transition-[color,transform] duration-200 group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </div>
      <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">{project.description}</p>
      <div className="mt-auto pt-1">
        <TechList
          project={project}
          className="bg-brand/10 border border-brand/20"
          limit={CARD_TECH_LIMIT}
        />
      </div>
    </div>
  </article>
);

const ProjectDetail = ({ project }: { project: Project }) => (
  <>
    <ProjectBanner project={project} alt={`${project.title} screenshot`} heightClass="h-56" />
    <div className="px-6 py-5 space-y-5">
      <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-line">
        {project.description}
      </p>
      {project.technologies.length > 0 && (
        <div>
          <h4 className="text-brand text-xs font-semibold mb-3 uppercase tracking-wider font-mono">
            Technologies
          </h4>
          <TechList project={project} className="bg-brand/10 border border-brand/25" />
        </div>
      )}
      <LinkList links={project.links} />
    </div>
  </>
);

export const Projects = ({ projects }: { projects: Project[] }) => {
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState<Project | null>(null);
  const featured = projects.slice(0, FEATURED_PROJECT_LIMIT);

  return (
    <section id="projects" data-reveal className="py-32 px-6" aria-labelledby="projects-heading">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-24">
        <SectionHeading id="projects-heading" number="03">
          Projects
        </SectionHeading>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {featured.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onOpen={() => setActive(project)}
            />
          ))}
        </div>

        <div className="text-center reveal" style={{ animationDelay: '250ms' }}>
          <Button
            onClick={() => setShowAll(true)}
            variant="brand"
            className="px-6 py-2 font-mono"
            aria-label="Show more projects"
          >
            {`> View All Projects (${projects.length})_`}
          </Button>
        </div>
      </div>

      <Modal
        open={showAll && active === null}
        onClose={() => setShowAll(false)}
        size="lg"
        title={
          <>
            <span className="text-brand">{'>'} 03.</span> All Projects
          </>
        }
        closeLabel="Close projects list"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 px-6 py-6">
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
        size="md"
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
