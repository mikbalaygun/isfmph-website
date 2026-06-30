import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import ScrollToTop from './ScrollToTop'
import PageTransition from '../ui/PageTransition'
import { getNavigationItems } from '../../lib/navigation'
import { useScrollToTopOnNavigate } from '../../lib/useScrollToTopOnNavigate'
import { fetchGuidelines, fetchSiteSettings } from '../../lib/publicContent'
import type { SiteSettings } from '../../types'
import { DEFAULT_SITE_SETTINGS } from '../../lib/siteSettings'

export default function PageLayout() {
  const [guidelinesCount, setGuidelinesCount] = useState(0)
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)
  const navigationItems = getNavigationItems(guidelinesCount)
  useScrollToTopOnNavigate()

  useEffect(() => {
    let isMounted = true

    fetchGuidelines()
      .then((guidelines) => {
        if (isMounted) setGuidelinesCount(guidelines.length)
      })
      .catch(() => {
        if (isMounted) setGuidelinesCount(0)
      })

    fetchSiteSettings()
      .then((data) => {
        if (isMounted) setSettings(data)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50">
      <Header navigationItems={navigationItems} />
      <main className="flex-1"><PageTransition><Outlet /></PageTransition></main>
      <Footer
        contactEmail={settings.contactEmail}
        socialLinks={settings.socialLinks}
        partnersTitle={settings.partnersTitle}
        partnerLogos={settings.partnerLogos}
      />
      <ScrollToTop />
    </div>
  )
}
