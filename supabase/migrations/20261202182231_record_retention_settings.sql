-- 20261202182231_record_retention_settings.sql — the record retention period
--
-- RECORD_ERASURE.md, WP0 (MKS-134). The one value record erasure reads, as
-- one row the shop edits in Settings → Record retention:
--   retention_years  how many years every record is kept after the end of
--                    the calendar year of its last change; read when the
--                    erasure runs
--
-- Its own table rather than a backup setting: how long a record lives and how
-- long a backup is kept are independent values. Admins change it, as every
-- other setting; the check below keeps a typing error from erasing records
-- the shop must keep, and the app confirms a change before saving it.

-- ── record_retention_settings ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "public"."record_retention_settings" (
    -- Always true: a primary key that can hold one value keeps the table at one row.
    "id" boolean DEFAULT true NOT NULL,
    "retention_years" integer DEFAULT 10 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "record_retention_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "record_retention_settings_single_row_check" CHECK ("id"),
    -- Six years is the shortest commercial retention period (§257 HGB, business
    -- letters): below it a typing error would erase records the shop must keep.
    CONSTRAINT "record_retention_settings_retention_years_check" CHECK ((("retention_years" >= 6) AND ("retention_years" <= 30)))
);

ALTER TABLE "public"."record_retention_settings" OWNER TO "postgres";

COMMENT ON TABLE "public"."record_retention_settings" IS
    'The record retention period: exactly one row, edited in Settings → Record retention.';

COMMENT ON COLUMN "public"."record_retention_settings"."retention_years" IS
    'Years every record is kept after the end of the calendar year of its last change; read when the erasure runs.';

-- Everyone reads; only admins change the period. Nobody inserts or deletes:
-- the one row always exists.
CREATE POLICY "Employees: read" ON "public"."record_retention_settings"
    FOR SELECT TO "authenticated" USING (true);

CREATE POLICY "Admins: update" ON "public"."record_retention_settings"
    FOR UPDATE TO "authenticated"
    USING ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'))
    WITH CHECK ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'));

ALTER TABLE "public"."record_retention_settings" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."record_retention_settings" FROM "anon";

GRANT SELECT, UPDATE ON TABLE "public"."record_retention_settings" TO "authenticated";

GRANT ALL ON TABLE "public"."record_retention_settings" TO "service_role";

-- ── updated_at ───────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION "public"."fn_record_retention_settings_touch_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

ALTER FUNCTION "public"."fn_record_retention_settings_touch_updated_at"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_record_retention_settings_touch_updated_at"() FROM PUBLIC;

CREATE TRIGGER "trg_record_retention_settings_touch_updated_at"
    BEFORE UPDATE ON "public"."record_retention_settings"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."fn_record_retention_settings_touch_updated_at"();

-- ── The row ──────────────────────────────────────────────────────────────────
-- The column default is the shipped value: 10 years, the longest legal period
-- (§147 AO, books), decided 2026-12-01 (MKS-134); the tax advisor may set it lower.

INSERT INTO "public"."record_retention_settings" DEFAULT VALUES
ON CONFLICT ("id") DO NOTHING;
