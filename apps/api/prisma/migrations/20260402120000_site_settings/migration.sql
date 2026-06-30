-- CreateTable
CREATE TABLE "site_settings" (
    "key" TEXT NOT NULL,
    "membership_programs_subtitle" TEXT NOT NULL,
    "contact_title" TEXT NOT NULL,
    "contact_email" TEXT NOT NULL,
    "partners_title" TEXT NOT NULL,
    "partners_empty_message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "partner_logos" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "website_url" TEXT NOT NULL,
    "image_path" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_logos_pkey" PRIMARY KEY ("id")
);

-- Seed default site settings
INSERT INTO "site_settings" (
    "key",
    "membership_programs_subtitle",
    "contact_title",
    "contact_email",
    "partners_title",
    "partners_empty_message",
    "created_at",
    "updated_at"
)
VALUES (
    'default',
    'Tailored membership programs for every stage of your professional journey',
    'Contact',
    'info@isfmph.org',
    'Partners',
    'Partner logos coming soon.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;
