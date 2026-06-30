const vs: Record<string, string> = {
  active: 'bg-success/10 text-success border border-success/20',
  completed: 'bg-secondary/10 text-secondary border border-secondary/20',
  planned: 'bg-accent/10 text-accent border border-accent/20',
  default: 'bg-neutral-100 text-neutral-600 border border-neutral-200',
}
export default function Badge({ variant = 'default', children }: { variant?: 'active' | 'completed' | 'planned' | 'default'; children: React.ReactNode }) {
  return <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${vs[variant]}`}>{children}</span>
}
