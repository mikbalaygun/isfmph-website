import { Link } from 'react-router-dom'
import type { ProjectSummary } from '../../types'

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <Link to={`/science/${project.slug}`} className="group">
      <div className="relative h-full bg-white rounded-2xl border border-neutral-100 overflow-hidden transition-all duration-500 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-secondary/20">
        <div className="h-1 bg-gradient-to-r from-secondary to-ocean" />
        <div className="p-6">
          <h3 className="font-heading font-bold text-primary text-lg leading-snug group-hover:text-ocean transition-colors duration-300">{project.title}</h3>
          <p className="mt-3 text-sm text-neutral-500 line-clamp-3 leading-relaxed">{project.description}</p>
          <div className="mt-5 flex items-center gap-2 text-sm font-medium text-secondary opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
            Learn more
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
          </div>
        </div>
      </div>
    </Link>
  )
}
