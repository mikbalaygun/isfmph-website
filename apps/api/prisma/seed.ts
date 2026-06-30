import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import {
  DEFAULT_MEMBERSHIP_PAYMENT_SETTINGS,
  MEMBERSHIP_PAYMENT_SETTINGS_KEY,
  DEFAULT_MEMBERSHIP_PLANS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SOCIAL_LINKS,
  SITE_SETTINGS_KEY,
} from './defaults';

type TransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

const prisma = new PrismaClient();

const DEFAULT_ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'USER'] as const;
const BCRYPT_ROUNDS = 12;

/** System user ID for anonymous file uploads (must match SYSTEM_UPLOAD_USER_ID in public-membership.service.ts) */
const SYSTEM_UPLOAD_USER_ID = '00000000-0000-0000-0000-000000000000';

const DEFAULT_BOARD_MEMBERS = [
  {
    fullName: 'Prof. Dr. Costantino Balestra',
    title: 'Ph.D.',
    position: 'Board Member',
    slug: 'costantino-balestra',
    shortCv:
      'Member, Medical Committee AIDA International. Director, Human Integrative Physiology Lab, Brussels, Belgium – Roseto, Italy. Author of 150+ scientific publications, 8 books. Vice-President for Research & Education, DAN Europe. CMAS 3* Instructor. PADI IDC STAFF Instructor. CCR Diver. Vice-President, Belgian Diving and Hyperbaric Medical Society. Former President, European Underwater & Baromedical Society. Former Vice-President, Underwater Hyperbaric Medical Society (USA).',
    photoPath: '/picture-balestra.jpg',
    orcidId: null,
    displayOrder: 0,
  },
  {
    fullName: 'Prof. Frédéric Lemaître',
    title: 'Ph.D., Full Professor',
    position: 'Board Member',
    slug: 'frederic-lemaitre',
    shortCv:
      'Member, Medical Committee AIDA International. Member, DevAH (Development, Adaptation and Disability – Cardio-respiratory and Motor Regulation), UR 3450, Université de Lorraine, France. Author of 80 scientific publications, 7 books. National Instructor FFESSM (2003). AIDA Instructor (1999). Scuba Diving Instructor (1990). Swimming Instructor (1999).',
    photoPath: '/picture-lemaitre.JPG',
    orcidId: null,
    displayOrder: 1,
  },
  {
    fullName: 'Dr. Juan M. Valdivia-Valdivia',
    title: 'MD, FAANS, MBA',
    position: 'Board Member',
    slug: 'juan-valdivia',
    shortCv:
      'Member, AIDA Medical & Science Committee. Freediving Instructor: AIDA, Molchanovs & CMAS. Judge: AIDA & CMAS. Founder, UNU Freediving Foundation (501c3). Medical, U.S. Freediving Federation. Past President, AIDA Peru (2020–2023). Peruvian Depth National Records Holder (2017–2024).',
    photoPath: '/picture-valdivia.JPG',
    orcidId: null,
    displayOrder: 2,
  },
  {
    fullName: 'Prof. Dr. S. Murat Egi',
    title: 'M.Sc., Ph.D.',
    position: 'President',
    slug: 'murat-egi',
    shortCv:
      'CEO, Innovasub srl. Author of 100+ scientific publications, 1 book. Emeritus Instructor Trainer NAUI (2009). CMAS 3 Star Instructor Trainer (2001). TSSF Course Director (2001). Diving Instructor since 1986.',
    photoPath: '/picture-egi.JPG',
    orcidId: null,
    displayOrder: 3,
  },
  {
    fullName: 'Dr. Oleg G. Melikhov',
    title: 'M.D., Ph.D.',
    position: 'Board Member',
    slug: 'oleg-melikhov',
    shortCv:
      'Chairman of the Medical Committee, AIDA International. Director, Institute of Clinical Research, Moscow, Russian Federation. Author of 40 scientific publications, 4 books. Member of the Board, AIDA International (since 2017). Vice-President, AIDA Russia (2016). AIDA Freediver ** (2003). AIDA Judge D-pool (2018). Diving Instructor NAUI (2000). Divemaster PADI (2000).',
    photoPath: '/picture-melikhov-new.jpg',
    orcidId: '0000-0001-9442-7707',
    displayOrder: 4,
  },
] as const;

// Homepage shows a static "Milestones" timeline (src/components/home/Timeline.tsx),
// not CMS news, so no default news articles are seeded. Admins can still add
// real news via the admin panel if needed.
const DEFAULT_NEWS: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  publishedAt: Date;
}[] = [];

const DEFAULT_PROJECTS = [
  {
    title: 'DEEP-DIVE: Cardiovascular Adaptations in Elite Freedivers',
    slug: 'deep-dive',
    description:
      'A multi-center study investigating long-term cardiovascular adaptations in competitive freedivers.',
    content:
      '<p>The DEEP-DIVE project is a comprehensive multi-center study examining cardiovascular remodeling in elite freedivers.</p>',
    status: 'ACTIVE' as const,
    publishedAt: new Date('2025-06-01T00:00:00Z'),
  },
  {
    title: 'HypoxBrain: Cerebral Oxygenation During Breath-Hold',
    slug: 'hypoxbrain',
    description:
      'Investigating cerebral oxygenation patterns and cognitive effects during prolonged breath-hold.',
    content:
      '<p>HypoxBrain uses near-infrared spectroscopy (NIRS) and functional MRI to study how the brain responds to voluntary hypoxia.</p>',
    status: 'ACTIVE' as const,
    publishedAt: new Date('2025-09-15T00:00:00Z'),
  },
  {
    title: 'SafeDive Protocol Development',
    slug: 'safedive-protocol',
    description:
      'Developing evidence-based safety protocols for recreational and competitive freediving.',
    content:
      '<p>The SafeDive project brings together medical professionals, coaches, and athletes to create comprehensive safety protocols.</p>',
    status: 'PLANNED' as const,
    publishedAt: new Date('2026-01-10T00:00:00Z'),
  },
] as const;

// Guidelines (title + content + optional PDF) are created by admins via the
// admin panel, so none are seeded by default.
const DEFAULT_GUIDELINES: {
  title: string;
  slug: string;
  content: string;
  publishedAt: Date;
}[] = [];

async function main(): Promise<void> {
  // 1. Upsert default roles
  const roles = await Promise.all(
    DEFAULT_ROLES.map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  console.log(`Seeded ${roles.length} roles: ${roles.map((r) => r.name).join(', ')}`);

  // 2. Upsert system user for anonymous file uploads (FK target for UploadedFile.uploadedById)
  const systemUserPasswordHash = await bcrypt.hash(
    crypto.randomUUID(),
    BCRYPT_ROUNDS,
  );

  await prisma.user.upsert({
    where: { id: SYSTEM_UPLOAD_USER_ID },
    update: {},
    create: {
      id: SYSTEM_UPLOAD_USER_ID,
      email: 'system@internal.local',
      passwordHash: systemUserPasswordHash,
      fullName: 'System',
      isActive: true,
    },
  });

  console.log(`Seeded system user: ${SYSTEM_UPLOAD_USER_ID}`);

  await Promise.all(
    DEFAULT_BOARD_MEMBERS.map((member) =>
      prisma.boardMember.upsert({
        where: { slug: member.slug },
        update: { ...member, isActive: true },
        create: { ...member, isActive: true },
      }),
    ),
  );

  console.log('Seeded default board members');

  await Promise.all(
    DEFAULT_NEWS.map((article) =>
      prisma.newsArticle.upsert({
        where: { slug: article.slug },
        update: {
          ...article,
          isPublished: true,
          authorId: SYSTEM_UPLOAD_USER_ID,
        },
        create: {
          ...article,
          isPublished: true,
          authorId: SYSTEM_UPLOAD_USER_ID,
        },
      }),
    ),
  );

  console.log('Seeded default news articles');

  await Promise.all(
    DEFAULT_PROJECTS.map((project) =>
      prisma.scientificProject.upsert({
        where: { slug: project.slug },
        update: project,
        create: project,
      }),
    ),
  );

  console.log('Seeded default scientific projects');

  await Promise.all(
    DEFAULT_GUIDELINES.map((guideline) =>
      prisma.medicalGuideline.upsert({
        where: { slug: guideline.slug },
        update: guideline,
        create: guideline,
      }),
    ),
  );

  console.log('Seeded default medical guidelines');

  await prisma.membershipPaymentSettings.upsert({
    where: { key: MEMBERSHIP_PAYMENT_SETTINGS_KEY },
    update: {},
    create: {
      key: MEMBERSHIP_PAYMENT_SETTINGS_KEY,
      ...DEFAULT_MEMBERSHIP_PAYMENT_SETTINGS,
    },
  });

  console.log('Seeded default membership payment settings');

  await prisma.siteSettings.upsert({
    where: { key: SITE_SETTINGS_KEY },
    update: {},
    create: {
      key: SITE_SETTINGS_KEY,
      ...DEFAULT_SITE_SETTINGS,
    },
  });

  console.log('Seeded default site settings');

  await Promise.all(
    DEFAULT_MEMBERSHIP_PLANS.map((plan) =>
      prisma.membershipPlan.upsert({
        where: { key: plan.key },
        update: {},
        create: plan,
      }),
    ),
  );

  console.log('Seeded default membership plans');

  await Promise.all(
    DEFAULT_SOCIAL_LINKS.map((link) =>
      prisma.socialLinkSetting.upsert({
        where: { platform: link.platform },
        update: {},
        create: link,
      }),
    ),
  );

  console.log('Seeded default social links');

  // 3. Read super admin credentials from env
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn(
      'SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD not set — skipping super admin user seed.',
    );
    return;
  }

  const normalizedEmail = email.toLowerCase();

  // 4. Hash password with bcrypt (cost factor 12)
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // 5. Find the SUPER_ADMIN role
  const superAdminRole = roles.find((r) => r.name === 'SUPER_ADMIN');
  if (!superAdminRole) {
    throw new Error('SUPER_ADMIN role not found after seeding roles');
  }

  // 6. Upsert super admin user + role assignment in a transaction
  await prisma.$transaction(async (tx: TransactionClient) => {
    const user = await tx.user.upsert({
      where: { email: normalizedEmail },
      update: {},
      create: {
        email: normalizedEmail,
        passwordHash,
        fullName: 'Super Admin',
        isActive: true,
      },
    });

    await tx.userRole.upsert({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: superAdminRole.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        roleId: superAdminRole.id,
      },
    });

    console.log(`Seeded super admin user: ${user.email}`);
  });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
