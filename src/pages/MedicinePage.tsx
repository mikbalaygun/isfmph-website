import { useEffect, useState } from 'react'
import MedicineCard from '../components/medicine/MedicineCard'
import Pagination from '../components/ui/Pagination'
import ScrollReveal from '../components/ui/ScrollReveal'
import { fetchMedicinePage } from '../lib/publicContent'
import type { MedicineSummary } from '../types'

const PAGE_SIZE = 10

export default function MedicinePage() {
  const [articles, setArticles] = useState<MedicineSummary[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setLoading(true)

    fetchMedicinePage(page, PAGE_SIZE)
      .then((result) => {
        if (!isMounted) return
        setArticles(result.data)
        setTotalPages(result.meta.totalPages)
      })
      .catch(() => {
        if (isMounted) setArticles([])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [page])

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden min-h-[280px] sm:min-h-[360px] flex items-end">
            <img src="/diving-5.webp" alt="" className="absolute inset-0 w-full h-full object-cover" loading="eager" fetchPriority="high" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary/60 to-primary/30" />
            <div className="relative z-10 p-6 sm:p-8 lg:p-16 w-full">
              <span className="text-secondary font-bold text-[11px] tracking-[0.2em] uppercase mb-3 sm:mb-4 block">Clinical Knowledge</span>
              <h1 className="text-2xl sm:text-3xl lg:text-5xl font-heading font-bold text-white leading-[1.15] mb-3 sm:mb-4">Medicine</h1>
              <p className="text-neutral-200 text-base lg:text-lg max-w-xl leading-relaxed">Freediving medicine information, recommendations, and clinical insights for practitioners and athletes.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {loading ? (
          <p className="text-neutral-500">Loading...</p>
        ) : articles.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {articles.map((a, i) => (
                <ScrollReveal key={a.id} delay={i * 80}>
                  <MedicineCard article={a} />
                </ScrollReveal>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </>
        ) : (
          <ScrollReveal>
            <div className="rounded-3xl border border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white px-6 py-20 text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 shadow-sm">
                <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.94 2.28-2.28-2.28" />
                </svg>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                Under Construction
              </span>
              <h3 className="mt-5 font-heading text-2xl font-bold text-primary sm:text-3xl">Medicine resources are being prepared</h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-neutral-500">
                Clinical recommendations and medical documents will be published here soon.
              </p>
            </div>
          </ScrollReveal>
        )}
      </div>
    </div>
  )
}
