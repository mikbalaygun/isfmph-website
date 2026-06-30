import { Link, useLocation } from 'react-router-dom'
import type { NavigationItem } from '../../types'
import { useEffect, useRef } from 'react'

export default function MobileMenu({ isOpen, onClose, navigationItems }: { isOpen: boolean; onClose: () => void; navigationItems: NavigationItem[] }) {
  const location = useLocation()
  const previousPathRef = useRef(location.pathname)

  // Prevent background scrolling when menu is open
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = ''
      return
    }
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Close when route changes
  useEffect(() => {
    if (isOpen && previousPathRef.current !== location.pathname) {
      onClose()
    }
    previousPathRef.current = location.pathname
  }, [isOpen, location.pathname, onClose])

  if (!isOpen) return null

  return (
    <div className="absolute inset-x-0 top-full z-[60] h-[calc(100dvh-4rem)] overflow-hidden md:hidden">
      <div className="relative flex h-full w-full flex-col overflow-y-auto overflow-x-hidden bg-primary-dark/98 px-5 pb-8 pt-8 shadow-2xl shadow-primary/20 backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-secondary/50 to-transparent" />
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col">
          <div className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-secondary">
              Navigation
            </p>
            <div className="mt-3 h-px w-16 bg-secondary/40" />
          </div>

          <nav className="flex w-full flex-col gap-1" aria-label="Mobile navigation">
            {navigationItems.map((item, index) => {
              const active = location.pathname === item.href
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={onClose}
                  className={`group relative flex min-h-16 w-full items-center justify-between rounded-lg px-1 py-3 text-left transition-colors duration-200 ${
                    active
                      ? 'text-white'
                      : 'text-neutral-400 hover:text-neutral-100'
                  }`}
                  style={{ animation: `fadeIn 0.2s ease-out ${index * 0.03}s both` }}
                >
                  {active && (
                    <span className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-secondary" />
                  )}
                  <span className={`min-w-0 truncate pl-5 font-heading text-3xl font-medium tracking-normal transition-colors duration-200 ${active ? 'text-white' : ''}`}>
                    {item.label}
                  </span>
                  <svg className={`ml-4 h-5 w-5 flex-shrink-0 transition-colors duration-200 ${active ? 'text-secondary' : 'text-white/20 group-hover:text-white/40'}`} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </Link>
              )
            })}
          </nav>

          <div className="mt-auto w-full pt-10" style={{ animation: `fadeIn 0.2s ease-out 0.18s both` }}>
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-5 text-left shadow-xl shadow-black/10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-secondary mb-3">
                Membership
              </p>
              <h3 className="text-2xl font-heading font-bold text-white mb-2">
                Join the Society
              </h3>
              <p className="text-sm leading-relaxed text-neutral-300 mb-6">
                Connect with world-leading researchers, physicians, and elite practitioners.
              </p>
              <Link
                to="/membership"
                onClick={onClose}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary transition-colors duration-200 hover:bg-neutral-100"
              >
                Apply for Membership
              </Link>
            </div>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  )
}
