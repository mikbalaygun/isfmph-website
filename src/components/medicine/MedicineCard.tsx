import { Link } from 'react-router-dom'
import type { MedicineSummary } from '../../types'

export default function MedicineCard({ article }: { article: MedicineSummary }) {
  return (
    <Link to={`/medicine/${article.slug}`} className="group h-full">
      <div className="relative flex h-full flex-col bg-white rounded-2xl border border-neutral-100 overflow-hidden transition-all duration-500 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-secondary/20">
        <div className="flex flex-1 flex-col p-6">
          <h3 className="font-heading font-bold text-primary leading-snug transition-colors duration-300 group-hover:text-ocean">
            {article.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-neutral-500 line-clamp-3">{article.summary}</p>
          <div className="mt-4 flex items-center gap-2 text-sm font-medium text-secondary opacity-0 transition-all duration-300 translate-y-2 group-hover:translate-y-0 group-hover:opacity-100">
            Read more
            <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>
        </div>
      </div>
    </Link>
  )
}
