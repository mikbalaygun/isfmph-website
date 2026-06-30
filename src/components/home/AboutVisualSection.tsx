

export default function AboutVisualSection() {
    return (
        <section className="py-24 lg:py-32 bg-white relative overflow-hidden">

            {/* Decorative background blurs */}
            <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-secondary/[0.02] rounded-full blur-3xl -translate-y-1/3 translate-x-1/3 pointer-events-none" />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">

                    {/* Left: Text Content */}
                    <div className="animate-fade-up">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-[2px] bg-secondary" />
                            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Who We Are</span>
                        </div>

                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold text-primary leading-[1.15] mb-6">
                            Pioneering the depths of <br className="hidden sm:block" />
                            <span className="text-secondary italic">clinical physiology</span>
                        </h2>

                        <p className="text-lg text-neutral-500 leading-relaxed mb-8">
                            Every physiological boundary crossed in freediving provides invaluable medical insights. We are a dedicated community of clinical researchers, elite athletes, and medical professionals working to decode the human body under extreme underwater conditions.
                        </p>

                        {/* Quick stats/highlights */}
                        <div className="grid grid-cols-2 gap-6 pt-8 border-t border-neutral-100">
                            <div>
                                <div className="text-4xl font-bold text-primary mb-2">10+</div>
                                <div className="text-xs uppercase tracking-wider font-semibold text-neutral-400">Years of Data</div>
                            </div>
                            <div>
                                <div className="text-4xl font-bold text-primary mb-2">Global</div>
                                <div className="text-xs uppercase tracking-wider font-semibold text-neutral-400">Practitioner Network</div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Overlapping Asymmetric Images (Desktop) */}
                    <div className="hidden lg:block relative h-[650px] w-full animate-fade-up-delay">
                        {/* Image 1: Top Right (aida3) */}
                        <div className="absolute top-0 right-0 w-[65%] h-[420px] rounded-[2rem] overflow-hidden shadow-2xl shadow-primary/15 z-10 transition-transform duration-700 hover:-translate-y-2">
                            <img
                                src="/new/aida3.webp"
                                alt="Deep freediving"
                                className="w-full h-full object-cover object-[center_35%]"
                                loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/20 to-transparent opacity-50" />
                        </div>

                        {/* Image 2: Bottom Left (aida6) */}
                        <div className="absolute bottom-0 left-0 w-[55%] h-[380px] rounded-[2rem] overflow-hidden shadow-xl shadow-primary/10 transition-transform duration-700 hover:-translate-y-2">
                            <img
                                src="/new/aida6.webp"
                                alt="Underwater exploration"
                                className="w-full h-full object-cover object-center"
                                loading="lazy"
                            />
                            <div className="absolute inset-0 bg-primary-dark/5" />
                        </div>

                        {/* Decorative Circle linking them */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-[1.5rem] border-white/80 rounded-full shadow-lg z-20 backdrop-blur-sm flex items-center justify-center">
                            <div className="w-16 h-16 rounded-full bg-secondary/10" />
                        </div>
                    </div>

                    {/* Mobile Images: Stacked side by side staggered */}
                    <div className="flex gap-4 lg:hidden h-[350px] sm:h-[450px] animate-fade-up-delay pt-4">
                        <div className="w-1/2 rounded-2xl overflow-hidden shadow-lg h-[85%]">
                            <img src="/new/aida6.webp" className="w-full h-full object-cover object-center" />
                        </div>
                        <div className="w-1/2 rounded-2xl overflow-hidden shadow-lg h-[85%] mt-[15%] relative">
                            <img src="/new/aida3.webp" className="w-full h-full object-cover object-[center_35%]" />
                        </div>
                    </div>

                </div>
            </div>
        </section>
    )
}
