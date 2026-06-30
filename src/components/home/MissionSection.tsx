export default function MissionSection({ missionText }: { missionText: string }) {
  const pillars = [
    { icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082" /></svg>, title: 'Research', desc: 'Rigorous peer-reviewed studies on breath-hold physiology and diving medicine' },
    { icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3" /></svg>, title: 'Collaboration', desc: 'International network of researchers, clinicians, and athletes working together' },
    { icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622" /></svg>, title: 'Safety', desc: 'Evidence-based guidelines making freediving safer for everyone worldwide' },
  ]
  return (
    <section className="py-24 bg-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/[0.02] rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="animate-fade-up">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-[2px] bg-gold" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Our Mission</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary leading-snug mb-6">Advancing the science behind every breath</h2>
            <p className="text-lg text-neutral-500 leading-relaxed">{missionText}</p>
            <div className="mt-8">
              <a href="/science" className="group inline-flex items-center gap-2 text-sm font-medium text-secondary hover:text-ocean transition-colors duration-300">
                View our research
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </a>
            </div>
          </div>
          <div className="space-y-4 animate-fade-up-delay">
            {pillars.map((p, i) => (
              <div key={i} className="group flex items-start gap-5 p-5 rounded-2xl border border-neutral-100 bg-neutral-50/50 hover:bg-white hover:border-secondary/20 hover:shadow-lg hover:shadow-primary/5 transition-all duration-500">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-secondary/10 to-accent/10 flex items-center justify-center text-secondary transition-all duration-500 group-hover:from-secondary group-hover:to-ocean group-hover:text-white group-hover:shadow-lg group-hover:shadow-secondary/20">
                  {p.icon}
                </div>
                <div>
                  <h3 className="font-heading font-bold text-primary text-lg">{p.title}</h3>
                  <p className="mt-1 text-sm text-neutral-500 leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
