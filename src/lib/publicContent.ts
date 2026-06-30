import {
  mapBoardMemberFull,
  mapBoardMemberSummary,
  mapGuidelineFull,
  mapGuidelineSummary,
  mapMedicineFull,
  mapMedicineSummary,
  mapNewsArticleFull,
  mapNewsArticleSummary,
  mapProjectFull,
  mapProjectSummary,
  type ApiBoardMember,
  type ApiGuideline,
  type ApiMedicine,
  type ApiNewsArticle,
  type ApiProject,
} from './apiMappers'
import { publicApi, type ApiMeta } from './publicApiClient'
import { DEFAULT_SITE_SETTINGS, mapSiteSettings, type ApiSiteSettings } from './siteSettings'
import type {
  BoardMemberFull,
  BoardMemberSummary,
  GuidelineFull,
  GuidelineSummary,
  MedicineFull,
  MedicineSummary,
  MembershipType,
  NewsArticleFull,
  NewsArticleSummary,
  ProjectFull,
  ProjectSummary,
  SiteSettings,
} from '../types'

export async function fetchNews(limit = '10'): Promise<NewsArticleSummary[]> {
  const result = await publicApi.getPaginated<ApiNewsArticle[]>('/api/news', {
    limit,
  })
  return result.data.map(mapNewsArticleSummary)
}

export async function fetchNewsBySlug(slug: string): Promise<NewsArticleFull> {
  const article = await publicApi.get<ApiNewsArticle>(`/api/news/${slug}`)
  return mapNewsArticleFull(article)
}

export async function fetchBoardMembers(): Promise<BoardMemberSummary[]> {
  const members = await publicApi.get<ApiBoardMember[]>('/api/board-members')
  return members.map(mapBoardMemberSummary)
}

export async function fetchBoardMemberBySlug(slug: string): Promise<BoardMemberFull> {
  const member = await publicApi.get<ApiBoardMember>(`/api/board-members/${slug}`)
  return mapBoardMemberFull(member)
}

export async function fetchProjects(): Promise<ProjectSummary[]> {
  const result = await publicApi.getPaginated<ApiProject[]>('/api/projects', {
    limit: '50',
  })
  return result.data.map(mapProjectSummary)
}

export async function fetchProjectBySlug(slug: string): Promise<ProjectFull> {
  const project = await publicApi.get<ApiProject>(`/api/projects/${slug}`)
  return mapProjectFull(project)
}

export async function fetchGuidelines(): Promise<GuidelineSummary[]> {
  const result = await publicApi.getPaginated<ApiGuideline[]>('/api/guidelines', {
    limit: '50',
  })
  return result.data.map(mapGuidelineSummary)
}

export async function fetchGuidelineBySlug(slug: string): Promise<GuidelineFull> {
  const guideline = await publicApi.get<ApiGuideline>(`/api/guidelines/${slug}`)
  return mapGuidelineFull(guideline)
}

export async function fetchMedicine(): Promise<MedicineSummary[]> {
  const result = await publicApi.getPaginated<ApiMedicine[]>('/api/medicine', {
    limit: '50',
  })
  return result.data.map(mapMedicineSummary)
}

export async function fetchMedicineBySlug(slug: string): Promise<MedicineFull> {
  const article = await publicApi.get<ApiMedicine>(`/api/medicine/${slug}`)
  return mapMedicineFull(article)
}

// --- Paginated list fetchers (for public list pages) ---

export interface PaginatedSummaries<T> {
  data: T[]
  meta: ApiMeta
}

// The public list endpoints return { page, limit, total } without totalPages,
// so derive it here from the total count.
function withTotalPages(meta: ApiMeta, limit: number): ApiMeta {
  return {
    ...meta,
    totalPages: Math.max(1, Math.ceil((meta.total ?? 0) / limit)),
  }
}

export async function fetchProjectsPage(
  page: number,
  limit = 10,
): Promise<PaginatedSummaries<ProjectSummary>> {
  const result = await publicApi.getPaginated<ApiProject[]>('/api/projects', {
    page: String(page),
    limit: String(limit),
  })
  return {
    data: result.data.map(mapProjectSummary),
    meta: withTotalPages(result.meta, limit),
  }
}

export async function fetchGuidelinesPage(
  page: number,
  limit = 10,
): Promise<PaginatedSummaries<GuidelineSummary>> {
  const result = await publicApi.getPaginated<ApiGuideline[]>('/api/guidelines', {
    page: String(page),
    limit: String(limit),
  })
  return {
    data: result.data.map(mapGuidelineSummary),
    meta: withTotalPages(result.meta, limit),
  }
}

export async function fetchMedicinePage(
  page: number,
  limit = 10,
): Promise<PaginatedSummaries<MedicineSummary>> {
  const result = await publicApi.getPaginated<ApiMedicine[]>('/api/medicine', {
    page: String(page),
    limit: String(limit),
  })
  return {
    data: result.data.map(mapMedicineSummary),
    meta: withTotalPages(result.meta, limit),
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const settings = await publicApi.get<ApiSiteSettings>('/api/site-settings')
    return mapSiteSettings(settings)
  } catch {
    return DEFAULT_SITE_SETTINGS
  }
}

export async function fetchMembershipTypes(): Promise<MembershipType[]> {
  const settings = await fetchSiteSettings()
  return settings.membershipPlans
}
