import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import NotFoundPage from './NotFoundPage'
import Breadcrumb from '../components/ui/Breadcrumb'
import { fetchNewsBySlug } from '../lib/publicContent'
import type { NewsArticleFull } from '../types'

export default function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [article, setArticle] = useState<NewsArticleFull | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    if (!slug) {
      setLoading(false)
      return () => {
        isMounted = false
      }
    }

    fetchNewsBySlug(slug)
      .then((data) => {
        if (isMounted) setArticle(data)
      })
      .catch(() => {
        if (isMounted) setArticle(null)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [slug])

  if (loading) {
    return <div className="pt-28 pb-24 text-center text-neutral-500">Loading article...</div>
  }
  if (!article) return <NotFoundPage />

  return (
    <div className="pt-28 pb-24">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: article.title }]} />
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
          <time className="text-sm text-neutral-400 font-medium">{new Date(article.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-primary leading-tight">{article.title}</h1>
        <p className="mt-5 text-xl text-neutral-500 leading-relaxed">{article.excerpt}</p>
        <div className="mt-4 h-px bg-gradient-to-r from-secondary/30 via-transparent to-transparent" />
        <div className="mt-8 prose prose-neutral prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: article.content }} />
      </article>
    </div>
  )
}
