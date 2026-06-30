-- CreateEnum
CREATE TYPE "IdentificationDocumentType" AS ENUM (
    'ID_CARD',
    'FOREIGN_RESIDENT_ID_CARD',
    'PASSPORT',
    'NATIONAL_ID'
);

-- CreateEnum
CREATE TYPE "MembershipPaymentStatus" AS ENUM ('UNPAID', 'PAID');

-- AlterTable
ALTER TABLE "membership_applications"
    ADD COLUMN "identification_document_type" "IdentificationDocumentType",
    ADD COLUMN "identification_document_number" TEXT,
    ADD COLUMN "address" TEXT,
    ADD COLUMN "phone_number" TEXT,
    ADD COLUMN "profession" TEXT,
    ADD COLUMN "source_of_funds" TEXT,
    ADD COLUMN "payment_status" "MembershipPaymentStatus" NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN "payment_confirmed_by_id" TEXT,
    ADD COLUMN "payment_confirmed_at" TIMESTAMP(3),
    ADD COLUMN "payment_note" TEXT;

-- CreateTable
CREATE TABLE "membership_payment_settings" (
    "key" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_holder" TEXT NOT NULL,
    "iban" TEXT NOT NULL,
    "bic" TEXT,
    "payment_instructions" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_payment_settings_pkey" PRIMARY KEY ("key")
);

-- Seed default payment settings
INSERT INTO "membership_payment_settings" (
    "key",
    "bank_name",
    "account_holder",
    "iban",
    "bic",
    "payment_instructions",
    "created_at",
    "updated_at"
)
VALUES (
    'default',
    'ING Belgium',
    'ISFMPh',
    'BE68 3631 5765 7018',
    'BBRUBEBB',
    'Please include the applicant full name in the transfer reference.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;

-- AddForeignKey
ALTER TABLE "membership_applications"
    ADD CONSTRAINT "membership_applications_payment_confirmed_by_id_fkey"
    FOREIGN KEY ("payment_confirmed_by_id")
    REFERENCES "users"("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE;
