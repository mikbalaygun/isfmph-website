import type { MembershipType } from '../../types'

export default function MembershipTypeCard({ type, selected, onSelect }: { type: MembershipType; selected?: boolean; onSelect?: () => void }) {
  const isPopular = type.slug === 'full'
  return (
    <div className={`relative h-full bg-white rounded-2xl border overflow-hidden transition-all duration-500 hover:shadow-xl hover:-translate-y-1 ${
      selected ? 'border-secondary shadow-lg shadow-secondary/10' : isPopular ? 'border-secondary/30 shadow-lg shadow-primary/5' : 'border-neutral-100 hover:border-secondary/20'
    } ${onSelect ? 'cursor-pointer' : ''}`}
      onClick={onSelect} role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined}
      onKeyDown={onSelect ? (e) => e.key === 'Enter' && onSelect() : undefined}>
      {isPopular && <div className="absolute top-0 right-0"><div className="bg-gradient-to-r from-secondary to-ocean text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl animate-pulse-slow">Popular</div></div>}
      <div className="p-6">
        <h3 className="font-heading font-bold text-primary text-xl">{type.name}</h3>
        <div className="mt-4 mb-6">
          {type.fee !== null ? (
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold bg-gradient-to-r from-primary to-ocean bg-clip-text text-transparent">€{type.fee}</span>
              <span className="text-sm text-neutral-400">/year</span>
            </div>
          ) : <span className="text-lg font-medium text-gold italic">By invitation</span>}
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent mb-6" />
        <ul className="space-y-3">
          {type.benefits.map((b, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-neutral-600">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-success/10 flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-success" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>{b}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
