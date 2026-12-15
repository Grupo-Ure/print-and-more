-- 20261215173253_user_language.sql — the language each user sees the app in (MKS-126)
--
-- The language belongs to the user, not to the computer: it is set on the
-- profile page and follows the account to whichever computer it signs in on.
-- The shop works in German, so every account, new or existing, starts in it.
--
-- No policy or trigger changes: the self-update policy on users lets a user
-- write their own row, and enforce_user_role_rules pins only the columns it
-- names, which leaves language free beside name and avatar_url.

CREATE TYPE "public"."app_language" AS ENUM ('de', 'en');

ALTER TYPE "public"."app_language" OWNER TO "postgres";

ALTER TABLE "public"."users"
    ADD COLUMN "language" "public"."app_language" DEFAULT 'de'::"public"."app_language" NOT NULL;

COMMENT ON COLUMN "public"."users"."language" IS
    'The language the app shows itself in for this user. Set by the user on the profile page.';
