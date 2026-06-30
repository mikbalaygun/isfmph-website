import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCookiePreferences, saveCookiePreferences } from '../../lib/cookiePreferences'

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(() => !getCookiePreferences())

  function accept() { saveCookiePreferences({ essential: true, analytics: true, marketing: true }); setVisible(false) }
  function reject() { saveCookiePreferences({ essential: true, analytics: false, marketing: false }); setVisible(false) }

  if (!visible) return null
  return (
    <div className="fixed bottom-0 inset-x-0 z-50 p-4" role="dialog" aria-label="Cookie consent">
      <div className="max-w-4xl mx-auto bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl shadow-primary/10 border border-neutral-200/50 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1">
          <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center mt-0.5">
            <svg className="w-4 h-4 text-secondary" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
          </div>
          <p className="text-sm text-neutral-600">We use cookies to enhance your experience. <Link to="/cookies" className="text-secondary hover:underline font-medium">Learn more</Link></p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button onClick={reject} className="px-5 py-2.5 text-sm font-medium text-neutral-600 hover:text-primary bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all duration-300">
            Reject Optional
          </button>
          <button onClick={accept} className="px-5 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary-light rounded-xl shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5">
            Accept All
          </button>
        </div>
      </div>
    </div>
  )
}
