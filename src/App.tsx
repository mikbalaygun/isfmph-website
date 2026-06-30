import './i18n'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import PageLayout from './components/layout/PageLayout'
import AppLoadingScreen from './components/layout/AppLoadingScreen'
import NotFoundPage from './pages/NotFoundPage'
import HomePage from './pages/HomePage'
import NewsDetailPage from './pages/NewsDetailPage'
import BoardPage from './pages/BoardPage'
import BoardMemberPage from './pages/BoardMemberPage'
import SciencePage from './pages/SciencePage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import MedicinePage from './pages/MedicinePage'
import MedicineDetailPage from './pages/MedicineDetailPage'
import GuidelinesPage from './pages/GuidelinesPage'
import GuidelineDetailPage from './pages/GuidelineDetailPage'
import MembershipPage from './pages/MembershipPage'
import PrivacyPage from './pages/PrivacyPage'
import CookiePolicyPage from './pages/CookiePolicyPage'
import CookieConsentBanner from './components/gdpr/CookieConsentBanner'

// Admin panel (incl. the rich-text editor) is code-split so public visitors don't load it.
const AdminRoutes = lazy(() =>
  import('./admin/AdminRoutes').then((m) => ({ default: m.AdminRoutes })),
)

const CRITICAL_ASSETS = [
  '/isfmph-logo.webp',
  '/new/aida3.webp',
  '/new/aida5.webp',
  '/diving-5.webp',
  '/new/aida4.webp',
] as const

const REQUIRED_FONTS = [
  '400 1em Inter',
  '700 1em Inter',
  '400 1em "Playfair Display"',
  '700 1em "Playfair Display"',
] as const

function loadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve()
    image.onerror = () => resolve()
    image.src = src
  })
}

function withTimeout(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const timeout = window.setTimeout(resolve, timeoutMs)

    promise.finally(() => {
      window.clearTimeout(timeout)
      resolve()
    })
  })
}

function loadFonts(): Promise<void> {
  if (!('fonts' in document)) return Promise.resolve()

  const fontLoads = REQUIRED_FONTS.map((font) =>
    document.fonts.load(font).catch(() => undefined),
  )

  return withTimeout(
    Promise.all([...fontLoads, document.fonts.ready]).then(() => undefined),
    2500,
  )
}

export default function App() {
  const [isPreparing, setIsPreparing] = useState(true)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadFonts(),
      ...CRITICAL_ASSETS.map((src) => loadImage(src)),
    ]).finally(() => {
      if (isMounted) setIsPreparing(false)
    })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <BrowserRouter>
      {isPreparing && <AppLoadingScreen />}
      <Routes>
        {/* Public site routes */}
        <Route element={<PageLayout />}>
          <Route index element={<HomePage />} />
          <Route path="news/:slug" element={<NewsDetailPage />} />
          <Route path="board" element={<BoardPage />} />
          <Route path="board/:slug" element={<BoardMemberPage />} />
          <Route path="science" element={<SciencePage />} />
          <Route path="science/:slug" element={<ProjectDetailPage />} />
          <Route path="medicine" element={<MedicinePage />} />
          <Route path="medicine/:slug" element={<MedicineDetailPage />} />
          <Route path="guidelines" element={<GuidelinesPage />} />
          <Route path="guidelines/:slug" element={<GuidelineDetailPage />} />
          <Route path="membership" element={<MembershipPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="cookies" element={<CookiePolicyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admin routes — single AuthProvider wrapping all admin paths */}
        <Route
          path="admin/*"
          element={
            <Suspense fallback={null}>
              <AdminRoutes />
            </Suspense>
          }
        />
      </Routes>
      <CookieConsentBanner />
    </BrowserRouter>
  )
}
