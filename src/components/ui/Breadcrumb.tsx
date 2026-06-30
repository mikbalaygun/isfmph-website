import { Link } from 'react-router-dom'

interface BreadcrumbItem {
  label: string
  href?: string
}

export default function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8 min-w-0 overflow-hidden">
      <ol className="flex min-w-0 items-center gap-2 text-sm whitespace-nowrap">
        <li className="flex-shrink-0">
          <Link to="/" className="text-neutral-400 hover:text-secondary transition-colors duration-300">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>
          </Link>
        </li>
        {items.map((item, i) => {
          const isLast = i === items.length - 1

          return (
          <li key={i} className={`flex min-w-0 items-center gap-2 ${isLast ? 'flex-1' : 'flex-shrink-0'}`}>
            <svg className="w-3.5 h-3.5 flex-shrink-0 text-neutral-300" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
            {item.href ? (
              <Link to={item.href} className="truncate text-neutral-400 hover:text-secondary transition-colors duration-300" title={item.label}>{item.label}</Link>
            ) : (
              <span className="truncate text-neutral-600 font-medium" title={item.label}>{item.label}</span>
            )}
          </li>
          )
        })}
      </ol>
    </nav>
  )
}
