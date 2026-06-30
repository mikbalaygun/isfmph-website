import { Link } from 'react-router-dom'
import type { GuidelineSummary } from '../../types'

export default function GuidelineCard({ guideline }: { guideline: GuidelineSummary }) {
  return (
    <Link to={`/guidelines/${guideline.slug}`} className="group">
      <div className="relative h-full bg-white rounded-2xl border border-neutral-100 overflow-hidden transition-all duration-500 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-secondary/20">
        <div className="p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.94 2.28-2.28-2.28" />
            </svg>
            Under Construction
          </span>
          <h3 className="mt-3 font-heading font-bold text-primary leading-snug group-hover:text-ocean transition-colors duration-300">{guideline.title}</h3>
          <div className="mt-4 flex items-center gap-2 text-sm font-medium text-secondary opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
            Read more
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>
        </div>
      </div>
    </Link>
  )
}
