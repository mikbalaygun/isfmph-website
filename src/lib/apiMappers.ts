// Maps backend API response shapes to frontend TypeScript types.
// The API returns slightly different field names than the frontend expects.

import type {
  NewsArticleSummary,
  NewsArticleFull,
  BoardMemberSummary,
  BoardMemberFull,
  ProjectSummary,
  ProjectFull,
  ProjectStatus,
  GuidelineSummary,
  GuidelineFull,
  MedicineSummary,
  MedicineFull,
} from '../types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// --- API response shapes (what the backend returns) ---

export interface ApiNewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImagePath?: string | null;
  isPublished: boolean;
  publishedAt?: string | null;
  authorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiBoardMember {
  id: string;
  fullName: string;
  title: string;
  position: string;
  slug: string;
  shortCv: string;
  photoPath?: string | null;
  orcidId?: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProject {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  status: 'ACTIVE' | 'COMPLETED' | 'PLANNED';
  coverImagePath?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  pdf?: { id: string; originalName: string; sizeBytes: number } | null;
}

export interface ApiGuideline {
  id: string;
  title: string;
  slug: string;
  content: string;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  pdf?: { id: string; originalName: string; sizeBytes: number } | null;
}

export interface ApiMedicine {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  pdf?: { id: string; originalName: string; sizeBytes: number } | null;
}

// --- Helpers ---

/**
 * Converts a backend file path to a public URL.
 * If the path starts with '/' or 'http', use it directly.
 * Otherwise treat it as an uploaded file path and build the API URL.
 */
export function buildImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/')) return path;
  // Uploaded file — use the public files endpoint
  return `${BASE_URL}/api/files/${path}`;
}

function lowercaseStatus(status: 'ACTIVE' | 'COMPLETED' | 'PLANNED'): ProjectStatus {
  return status.toLowerCase() as ProjectStatus;
}

// --- Mappers ---

export function mapNewsArticleSummary(api: ApiNewsArticle): NewsArticleSummary {
  return {
    id: api.id,
    title: api.title,
    excerpt: api.excerpt,
    publishedAt: api.publishedAt ?? api.createdAt,
    slug: api.slug,
  };
}

export function mapNewsArticleFull(api: ApiNewsArticle): NewsArticleFull {
  return {
    ...mapNewsArticleSummary(api),
    content: api.content,
    coverImage: buildImageUrl(api.coverImagePath) || undefined,
  };
}

export function mapBoardMemberSummary(api: ApiBoardMember): BoardMemberSummary {
  return {
    id: api.id,
    fullName: api.fullName,
    title: api.title,
    position: api.position,
    photoUrl: buildImageUrl(api.photoPath),
    slug: api.slug,
  };
}

export function mapBoardMemberFull(api: ApiBoardMember): BoardMemberFull {
  return {
    ...mapBoardMemberSummary(api),
    shortCv: api.shortCv,
    orcidId: api.orcidId ?? '',
  };
}

export function mapProjectSummary(api: ApiProject): ProjectSummary {
  return {
    id: api.id,
    title: api.title,
    description: api.description,
    status: lowercaseStatus(api.status),
    slug: api.slug,
  };
}

export function mapProjectFull(api: ApiProject): ProjectFull {
  return {
    ...mapProjectSummary(api),
    content: api.content,
    publishedAt: api.publishedAt ?? api.createdAt,
    pdf: api.pdf ?? null,
  };
}

export function mapGuidelineSummary(api: ApiGuideline): GuidelineSummary {
  return {
    id: api.id,
    title: api.title,
    slug: api.slug,
  };
}

export function mapGuidelineFull(api: ApiGuideline): GuidelineFull {
  return {
    ...mapGuidelineSummary(api),
    content: api.content,
    publishedAt: api.publishedAt ?? api.createdAt,
    pdf: api.pdf ?? null,
  };
}

export function mapMedicineSummary(api: ApiMedicine): MedicineSummary {
  return {
    id: api.id,
    title: api.title,
    summary: api.summary,
    slug: api.slug,
  };
}

export function mapMedicineFull(api: ApiMedicine): MedicineFull {
  return {
    ...mapMedicineSummary(api),
    content: api.content,
    publishedAt: api.publishedAt ?? api.createdAt,
    pdf: api.pdf ?? null,
  };
}
