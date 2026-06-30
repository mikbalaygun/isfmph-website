import type { MembershipType, PartnerLogo, SiteSettings, SocialLink } from '../types';
import { buildImageUrl } from './apiMappers';

export interface ApiSiteSettingsPartner {
  id: string;
  name: string;
  websiteUrl: string;
  imagePath: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSiteSettingsSocialLink {
  platform: SocialLink['platform'];
  url: string;
  ariaLabel: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSiteSettingsMembershipPlan {
  key: string;
  slug: MembershipType['slug'];
  name: string;
  fee: number | null;
  currency: MembershipType['currency'];
  benefits: string[];
  displayOrder: number;
  isPopular: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSiteSettings {
  membershipProgramsSubtitle: string;
  contactTitle: string;
  contactEmail: string;
  partnersTitle: string;
  privacyPolicyContent: string;
  cookiePolicyContent: string;
  partners: ApiSiteSettingsPartner[];
  socialLinks: ApiSiteSettingsSocialLink[];
  membershipPlans: ApiSiteSettingsMembershipPlan[];
  updatedAt: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  membershipProgramsSubtitle:
    'Tailored membership programs for every stage of your professional journey',
  contactTitle: 'Contact',
  contactEmail: 'info@isfmph.org',
  partnersTitle: 'Partners',
  privacyPolicyContent: `ISFMPh is committed to protecting the personal data of members, applicants, visitors, and correspondents.

This website may collect personal data when you submit a membership application, contact the Society, or interact with protected administrative services. This may include your name, contact details, institutional affiliation, membership type, professional interests, supporter information, uploaded documents, application status, and technical information required to operate the website.

Personal data is processed for the purposes of reviewing membership applications, communicating with applicants and members, administering Society activities, maintaining website security, and complying with applicable legal or administrative obligations.

You may request access, correction, deletion, restriction, objection, portability, or withdrawal of consent where applicable. You may contact the Society at info@isfmph.org.`,
  cookiePolicyContent: `This website uses essential browser storage and similar technologies required for basic operation, including saving cookie consent preferences and supporting website functionality.

Essential cookies or local storage items are necessary for the website to work and cannot be disabled through the website controls.

Analytics or marketing technologies should only be enabled if they are actually configured on the website and if the visitor has given the required consent.

You can accept or reject optional cookies from the cookie consent banner. You can also clear stored preferences through your browser settings.`,
  socialLinks: [
    {
      platform: 'linkedin',
      url: 'https://linkedin.com/company/isfmph',
      ariaLabel: 'ISFMPh on LinkedIn',
    },
    {
      platform: 'x',
      url: 'https://x.com/isfmph',
      ariaLabel: 'ISFMPh on X',
    },
    {
      platform: 'youtube',
      url: 'https://youtube.com/@isfmph',
      ariaLabel: 'ISFMPh on YouTube',
    },
    {
      platform: 'facebook',
      url: 'https://facebook.com/isfmph',
      ariaLabel: 'ISFMPh on Facebook',
    },
    {
      platform: 'instagram',
      url: 'https://instagram.com/isfmph',
      ariaLabel: 'ISFMPh on Instagram',
    },
  ],
  membershipPlans: [
    {
      name: 'Full Member',
      slug: 'full',
      fee: 100,
      currency: 'EUR',
      benefits: [
        'Access to all ISFMPh publications',
        'Voting rights at General Assembly',
        'Reduced conference registration fees',
        'Access to research collaboration network',
        'Monthly newsletter',
      ],
      isPopular: true,
    },
    {
      name: 'Undergraduate / Non-degree',
      slug: 'undergraduate',
      fee: 30,
      currency: 'EUR',
      benefits: [
        'Access to selected publications',
        'Reduced conference registration fees',
        'Mentorship program access',
        'Monthly newsletter',
      ],
      isPopular: false,
    },
    {
      name: 'Corporate',
      slug: 'corporate',
      fee: 500,
      currency: 'EUR',
      benefits: [
        'Logo placement on ISFMPh website',
        'Access to all publications',
        'Priority sponsorship opportunities',
        'Conference exhibition space',
      ],
      isPopular: false,
    },
    {
      name: 'Honorary',
      slug: 'honorary',
      fee: null,
      currency: 'EUR',
      benefits: [
        'Lifetime membership',
        'Access to all ISFMPh resources',
        'Invitation to all events',
        'Recognition on website',
      ],
      isPopular: false,
    },
  ],
  partnerLogos: [],
};

export function mapSiteSettings(api: ApiSiteSettings): SiteSettings {
  return {
    membershipProgramsSubtitle: api.membershipProgramsSubtitle,
    contactTitle: api.contactTitle,
    contactEmail: api.contactEmail,
    partnersTitle: api.partnersTitle,
    privacyPolicyContent:
      api.privacyPolicyContent || DEFAULT_SITE_SETTINGS.privacyPolicyContent,
    cookiePolicyContent:
      api.cookiePolicyContent || DEFAULT_SITE_SETTINGS.cookiePolicyContent,
    socialLinks: api.socialLinks
      .filter((link) => link.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map<SocialLink>((link) => ({
        platform: link.platform,
        url: link.url,
        ariaLabel: link.ariaLabel,
      })),
    membershipPlans: api.membershipPlans
      .filter((plan) => plan.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map<MembershipType>((plan) => ({
        name: plan.name,
        slug: plan.slug,
        fee: plan.fee,
        currency: plan.currency,
        benefits: plan.benefits,
        isPopular: plan.isPopular,
      })),
    partnerLogos: api.partners
      .filter((partner) => partner.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map<PartnerLogo>((partner) => ({
        name: partner.name,
        imageUrl: buildImageUrl(partner.imagePath),
        websiteUrl: partner.websiteUrl,
      })),
    updatedAt: api.updatedAt,
  };
}
