import { Link } from 'react-router-dom'
import type { NewsArticleSummary } from '../../types'
import SectionTitle from '../ui/SectionTitle'
import ScrollReveal from '../ui/ScrollReveal'

export default function NewsPreview({ articles }: { articles: NewsArticleSummary[] }) {
  const [featured, ...rest] = articles
  const hasArticles = articles.length > 0

  return (
    <section className="py-24 bg-white relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-secondary/3 rounded-full blur-3xl" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionTitle title="Latest News" subtitle="Stay updated with the latest developments in freediving science" />
        </ScrollReveal>

        {!hasArticles ? (
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-2xl border border-neutral-100 bg-neutral-50 px-6 py-14 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm shadow-primary/5">
                <svg className="h-7 w-7 text-secondary" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-6a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 8.25v7.5A2.25 2.25 0 0 0 6.75 18h6.75m3-3 3 3m0 0 3-3m-3 3V9" />
                </svg>
              </div>
              <h3 className="font-heading text-2xl font-bold text-primary">No news yet</h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-neutral-500">
                Updates from ISFMPh will appear here once the first article is published.
              </p>
            </div>
          </ScrollReveal>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Featured article — large */}
          {featured && (
            <ScrollReveal className="lg:col-span-3">
              <Link to={`/news/${featured.slug}`} className="group block h-full">
                <article className="relative h-full bg-gradient-to-br from-primary to-primary-light rounded-2xl overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-primary/15 hover:-translate-y-1">
                  <div className="h-1 bg-gradient-to-r from-gold via-gold-light to-gold opacity-80" />
                  <div className="p-8 sm:p-10 flex flex-col justify-between h-full min-h-[320px]">
                    <div>
                      <div className="flex items-center gap-2 mb-5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-xs text-white/80 font-medium">
                          <svg className="w-3 h-3 text-gold" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" /></svg>
                          {new Date(featured.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <h3 className="font-heading font-bold text-2xl sm:text-3xl text-white leading-snug group-hover:text-gold-light transition-colors duration-300">{featured.title}</h3>
                      <p className="mt-4 text-white/60 leading-relaxed line-clamp-3">{featured.excerpt}</p>
                    </div>
                    <div className="mt-8 flex items-center gap-2 text-sm font-medium text-gold group-hover:text-gold-light transition-colors duration-300">
                      Read full article
                      <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                    </div>
                  </div>
                </article>
              </Link>
            </ScrollReveal>
          )}

          {/* Remaining articles — stacked */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {rest.map((a, i) => (
              <ScrollReveal key={a.id} delay={(i + 1) * 120}>
                <Link to={`/news/${a.slug}`} className="group block h-full">
                  <article className="relative h-full bg-neutral-50 rounded-2xl overflow-hidden border border-neutral-100 hover:border-secondary/20 transition-all duration-500 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1">
                    <div className="h-1 bg-gradient-to-r from-secondary via-accent to-secondary opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/5 text-xs text-primary font-medium">
                          <svg className="w-3 h-3 text-secondary" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" /></svg>
                          {new Date(a.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <h3 className="font-heading font-semibold text-lg text-primary leading-snug group-hover:text-ocean transition-colors duration-300">{a.title}</h3>
                      <p className="mt-3 text-sm text-neutral-500 line-clamp-2 leading-relaxed">{a.excerpt}</p>
                      <div className="mt-4 flex items-center gap-2 text-sm font-medium text-secondary opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                        Read more
                        <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                      </div>
                    </div>
                  </article>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
        )}
      </div>
    </section>
  )
}
