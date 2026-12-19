-- 20261218191958_translation_overrides.sql — the German wording the shop set for a text
--
-- INTERNATIONALIZATION (MKS-126), decision 10. The texts of the app ship in
-- the code, per language. An admin changes the German of one text in
-- Settings → Translations; the change is a row here, laid over the shipped
-- German for everyone, and putting the text back deletes the row.
--
-- A row names its text by its key (`orders.header.startProcessing`). The app
-- ignores a row whose key it does not have, so a text that left the app — or
-- one whose meaning changed and got a new key — sheds its old wording without
-- a migration. English is never overridden: it is the app's own.
--
-- Read by every employee (the app shows the wording to all of them), written
-- by admins. That the German keeps the placeholders of the English is checked
-- by the app, which is where the English is.

CREATE TABLE IF NOT EXISTS "public"."translation_overrides" (
    "key" "text" NOT NULL,
    "german" "text" NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "translation_overrides_pkey" PRIMARY KEY ("key"),
    CONSTRAINT "translation_overrides_key_check" CHECK (("btrim"("key") <> ''::"text")),
    CONSTRAINT "translation_overrides_german_check" CHECK (("btrim"("german") <> ''::"text")),
    CONSTRAINT "translation_overrides_updated_by_fkey" FOREIGN KEY ("updated_by")
        REFERENCES "public"."users"("id") ON DELETE SET NULL
);

ALTER TABLE "public"."translation_overrides" OWNER TO "postgres";

COMMENT ON TABLE "public"."translation_overrides" IS
    'The German wording an admin set for one text of the app, by the text''s key; laid over the German the app ships with. Deleting the row puts the shipped wording back.';

COMMENT ON COLUMN "public"."translation_overrides"."key" IS
    'The text''s key in the app''s catalog, e.g. orders.header.startProcessing. A key the app does not have is ignored.';

COMMENT ON COLUMN "public"."translation_overrides"."german" IS
    'The German wording, with the same {placeholder} slots as the text''s English.';

COMMENT ON COLUMN "public"."translation_overrides"."updated_by" IS
    'Who set the wording last; kept by a trigger. Null once that account is deleted.';

-- ── Who set it, and when ─────────────────────────────────────────────────────
-- The database's, not the client's: whatever a write hands in, the row names
-- the signed-in user and the moment of the write.

CREATE OR REPLACE FUNCTION "public"."fn_translation_overrides_stamp"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

ALTER FUNCTION "public"."fn_translation_overrides_stamp"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_translation_overrides_stamp"() FROM PUBLIC;

CREATE TRIGGER "trg_translation_overrides_stamp"
    BEFORE INSERT OR UPDATE ON "public"."translation_overrides"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."fn_translation_overrides_stamp"();

-- ── Access ───────────────────────────────────────────────────────────────────

CREATE POLICY "Employees: read" ON "public"."translation_overrides"
    FOR SELECT TO "authenticated" USING (true);

CREATE POLICY "Admins: insert" ON "public"."translation_overrides"
    FOR INSERT TO "authenticated"
    WITH CHECK ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'));

CREATE POLICY "Admins: update" ON "public"."translation_overrides"
    FOR UPDATE TO "authenticated"
    USING ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'))
    WITH CHECK ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'));

CREATE POLICY "Admins: delete" ON "public"."translation_overrides"
    FOR DELETE TO "authenticated"
    USING ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'));

ALTER TABLE "public"."translation_overrides" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."translation_overrides" FROM "anon";

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."translation_overrides" TO "authenticated";

GRANT ALL ON TABLE "public"."translation_overrides" TO "service_role";
