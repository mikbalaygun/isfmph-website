import { useEffect, useState } from 'react'
import SectionTitle from '../components/ui/SectionTitle'
import PolicyContent from '../components/ui/PolicyContent'
import { fetchSiteSettings } from '../lib/publicContent'
import { DEFAULT_SITE_SETTINGS } from '../lib/siteSettings'

export default function CookiePolicyPage() {
  const [content, setContent] = useState(DEFAULT_SITE_SETTINGS.cookiePolicyContent)

  useEffect(() => {
    let isMounted = true

    fetchSiteSettings()
      .then((settings) => {
        if (isMounted) setContent(settings.cookiePolicyContent)
      })
      .catch(() => {
        if (isMounted) setContent(DEFAULT_SITE_SETTINGS.cookiePolicyContent)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="pt-28 pb-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionTitle title="Cookie Policy" />
        <PolicyContent content={content} />
      </div>
    </div>
  )
}
