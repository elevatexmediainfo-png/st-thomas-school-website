-- The phone number was previously published from hardcoded content (About page quick facts).
-- Preserve it in the CMS so it stays visible and editable; never overwrites an existing value.
UPDATE "SchoolSetting" SET "phone" = '0788 227 4226' WHERE "id" = 'school' AND ("phone" IS NULL OR "phone" = '');
