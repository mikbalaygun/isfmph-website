-- CreateTable
CREATE TABLE "membership_plans" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fee" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_plans_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "social_link_settings" (
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "aria_label" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_link_settings_pkey" PRIMARY KEY ("platform")
);

-- Seed default membership plans
INSERT INTO "membership_plans" (
    "key",
    "name",
    "fee",
    "currency",
    "benefits",
    "display_order",
    "is_popular",
    "is_active",
    "created_at",
    "updated_at"
)
VALUES
    (
        'FULL',
        'Full Member',
        100,
        'EUR',
        ARRAY[
            'Access to all ISFMPh publications',
            'Voting rights at General Assembly',
            'Reduced conference registration fees',
            'Access to research collaboration network',
            'Monthly newsletter'
        ]::TEXT[],
        0,
        true,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'UNDERGRADUATE',
        'Undergraduate / Non-degree',
        30,
        'EUR',
        ARRAY[
            'Access to selected publications',
            'Reduced conference registration fees',
            'Mentorship program access',
            'Monthly newsletter'
        ]::TEXT[],
        1,
        false,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'CORPORATE',
        'Corporate',
        500,
        'EUR',
        ARRAY[
            'Logo placement on ISFMPh website',
            'Access to all publications',
            'Priority sponsorship opportunities',
            'Conference exhibition space'
        ]::TEXT[],
        2,
        false,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'HONORARY',
        'Honorary',
        NULL,
        'EUR',
        ARRAY[
            'Lifetime membership',
            'Access to all ISFMPh resources',
            'Invitation to all events',
            'Recognition on website'
        ]::TEXT[],
        3,
        false,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON CONFLICT ("key") DO NOTHING;

-- Seed default social links
INSERT INTO "social_link_settings" (
    "platform",
    "url",
    "aria_label",
    "display_order",
    "is_active",
    "created_at",
    "updated_at"
)
VALUES
    ('linkedin', 'https://linkedin.com/company/isfmph', 'ISFMPh on LinkedIn', 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('x', 'https://x.com/isfmph', 'ISFMPh on X', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('youtube', 'https://youtube.com/@isfmph', 'ISFMPh on YouTube', 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('facebook', 'https://facebook.com/isfmph', 'ISFMPh on Facebook', 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('instagram', 'https://instagram.com/isfmph', 'ISFMPh on Instagram', 4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("platform") DO NOTHING;
