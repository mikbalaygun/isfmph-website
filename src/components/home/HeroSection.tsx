export default function HeroSection({ aboutText }: { aboutText: string }) {
  return (
    <section className="relative min-h-[100dvh] lg:min-h-screen flex items-center overflow-hidden bg-primary lg:bg-neutral-50">

      {/* Mobile Full-Screen Background Image */}
      <div className="lg:hidden absolute inset-0 z-0">
        <img
          src="/new/aida3.webp"
          alt="Freediving"
          className="w-full h-full object-cover object-[center_35%]"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        {/* Gradients tailored to make white text pop on mobile */}
        <div className="absolute inset-0 bg-primary-dark/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/70 to-transparent" />
      </div>

      {/* Desktop Background decorations */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-secondary/[0.04] rounded-full blur-3xl -translate-y-1/4 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/[0.03] rounded-full blur-3xl translate-y-1/4 -translate-x-1/4" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 w-full pt-28 sm:pt-32 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">

          {/* Left: Text content (Centered on Mobile, Left-aligned on Desktop) */}
          <div className="flex flex-col text-center lg:text-left">
            <div className="animate-fade-up inline-flex items-center justify-center lg:justify-start gap-2.5 mb-6 sm:mb-8">
              <div className="w-8 sm:w-10 h-[2px] bg-secondary" />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Est. 2025</span>
              <div className="w-8 sm:w-10 h-[2px] bg-secondary lg:hidden" />
            </div>

            {/* Mobile: White text | Desktop: Primary Navy text */}
            <h1 className="animate-fade-up text-4xl sm:text-5xl md:text-5xl lg:text-6xl font-heading font-bold text-white lg:text-primary leading-[1.1] tracking-tight">
              International <br />
              Society of{' '}
              <span className="relative inline-block text-secondary lg:text-inherit">
                Freediving
                <svg className="absolute -bottom-1 left-0 w-full h-2 text-secondary/40 lg:text-secondary/30" viewBox="0 0 200 8" preserveAspectRatio="none">
                  <path d="M0 7 Q50 0 100 4 Q150 8 200 1" stroke="currentColor" strokeWidth="2.5" fill="none" />
                </svg>
              </span>{' '}
              <br />
              Medicine &amp; Physiology
            </h1>

            <p className="animate-fade-up-delay mt-6 text-base sm:text-lg text-neutral-200 lg:text-neutral-500 leading-relaxed max-w-lg mx-auto lg:mx-0">
              {aboutText}
            </p>

            <div className="animate-fade-up-delay mt-10 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              {/* Primary Button */}
              <a href="#objectives" className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-primary text-white text-sm font-medium rounded-xl shadow-lg shadow-primary/30 lg:shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 border border-primary-light/20 lg:border-none">
                Explore Our Work
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </a>
              {/* Secondary Button - Glassy on mobile, clean bordered on desktop */}
              <a href="/membership" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-white lg:text-primary text-sm font-medium rounded-xl border border-white/30 lg:border-2 lg:border-primary/15 hover:bg-white/10 lg:hover:border-primary/30 lg:hover:bg-primary/5 transition-all duration-300 backdrop-blur-sm lg:backdrop-blur-none">
                Become a Member
              </a>
            </div>


          </div>

          {/* Right: Single Clean Portrait Image - Desktop ONLY */}
          <div className="hidden lg:block animate-fade-up-delay relative">
            <div className="relative w-[90%] ml-auto h-[560px] rounded-3xl overflow-hidden shadow-2xl shadow-primary/15 group">
              <img
                src="/new/aida3.webp"
                alt="Freediving Medicine"
                className="absolute inset-0 w-full h-full object-cover object-[center_30%] group-hover:scale-105 transition-transform duration-1000 ease-out"
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <div className="absolute -top-6 right-8 w-24 h-24 bg-secondary/10 rounded-full blur-xl -z-10" />
            <div className="absolute -bottom-6 right-1/3 w-32 h-32 bg-accent/10 rounded-full blur-2xl -z-10" />
          </div>

        </div>
      </div>

      <div className="hidden lg:block absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent" />
    </section>
  )
}
