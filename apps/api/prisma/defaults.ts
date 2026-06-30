export const MEMBERSHIP_PAYMENT_SETTINGS_KEY = 'default';

export const DEFAULT_PROVISIONAL_MEMBERSHIP_MESSAGE =
  'Thank you very much for applying to International Society of Freediving Medicine & Physiology. Our board reviews applications every 3 months. Once the provisional acceptance is granted, you will be required to pay the membership fee to complete the membership. We will send you the payment details separately.';

export const DEFAULT_MEMBERSHIP_PAYMENT_SETTINGS = {
  bankName: 'ING Belgium',
  accountHolder: 'ISFMPh',
  iban: 'BE68 3631 5765 7018',
  bic: 'BBRUBEBB',
  paymentInstructions:
    'Please include the applicant full name in the transfer reference.',
  showBankDetails: false,
  provisionalMessage: DEFAULT_PROVISIONAL_MEMBERSHIP_MESSAGE,
} as const;

export const SITE_SETTINGS_KEY = 'default';

export const DEFAULT_PRIVACY_POLICY_CONTENT = `ISFMPh is committed to protecting the personal data of members, applicants, visitors, and correspondents.

This website may collect personal data when you submit a membership application, contact the Society, or interact with protected administrative services. This may include your name, contact details, institutional affiliation, membership type, professional interests, supporter information, uploaded documents, application status, and technical information required to operate the website.

Personal data is processed for the purposes of reviewing membership applications, communicating with applicants and members, administering Society activities, maintaining website security, and complying with applicable legal or administrative obligations.

Depending on the context, processing may be based on your consent, steps taken at your request before entering into a membership relationship, legitimate interests in operating and securing the Society website, or legal obligations.

Personal data may be accessed by authorised Society administrators and technical service providers that support website hosting, storage, email, security, or administration. Data is not sold.

Personal data is retained only for as long as necessary for the relevant purpose, including membership administration, application review, legal compliance, audit, and security needs.

You may request access, correction, deletion, restriction, objection, portability, or withdrawal of consent where applicable. You may contact the Society at info@isfmph.org.

This policy is a general website notice and should be reviewed and finalised by the Society before publication.`;

export const DEFAULT_COOKIE_POLICY_CONTENT = `This website uses essential browser storage and similar technologies required for basic operation, including saving cookie consent preferences and supporting website functionality.

Essential cookies or local storage items are necessary for the website to work and cannot be disabled through the website controls.

Analytics or marketing technologies should only be enabled if they are actually configured on the website and if the visitor has given the required consent. If analytics or marketing tools are not enabled, no analytics or marketing cookies are intentionally set by the website.

You can accept or reject optional cookies from the cookie consent banner. You can also clear stored preferences through your browser settings.

This policy should be updated whenever new analytics, marketing, embedded media, or third-party services are added to the website.`;

export const DEFAULT_SITE_SETTINGS = {
  membershipProgramsSubtitle:
    'Tailored membership programs for every stage of your professional journey',
  contactTitle: 'Contact',
  contactEmail: 'info@isfmph.org',
  partnersTitle: 'Partners',
  privacyPolicyContent: DEFAULT_PRIVACY_POLICY_CONTENT,
  cookiePolicyContent: DEFAULT_COOKIE_POLICY_CONTENT,
} as const;

export const MEMBERSHIP_PLAN_KEY_TO_SLUG = {
  FULL: 'full',
  UNDERGRADUATE: 'undergraduate',
  CORPORATE: 'corporate',
  HONORARY: 'honorary',
} as const;

type MembershipPlanDefault = {
  key: keyof typeof MEMBERSHIP_PLAN_KEY_TO_SLUG;
  name: string;
  fee: number | null;
  currency: string;
  benefits: string[];
  displayOrder: number;
  isPopular: boolean;
  isActive: boolean;
};

type SocialLinkDefault = {
  platform: string;
  url: string;
  ariaLabel: string;
  displayOrder: number;
  isActive: boolean;
};

export const DEFAULT_MEMBERSHIP_PLANS: MembershipPlanDefault[] = [
  {
    key: 'FULL',
    name: 'Full Member',
    fee: 100,
    currency: 'EUR',
    benefits: [
      'Access to all ISFMPh publications',
      'Voting rights at General Assembly',
      'Reduced conference registration fees',
      'Access to research collaboration network',
      'Monthly newsletter',
    ],
    displayOrder: 0,
    isPopular: true,
    isActive: true,
  },
  {
    key: 'UNDERGRADUATE',
    name: 'Undergraduate / Non-degree',
    fee: 30,
    currency: 'EUR',
    benefits: [
      'Access to selected publications',
      'Reduced conference registration fees',
      'Mentorship program access',
      'Monthly newsletter',
    ],
    displayOrder: 1,
    isPopular: false,
    isActive: true,
  },
  {
    key: 'CORPORATE',
    name: 'Corporate',
    fee: 500,
    currency: 'EUR',
    benefits: [
      'Logo placement on ISFMPh website',
      'Access to all publications',
      'Priority sponsorship opportunities',
      'Conference exhibition space',
    ],
    displayOrder: 2,
    isPopular: false,
    isActive: true,
  },
  {
    key: 'HONORARY',
    name: 'Honorary',
    fee: null,
    currency: 'EUR',
    benefits: [
      'Lifetime membership',
      'Access to all ISFMPh resources',
      'Invitation to all events',
      'Recognition on website',
    ],
    displayOrder: 3,
    isPopular: false,
    isActive: true,
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLinkDefault[] = [
  {
    platform: 'linkedin',
    url: 'https://linkedin.com/company/isfmph',
    ariaLabel: 'ISFMPh on LinkedIn',
    displayOrder: 0,
    isActive: true,
  },
  {
    platform: 'x',
    url: 'https://x.com/isfmph',
    ariaLabel: 'ISFMPh on X',
    displayOrder: 1,
    isActive: true,
  },
  {
    platform: 'youtube',
    url: 'https://youtube.com/@isfmph',
    ariaLabel: 'ISFMPh on YouTube',
    displayOrder: 2,
    isActive: true,
  },
  {
    platform: 'facebook',
    url: 'https://facebook.com/isfmph',
    ariaLabel: 'ISFMPh on Facebook',
    displayOrder: 3,
    isActive: true,
  },
  {
    platform: 'instagram',
    url: 'https://instagram.com/isfmph',
    ariaLabel: 'ISFMPh on Instagram',
    displayOrder: 4,
    isActive: true,
  },
];
