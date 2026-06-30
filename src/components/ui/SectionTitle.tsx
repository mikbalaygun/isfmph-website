export default function SectionTitle({ title, subtitle, light }: { title: string; subtitle?: string; light?: boolean }) {
  return (
    <div className="mb-12 animate-fade-up">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-12 h-[2px] ${light ? 'bg-white/40' : 'bg-secondary'}`} />
        <span className={`text-xs font-semibold uppercase tracking-[0.2em] ${light ? 'text-white/60' : 'text-secondary'}`}>ISFMPh</span>
      </div>
      <h2 className={`text-4xl md:text-5xl font-heading font-bold leading-tight ${light ? 'text-white' : 'text-primary'}`}>{title}</h2>
      {subtitle && <p className={`mt-3 text-lg max-w-2xl ${light ? 'text-white/70' : 'text-neutral-500'}`}>{subtitle}</p>}
    </div>
  )
}
