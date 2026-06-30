import { useEffect, useState } from 'react'
import ProjectCard from '../components/science/ProjectCard'
import Pagination from '../components/ui/Pagination'
import ScrollReveal from '../components/ui/ScrollReveal'
import { fetchProjectsPage } from '../lib/publicContent'
import type { ProjectSummary } from '../types'

const PAGE_SIZE = 10

export default function SciencePage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setLoading(true)

    fetchProjectsPage(page, PAGE_SIZE)
      .then((result) => {
        if (!isMounted) return
        setProjects(result.data)
        setTotalPages(result.meta.totalPages)
      })
      .catch(() => {
        if (isMounted) setProjects([])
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
      {/* Hero Section - full image background */}
      <section className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden min-h-[280px] sm:min-h-[360px] flex items-end">
            <img src="/diving-5.webp" alt="" className="absolute inset-0 w-full h-full object-cover" loading="eager" fetchPriority="high" />
            {/* Dark overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary/60 to-primary/30" />

            {/* Content */}
            <div className="relative z-10 p-6 sm:p-8 lg:p-16 w-full">
              <span className="text-secondary font-bold text-[11px] tracking-[0.2em] uppercase mb-3 sm:mb-4 block">Institutional Portal</span>
              <h1 className="text-2xl sm:text-3xl lg:text-5xl font-heading font-bold text-white leading-[1.15] mb-3 sm:mb-4">
                Science &amp; Research
              </h1>
              <p className="text-neutral-200 text-base lg:text-lg max-w-xl leading-relaxed">
                Advancing the safety and physiological understanding of human breath-hold diving through rigorous international collaboration and peer-reviewed protocols.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Research Projects */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <p className="text-neutral-600 leading-relaxed max-w-3xl mb-12 text-lg">
          ISFMPh is committed to advancing scientific knowledge in freediving medicine and physiology through rigorous, peer-reviewed research.
        </p>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-8 h-[2px] bg-secondary" />
          <h3 className="text-xs font-semibold text-secondary uppercase tracking-[0.15em]">Research Projects</h3>
        </div>
        {loading ? (
          <p className="text-neutral-500">Loading projects...</p>
        ) : projects.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((p, i) => (
                <ScrollReveal key={p.id} delay={i * 100}>
                  <ProjectCard project={p} />
                </ScrollReveal>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </>
        ) : (
          <p className="text-neutral-500">Research projects will be announced soon.</p>
        )}
      </div>
    </div>
  )
}
