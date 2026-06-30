import { news, boardMembers, projects, guidelines, membershipTypes, socialLinks } from './mockData'
import type { NewsArticleSummary, NewsArticleFull, BoardMemberSummary, BoardMemberFull, ProjectSummary, ProjectFull, GuidelineSummary, GuidelineFull, MembershipType, SocialLink } from '../types'

export function getNews(): NewsArticleSummary[] {
  return [...news]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .map(({ id, title, excerpt, publishedAt, slug }) => ({ id, title, excerpt, publishedAt, slug }))
}
export function getNewsBySlug(slug: string): NewsArticleFull | null {
  return news.find((n) => n.slug === slug) ?? null
}
export function getBoardMembers(): BoardMemberSummary[] {
  return boardMembers.map(({ id, fullName, title, position, photoUrl, slug }) => ({ id, fullName, title, position, photoUrl, slug }))
}
export function getBoardMemberBySlug(slug: string): BoardMemberFull | null {
  return boardMembers.find((m) => m.slug === slug) ?? null
}
export function getProjects(): ProjectSummary[] {
  return projects.map(({ id, title, description, status, slug }) => ({ id, title, description, status, slug }))
}
export function getProjectBySlug(slug: string): ProjectFull | null {
  return projects.find((p) => p.slug === slug) ?? null
}
export function getGuidelines(): GuidelineSummary[] {
  return guidelines.map(({ id, title, slug }) => ({ id, title, slug }))
}
export function getGuidelineBySlug(slug: string): GuidelineFull | null {
  return guidelines.find((g) => g.slug === slug) ?? null
}
export function getGuidelinesCount(): number {
  return guidelines.length
}
export function getMembershipTypes(): MembershipType[] {
  return membershipTypes
}
export function getSocialLinks(): SocialLink[] {
  return socialLinks
}
