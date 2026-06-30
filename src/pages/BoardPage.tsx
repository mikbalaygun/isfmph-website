import { useEffect, useState } from 'react'
import BoardMemberCard from '../components/board/BoardMemberCard'
import ScrollReveal from '../components/ui/ScrollReveal'
import { fetchBoardMembers } from '../lib/publicContent'
import type { BoardMemberSummary } from '../types'

export default function BoardPage() {
  const [members, setMembers] = useState<BoardMemberSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    fetchBoardMembers()
      .then((data) => {
        if (isMounted) setMembers(data)
      })
      .catch(() => {
        if (isMounted) setMembers([])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden min-h-[280px] sm:min-h-[360px] flex items-end">
            <img src="/new/aida5.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-[center_30%]" loading="eager" fetchPriority="high" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary/60 to-primary/30" />
            <div className="relative z-10 p-6 sm:p-8 lg:p-16 w-full">
              <span className="text-secondary font-bold text-[11px] tracking-[0.2em] uppercase mb-3 sm:mb-4 block">Leadership</span>
              <h1 className="text-2xl sm:text-3xl lg:text-5xl font-heading font-bold text-white leading-[1.15] mb-3 sm:mb-4">Board of Directors</h1>
              <p className="text-neutral-200 text-base lg:text-lg max-w-xl leading-relaxed">Meet the leadership team driving ISFMPh's mission forward in freediving medicine and physiology research.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {loading ? (
          <p className="text-neutral-500">Loading board members...</p>
        ) : members.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {members.map((m, i) => (
              <ScrollReveal key={m.id} delay={i * 80}>
                <BoardMemberCard member={m} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <p className="text-neutral-500">Board members will be announced soon.</p>
        )}
      </div>
    </div>
  )
}
