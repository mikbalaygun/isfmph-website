import { useEffect, useState } from 'react'
import MembershipTypeCard from '../components/membership/MembershipTypeCard'
import ApplicationForm from '../components/membership/ApplicationForm'
import SectionTitle from '../components/ui/SectionTitle'
import ScrollReveal from '../components/ui/ScrollReveal'
import { fetchMembershipTypes } from '../lib/publicContent'
import type { MembershipType } from '../types'

export default function MembershipPage() {
  const [types, setTypes] = useState<MembershipType[]>([])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    let isMounted = true

    fetchMembershipTypes()
      .then((plans) => {
        if (isMounted) setTypes(plans)
      })
      .catch(() => {
        if (isMounted) setTypes([])
      })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="pt-20">
      {/* Hero Section - matching reference design */}
      <section className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative bg-neutral-100 rounded-3xl overflow-hidden md:min-h-[420px] flex">
            {/* Left: Content */}
            <div className="relative z-10 flex-1 flex flex-col justify-center p-6 sm:p-12 lg:p-16 md:max-w-2xl">
              <span className="text-secondary font-bold text-[11px] tracking-[0.2em] uppercase mb-4 sm:mb-5 block">Official Society</span>
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-heading font-bold text-primary leading-[1.15] mb-4 sm:mb-5">
                Join the Global Authority in{' '}
                <span className="text-secondary">Freediving Medicine &amp; Physiology</span>
              </h1>
              <p className="text-neutral-500 text-sm sm:text-base lg:text-lg mb-6 sm:mb-8 max-w-lg leading-relaxed">
                Advancing the science of human physiology and medicine in the underwater environment. Connect with world-leading researchers, physicians, and elite practitioners.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a href="#tiers" className="inline-flex items-center justify-center px-5 sm:px-7 py-2.5 sm:py-3 text-sm font-semibold text-white bg-primary rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
                  View Membership Tiers
                </a>
                <a href="#apply" className="inline-flex items-center justify-center px-5 sm:px-7 py-2.5 sm:py-3 text-sm font-semibold text-primary bg-white border border-neutral-200 rounded-lg hover:border-primary/20 hover:shadow-md transition-all duration-300">
                  Start Application
                </a>
              </div>
            </div>

            {/* Right: Image with diagonal clip - hidden on mobile */}
            <div className="hidden md:block absolute top-0 right-0 w-[45%] h-full" style={{ clipPath: 'polygon(12% 0%, 100% 0%, 100% 100%, 0% 100%)' }}>
              <img src="/new/aida4.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-center" loading="eager" fetchPriority="high" />
            </div>

            {/* Mobile: Subtle background image */}
            <div className="md:hidden absolute inset-0 opacity-10">
              <img src="/new/aida4.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-center" />
            </div>
          </div>
        </div>
      </section>

      {/* Membership Tiers */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20" id="tiers">
        <SectionTitle title="Choose Your Tier" subtitle="Tailored membership programs for every stage of your professional journey" />
        {types.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {types.map((t, i) => (
              <ScrollReveal key={t.slug} delay={i * 100}>
                <MembershipTypeCard type={t} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <p className="text-center text-neutral-500">Membership plans are loading...</p>
        )}
      </div>

      {/* Application Form */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-24" id="apply">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-8 h-[2px] bg-secondary" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Apply Now</span>
            <div className="w-8 h-[2px] bg-secondary" />
          </div>
          <h3 className="text-3xl font-heading font-bold text-primary">Membership Application</h3>
          <p className="mt-3 text-neutral-500">Complete the form below to apply. The board reviews applications quarterly.</p>
        </div>
        <div className="bg-white rounded-2xl border border-neutral-100 shadow-lg shadow-primary/5 p-8">
          <ApplicationForm membershipTypes={types} />
        </div>
      </div>
    </div>
  )
}
