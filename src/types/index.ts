// --- News ---
export interface NewsArticleSummary {
  id: string
  title: string
  excerpt: string
  publishedAt: string
  slug: string
}

export interface NewsArticleFull extends NewsArticleSummary {
  content: string
  coverImage?: string
}

// --- Board ---
export interface BoardMemberSummary {
  id: string
  fullName: string
  title: string
  position: string
  photoUrl: string
  slug: string
}

export interface BoardMemberFull extends BoardMemberSummary {
  shortCv: string
  orcidId: string
}

// --- Science / Projects ---
export type ProjectStatus = 'active' | 'completed' | 'planned'

export interface ProjectSummary {
  id: string
  title: string
  description: string
  status: ProjectStatus
  slug: string
}

export interface ProjectFull extends ProjectSummary {
  content: string
  publishedAt: string
  pdf: GuidelinePdf | null
}

// --- Medicine / Guidelines ---
export interface GuidelineSummary {
  id: string
  title: string
  slug: string
}

export interface GuidelinePdf {
  id: string
  originalName: string
  sizeBytes: number
}

export interface GuidelineFull extends GuidelineSummary {
  content: string
  publishedAt: string
  pdf: GuidelinePdf | null
}

export interface MedicineSummary {
  id: string
  title: string
  summary: string
  slug: string
}

export interface MedicineFull extends MedicineSummary {
  content: string
  publishedAt: string
  pdf: GuidelinePdf | null
}

// --- Membership ---
export type MembershipSlug = 'full' | 'undergraduate' | 'corporate' | 'honorary'

export interface MembershipType {
  name: string
  slug: MembershipSlug
  fee: number | null
  currency: 'EUR'
  benefits: string[]
  isPopular?: boolean
}

export interface ApplicationFormData {
  fullName: string
  email: string
  institution: string
  membershipType: MembershipSlug
  supportingDocuments: File[]
  gdprConsent: boolean
}

// --- Navigation ---
export interface NavigationItem {
  label: string
  href: string
  visible: boolean
}

// --- Layout ---
export type SocialPlatform = 'linkedin' | 'x' | 'youtube' | 'facebook' | 'instagram'

export interface SocialLink {
  platform: SocialPlatform
  url: string
  ariaLabel: string
}

export interface PartnerLogo {
  name: string
  imageUrl: string
  websiteUrl: string
}

export interface SiteSettings {
  membershipProgramsSubtitle: string
  contactTitle: string
  contactEmail: string
  partnersTitle: string
  privacyPolicyContent: string
  cookiePolicyContent: string
  socialLinks: SocialLink[]
  membershipPlans: MembershipType[]
  partnerLogos: PartnerLogo[]
  updatedAt?: string
}

// --- GDPR ---
export interface CookiePreferences {
  essential: true
  analytics: boolean
  marketing: boolean
}
