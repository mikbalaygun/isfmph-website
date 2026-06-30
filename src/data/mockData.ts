import type {
  NewsArticleFull,
  BoardMemberFull,
  ProjectFull,
  GuidelineFull,
  MembershipType,
  SocialLink,
} from '../types'

export const news: NewsArticleFull[] = [
  {
    id: '1',
    title: 'ISFMPh Annual Conference 2026 Announced',
    slug: 'annual-conference-2026',
    excerpt: 'The ISFMPh Annual Conference will take place in Athens, Greece on September 15-17, 2026.',
    content: '<p>We are excited to announce that the ISFMPh Annual Conference 2026 will be held in Athens, Greece. The conference will feature keynote speakers from leading research institutions worldwide, workshops on freediving physiology, and panel discussions on the latest medical guidelines.</p><p>Early bird registration opens March 1, 2026.</p>',
    publishedAt: '2026-01-15T10:00:00Z',
    coverImage: '/images/conference.jpg',
  },
  {
    id: '2',
    title: 'New Research on Hypoxia Tolerance in Freedivers',
    slug: 'hypoxia-tolerance-research',
    excerpt: 'A groundbreaking study reveals new insights into how trained freedivers adapt to extreme hypoxic conditions.',
    content: '<p>A collaborative study between ISFMPh members and the University of Split has revealed fascinating new data on hypoxia tolerance mechanisms in elite freedivers.</p>',
    publishedAt: '2025-12-20T08:00:00Z',
    coverImage: '/images/research.jpg',
  },
  {
    id: '3',
    title: 'Updated Safety Guidelines for Competitive Freediving',
    slug: 'safety-guidelines-update',
    excerpt: 'ISFMPh releases updated safety protocols for competitive freediving events.',
    content: '<p>Following extensive review, ISFMPh has released updated safety guidelines for competitive freediving incorporating the latest research on blackout prevention and emergency response protocols.</p>',
    publishedAt: '2025-11-05T14:00:00Z',
  },
]

export const boardMembers: BoardMemberFull[] = [
  {
    id: '5', fullName: 'Prof. Dr. Costantino Balestra', title: 'Ph.D.',
    position: 'Board Member', photoUrl: '/picture-balestra.jpg', slug: 'costantino-balestra',
    shortCv: 'Member, Medical Committee AIDA International. Director, Human Integrative Physiology Lab, Brussels, Belgium – Roseto, Italy. Author of 150+ scientific publications, 8 books. Vice-President for Research & Education, DAN Europe. CMAS 3* Instructor. PADI IDC STAFF Instructor. CCR Diver. Vice-President, Belgian Diving and Hyperbaric Medical Society. Former President, European Underwater & Baromedical Society. Former Vice-President, Underwater Hyperbaric Medical Society (USA).',
    orcidId: '',
  },
  {
    id: '3', fullName: 'Prof. Frédéric Lemaître', title: 'Ph.D., Full Professor',
    position: 'Board Member', photoUrl: '/picture-lemaitre.JPG', slug: 'frederic-lemaitre',
    shortCv: 'Member, Medical Committee AIDA International. Member, DevAH (Development, Adaptation and Disability – Cardio-respiratory and Motor Regulation), UR 3450, Université de Lorraine, France. Author of 80 scientific publications, 7 books. National Instructor FFESSM (2003). AIDA Instructor (1999). Scuba Diving Instructor (1990). Swimming Instructor (1999).',
    orcidId: '',
  },
  {
    id: '1', fullName: 'Dr. Juan M. Valdivia-Valdivia', title: 'MD, FAANS, MBA',
    position: 'Board Member', photoUrl: '/picture-valdivia.JPG', slug: 'juan-valdivia',
    shortCv: 'Member, AIDA Medical & Science Committee. Freediving Instructor: AIDA, Molchanovs & CMAS. Judge: AIDA & CMAS. Founder, UNU Freediving Foundation (501c3). Medical, U.S. Freediving Federation. Past President, AIDA Peru (2020–2023). Peruvian Depth National Records Holder (2017–2024).',
    orcidId: '',
  },
  {
    id: '4', fullName: 'Prof. Dr. S. Murat Egi', title: 'M.Sc., Ph.D.',
    position: 'President', photoUrl: '/picture-egi.JPG', slug: 'murat-egi',
    shortCv: 'CEO, Innovasub srl. Author of 100+ scientific publications, 1 book. Emeritus Instructor Trainer NAUI (2009). CMAS 3 Star Instructor Trainer (2001). TSSF Course Director (2001). Diving Instructor since 1986.',
    orcidId: '',
  },
  {
    id: '2', fullName: 'Dr. Oleg G. Melikhov', title: 'M.D., Ph.D.',
    position: 'Board Member', photoUrl: '/picture-melikhov-new.jpg', slug: 'oleg-melikhov',
    shortCv: 'Chairman of the Medical Committee, AIDA International. Director, Institute of Clinical Research, Moscow, Russian Federation. Author of 40 scientific publications, 4 books. Member of the Board, AIDA International (since 2017). Vice-President, AIDA Russia (2016). AIDA Freediver ** (2003). AIDA Judge D-pool (2018). Diving Instructor NAUI (2000). Divemaster PADI (2000).',
    orcidId: '0000-0001-9442-7707',
  },
]

export const projects: ProjectFull[] = [
  {
    id: '1', title: 'DEEP-DIVE: Cardiovascular Adaptations in Elite Freedivers', slug: 'deep-dive',
    description: 'A multi-center study investigating long-term cardiovascular adaptations in competitive freedivers.',
    content: '<p>The DEEP-DIVE project is a comprehensive multi-center study examining cardiovascular remodeling in elite freedivers.</p>',
    status: 'active', publishedAt: '2025-06-01T00:00:00Z', pdf: null,
  },
  {
    id: '2', title: 'HypoxBrain: Cerebral Oxygenation During Breath-Hold', slug: 'hypoxbrain',
    description: 'Investigating cerebral oxygenation patterns and cognitive effects during prolonged breath-hold.',
    content: '<p>HypoxBrain uses near-infrared spectroscopy (NIRS) and functional MRI to study how the brain responds to voluntary hypoxia.</p>',
    status: 'active', publishedAt: '2025-09-15T00:00:00Z', pdf: null,
  },
  {
    id: '3', title: 'SafeDive Protocol Development', slug: 'safedive-protocol',
    description: 'Developing evidence-based safety protocols for recreational and competitive freediving.',
    content: '<p>The SafeDive project brings together medical professionals, coaches, and athletes to create comprehensive safety protocols.</p>',
    status: 'planned', publishedAt: '2026-01-10T00:00:00Z', pdf: null,
  },
]

export const guidelines: GuidelineFull[] = [
  {
    id: '1', title: 'Pre-Dive Medical Assessment Guidelines', slug: 'pre-dive-medical-assessment',
    content: '<p>Guidelines for recommended medical assessments before engaging in freediving activities.</p>',
    publishedAt: '2025-08-01T00:00:00Z', pdf: null,
  },
  {
    id: '2', title: 'Emergency Response Protocol for Freediving Events', slug: 'emergency-response-protocol',
    content: '<p>A comprehensive protocol for medical teams at freediving competitions.</p>',
    publishedAt: '2025-10-15T00:00:00Z', pdf: null,
  },
]

export const membershipTypes: MembershipType[] = [
  { name: 'Full Member', slug: 'full', fee: 100, currency: 'EUR', benefits: ['Access to all ISFMPh publications', 'Voting rights at General Assembly', 'Reduced conference registration fees', 'Access to research collaboration network', 'Monthly newsletter'] },
  { name: 'Undergraduate / Non-degree', slug: 'undergraduate', fee: 30, currency: 'EUR', benefits: ['Access to selected publications', 'Reduced conference registration fees', 'Mentorship program access', 'Monthly newsletter'] },
  { name: 'Corporate', slug: 'corporate', fee: 500, currency: 'EUR', benefits: ['Logo placement on ISFMPh website', 'Access to all publications', 'Priority sponsorship opportunities', 'Conference exhibition space'] },
  { name: 'Honorary', slug: 'honorary', fee: null, currency: 'EUR', benefits: ['Lifetime membership', 'Access to all ISFMPh resources', 'Invitation to all events', 'Recognition on website'] },
]

export const socialLinks: SocialLink[] = [
  { platform: 'linkedin', url: 'https://linkedin.com/company/isfmph', ariaLabel: 'ISFMPh on LinkedIn' },
  { platform: 'x', url: 'https://x.com/isfmph', ariaLabel: 'ISFMPh on X' },
  { platform: 'youtube', url: 'https://youtube.com/@isfmph', ariaLabel: 'ISFMPh on YouTube' },
  { platform: 'facebook', url: 'https://facebook.com/isfmph', ariaLabel: 'ISFMPh on Facebook' },
  { platform: 'instagram', url: 'https://instagram.com/isfmph', ariaLabel: 'ISFMPh on Instagram' },
]
