ALTER TABLE "site_settings"
  ADD COLUMN IF NOT EXISTS "privacy_policy_content" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "cookie_policy_content" TEXT NOT NULL DEFAULT '';
