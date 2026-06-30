interface CardProps { children: React.ReactNode; className?: string; onClick?: () => void; hoverable?: boolean }
export default function Card({ children, className = '', onClick, hoverable = false }: CardProps) {
  return (
    <div className={`bg-white rounded-2xl border border-neutral-100 overflow-hidden transition-all duration-500 ${hoverable ? 'hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-secondary/20 cursor-pointer' : 'shadow-sm'} ${className}`}
      onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}>
      {children}
    </div>
  )
}
