import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { NavigationItem } from '../../types'
import MobileMenu from './MobileMenu'

export default function Header({ navigationItems }: { navigationItems: NavigationItem[] }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const visibleItems = navigationItems.filter((i) => i.visible)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
      scrolled
        ? 'bg-white/90 backdrop-blur-xl shadow-lg shadow-primary/5 border-b border-neutral-100'
        : 'bg-neutral-50'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between transition-all duration-500 ${scrolled ? 'h-16' : 'h-20'}`}>
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/isfmph-logo.webp"
              alt="ISFMPh"
              className={`rounded-xl object-contain transition-all duration-500 group-hover:scale-105 ${scrolled ? 'w-9 h-9' : 'w-11 h-11'}`}
            />
            <div className="hidden sm:flex flex-col">
              <span className="font-heading font-bold text-lg leading-none text-primary">ISFMPh</span>
              <span className={`text-[10px] tracking-[0.12em] uppercase text-neutral-400 mt-0.5 transition-all duration-500 ${scrolled ? 'opacity-0 h-0 mt-0' : 'opacity-100'}`}>Freediving Medicine</span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {visibleItems.map((item) => {
              const active = location.pathname === item.href
              return (
                <Link key={item.href} to={item.href}
                  className={`relative px-4 py-2 text-sm font-medium transition-all duration-300 ${
                    active
                      ? 'text-primary'
                      : 'text-neutral-500 hover:text-primary'
                  }`}>
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-[2px] bg-secondary rounded-full" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* CTA + Mobile toggle */}
          <div className="flex items-center gap-3">
            <Link to="/membership" className="hidden md:inline-flex items-center px-5 py-2 text-sm font-semibold text-white bg-primary rounded-lg shadow-md shadow-primary/20 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
              Join Us
            </Link>
            <button
              className={`md:hidden inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${
                mobileOpen
                  ? 'border-primary/15 bg-primary text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
              onClick={() => setMobileOpen((current) => !current)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              <span>Menu</span>
              <svg className={`w-4 h-4 transition-transform duration-300 ${mobileOpen ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                {mobileOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 7.5h16.5M3.75 12h16.5m-16.5 4.5h16.5" />}
              </svg>
            </button>
          </div>
        </div>
      </div>
      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} navigationItems={visibleItems} />
    </header>
  )
}
