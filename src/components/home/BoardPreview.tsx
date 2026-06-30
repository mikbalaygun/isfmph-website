import { Link } from 'react-router-dom'
import ScrollReveal from '../ui/ScrollReveal'

export default function BoardPreview() {
  return (
    <section className="relative overflow-hidden">
      {/* Full-width background image */}
      <div className="absolute inset-0">
        <img
          src="/new/aida10.webp"
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/40" />
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 sm:py-36 lg:py-44">
        <div className="max-w-xl">
          <ScrollReveal direction="up">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-[2px] bg-gold" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Leadership</span>
            </div>

            <h2 className="text-4xl md:text-5xl font-heading font-bold text-white leading-tight">
              Meet Our Board
            </h2>

            <p className="mt-5 text-white/70 text-lg leading-relaxed max-w-md">
              World-leading researchers, physicians, and practitioners from multiple countries driving the future of freediving medicine and physiology.
            </p>

            <div className="mt-10">
              <Link
                to="/board"
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-white text-primary font-medium text-sm rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
              >
                View All Members
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
