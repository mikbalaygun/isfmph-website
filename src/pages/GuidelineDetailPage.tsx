import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import NotFoundPage from './NotFoundPage'
import Breadcrumb from '../components/ui/Breadcrumb'
import { fetchGuidelineBySlug } from '../lib/publicContent'
import type { GuidelineFull } from '../types'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function GuidelineDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [guideline, setGuideline] = useState<GuidelineFull | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    if (!slug) {
      setLoading(false)
      return () => {
        isMounted = false
      }
    }

    fetchGuidelineBySlug(slug)
      .then((data) => {
        if (isMounted) setGuideline(data)
      })
      .catch(() => {
        if (isMounted) setGuideline(null)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [slug])

  if (loading) {
    return <div className="pt-28 pb-24 text-center text-neutral-500">Loading guideline...</div>
  }
  if (!guideline) return <NotFoundPage />

  return (
    <div className="pt-28 pb-24">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Guidelines', href: '/guidelines' }, { label: guideline.title }]} />
        <h1 className="mt-4 text-4xl font-heading font-bold text-primary leading-tight">{guideline.title}</h1>
        <div className="flex items-center gap-2 mt-3">
          <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
          <time className="text-sm text-neutral-400 font-medium">{new Date(guideline.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
        </div>
        <div className="mt-4 h-px bg-gradient-to-r from-secondary/30 via-transparent to-transparent" />

        {guideline.pdf && (
          <a
            href={`${API_BASE}/api/guidelines/${guideline.slug}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 flex items-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition-all duration-300 hover:border-secondary/30 hover:bg-white hover:shadow-md hover:shadow-primary/5"
          >
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-primary">{guideline.pdf.originalName}</span>
              <span className="block text-xs text-neutral-400">PDF · {formatFileSize(guideline.pdf.sizeBytes)}</span>
            </span>
            <span className="flex items-center gap-1.5 text-sm font-medium text-secondary">
              View
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </span>
          </a>
        )}

        <div className="mt-8 prose prose-neutral prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: guideline.content }} />
      </article>
    </div>
  )
}
