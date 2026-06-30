export default function JoinUsSection() {
    return (
        <section className="py-24 bg-white relative overflow-hidden border-t border-neutral-100">

            {/* Subtle blend-in background element matching the rest of the site */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-secondary/[0.02] rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">

                    {/* Left Text Content (matching MissionSection style) */}
                    <div className="animate-fade-up">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-[2px] bg-secondary" />
                            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Membership</span>
                        </div>

                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold text-primary leading-snug mb-6">
                            Become part of the global network
                        </h2>

                        <p className="text-lg text-neutral-500 leading-relaxed mb-10">
                            Join clinical researchers, elite athletes, and medical professionals dedicated to advancing the science of freediving medicine and physiology.
                        </p>

                        <a href="/membership" className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-primary text-white text-sm font-medium rounded-xl shadow-lg shadow-primary/10 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
                            Apply for Membership
                            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                        </a>
                    </div>

                    {/* Right Images (Clean, minimal clinical style matching the site) */}
                    <div className="animate-fade-up-delay lg:justify-end flex gap-4 sm:gap-6 w-full">

                        {/* Left Image */}
                        <div className="w-1/2 max-w-[300px]">
                            <img
                                src="/new/aida6.webp"
                                alt="Underwater Focus"
                                className="w-full aspect-[4/5] object-cover object-center rounded-2xl shadow-sm border border-neutral-100"
                            />
                        </div>

                        {/* Right Image (staggered downwards naturally) */}
                        <div className="w-1/2 max-w-[300px] mt-12 sm:mt-16">
                            <img
                                src="/new/aida2.webp"
                                alt="Deep Freediving"
                                className="w-full aspect-[4/5] object-cover object-[center_35%] rounded-2xl shadow-sm border border-neutral-100"
                            />
                        </div>

                    </div>

                </div>
            </div>
        </section>
    )
}
