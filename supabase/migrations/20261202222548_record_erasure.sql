-- 20261202222548_record_erasure.sql — every record erased once its retention period has ended
--
-- RECORD_ERASURE.md, WP1 (MKS-134). The rule, the erasure and its daily job:
--   fn_record_year                the calendar year of a time, in the shop's time zone
--   list_records_due_for_erasure  the rule, judged now: what the next run would erase
--   fn_erase_expired_records      the run: erases everything due, in one transaction
--   record_erasure_runs           one row per run, counts only
--   cron job erase_expired_records, daily at 02:00 UTC
--
-- A record is due when the calendar year of its last change lies more than
-- record_retention_settings.retention_years before the current one:
-- record year + retention_years < current year. Records only become due on
-- 1 January; the daily run finds nothing on the other days, and a missed run
-- is caught up by the next.
--
-- What a record is, and its last change:
--   an order        with everything that belongs to it; its newest history
--                   entry, or its created_at when that is later
--   a customer      with their own history entries; their newest own entry,
--                   or their created_at — and only once none of their orders
--                   is left except due ones, which the same run erases first
--   a stock booking a stock entry without an order (a booking on a stock page,
--                   or a deduction converted from the movement tables, which
--                   names no order); the entry's own time
--   a mail          without an order (the backup alerts): its row in
--                   sent_emails or failed_emails; the time it was sent or
--                   given up on
--
-- The erasure works within record protection and changes none of it: the
-- record guards exempt postgres, which owns the run; an order's history
-- entries are deleted first, so the restricting history keys and
-- fn_forget_history let its products and files go with it.

-- ── fn_record_year ───────────────────────────────────────────────────────────

/**
 * The calendar year a time falls in, in the shop's time zone, so the rule
 * reads the same wherever it is applied. Touches no table.
 */
CREATE OR REPLACE FUNCTION "public"."fn_record_year"("ts" timestamp with time zone) RETURNS integer
    LANGUAGE "sql" IMMUTABLE PARALLEL SAFE
    SET "search_path" = ''
    AS $$
  SELECT extract(year FROM ts AT TIME ZONE 'Europe/Berlin')::integer;
$$;

ALTER FUNCTION "public"."fn_record_year"(timestamp with time zone) OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_record_year"(timestamp with time zone) FROM PUBLIC, "anon";

GRANT EXECUTE ON FUNCTION "public"."fn_record_year"(timestamp with time zone) TO "authenticated";
GRANT EXECUTE ON FUNCTION "public"."fn_record_year"(timestamp with time zone) TO "service_role";

-- ── record_erasure_runs ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "public"."record_erasure_runs" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "ran_at" timestamp with time zone DEFAULT now() NOT NULL,
    "retention_years" integer NOT NULL,
    "cutoff_year" integer NOT NULL,
    "orders" integer NOT NULL,
    "products" integer NOT NULL,
    "files" integer NOT NULL,
    "customers" integer NOT NULL,
    "stock_bookings" integer NOT NULL,
    "emails" integer NOT NULL,
    "history_entries" integer NOT NULL,
    "held_back_orders" integer NOT NULL,
    CONSTRAINT "record_erasure_runs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "record_erasure_runs_counts_check" CHECK (
      "orders" >= 0 AND "products" >= 0 AND "files" >= 0 AND "customers" >= 0
      AND "stock_bookings" >= 0 AND "emails" >= 0 AND "history_entries" >= 0
      AND "held_back_orders" >= 0
    )
);

ALTER TABLE "public"."record_erasure_runs" OWNER TO "postgres";

CREATE INDEX IF NOT EXISTS "record_erasure_runs_ran_at_idx" ON "public"."record_erasure_runs" ("ran_at" DESC);

COMMENT ON TABLE "public"."record_erasure_runs" IS
    'One row per run of the record erasure: when it ran, the period it used and how many records of each kind it erased. Counts only, never what was erased.';

COMMENT ON COLUMN "public"."record_erasure_runs"."cutoff_year" IS
    'The newest record year the run erased: the current year less retention_years, less one.';

COMMENT ON COLUMN "public"."record_erasure_runs"."emails" IS
    'Mail rows erased: those of the erased orders and the order-less ones (sent_emails and failed_emails together).';

COMMENT ON COLUMN "public"."record_erasure_runs"."held_back_orders" IS
    'Due orders left for a later run because an approval proof copy could not be deleted from storage yet.';

-- Admins read the runs; nobody writes them but the run itself.
CREATE POLICY "Admins: read" ON "public"."record_erasure_runs"
    FOR SELECT TO "authenticated"
    USING ("public"."current_user_role"() IN ('ADMIN', 'SUPER_ADMIN'));

ALTER TABLE "public"."record_erasure_runs" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."record_erasure_runs" FROM "anon";

GRANT SELECT ON TABLE "public"."record_erasure_runs" TO "authenticated";

GRANT ALL ON TABLE "public"."record_erasure_runs" TO "service_role";

-- ── list_records_due_for_erasure ─────────────────────────────────────────────

/**
 * The rule, in one place, judged now: every record due for erasure, by kind
 * (order, customer, stock_booking, sent_email, failed_email), with the year
 * that made it due. A customer is listed only when every order of theirs is
 * listed too. The run reads it; admins may call it to see what the next run
 * would erase.
 */
CREATE OR REPLACE FUNCTION "public"."list_records_due_for_erasure"()
    RETURNS TABLE("kind" text, "id" uuid, "record_year" integer)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" = ''
    AS $$
#variable_conflict use_column
BEGIN
  -- The service role and the cron job have no user; a signed-in caller must be an admin.
  IF auth.uid() IS NOT NULL AND public.current_user_role() NOT IN ('ADMIN', 'SUPER_ADMIN') THEN
    RAISE EXCEPTION 'list_records_due_for_erasure: only admins may list the records due for erasure'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH cutoff AS (
    SELECT public.fn_record_year(now()) - s.retention_years - 1 AS year
    FROM public.record_retention_settings s
  ),
  order_years AS (
    SELECT o.id, o.customer_id,
           public.fn_record_year(greatest(
             o.created_at,
             (SELECT max(h.created_at) FROM public.history h WHERE h.order_id = o.id)
           )) AS record_year
    FROM public.orders o
  ),
  customer_years AS (
    SELECT c.id,
           public.fn_record_year(greatest(
             c.created_at,
             (SELECT max(h.created_at) FROM public.history h WHERE h.customer_id = c.id AND h.order_id IS NULL)
           )) AS record_year
    FROM public.customers c
  )
  SELECT 'order'::text, oy.id, oy.record_year
  FROM order_years oy, cutoff
  WHERE oy.record_year <= cutoff.year
  UNION ALL
  SELECT 'customer'::text, cy.id, cy.record_year
  FROM customer_years cy, cutoff
  WHERE cy.record_year <= cutoff.year
    AND NOT EXISTS (
      SELECT 1 FROM order_years oy WHERE oy.customer_id = cy.id AND oy.record_year > cutoff.year
    )
  UNION ALL
  SELECT 'stock_booking'::text, h.id, public.fn_record_year(h.created_at)
  FROM public.history h, cutoff
  WHERE h.order_id IS NULL
    AND h.event_type IN ('STOCK_BOOKED', 'STOCK_AUTO_DEDUCTED')
    AND public.fn_record_year(h.created_at) <= cutoff.year
  UNION ALL
  SELECT 'sent_email'::text, e.id, public.fn_record_year(e.sent_at)
  FROM public.sent_emails e, cutoff
  WHERE e.order_id IS NULL
    AND public.fn_record_year(e.sent_at) <= cutoff.year
  UNION ALL
  SELECT 'failed_email'::text, e.id, public.fn_record_year(e.failed_at)
  FROM public.failed_emails e, cutoff
  WHERE e.order_id IS NULL
    AND public.fn_record_year(e.failed_at) <= cutoff.year;
END;
$$;

ALTER FUNCTION "public"."list_records_due_for_erasure"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."list_records_due_for_erasure"() FROM PUBLIC, "anon";

GRANT EXECUTE ON FUNCTION "public"."list_records_due_for_erasure"() TO "authenticated";
GRANT EXECUTE ON FUNCTION "public"."list_records_due_for_erasure"() TO "service_role";

-- ── fn_erase_expired_records ─────────────────────────────────────────────────

/**
 * The run: erases everything list_records_due_for_erasure lists, in one
 * transaction, and records it as one row of record_erasure_runs, which it
 * returns. Every run is recorded, with zero counts when nothing was due.
 *
 * In this order:
 *   1. the proof copies a due order still has in the approval-proofs bucket,
 *      stamped and deleted through the Storage API as fn_purge_approval_files
 *      does; without the Vault's URL and key, an order with a copy is held
 *      back for a later run;
 *   2. the due orders' history entries; then their products, which cascade
 *      to their typed children, garment lines, designs, time logs, file
 *      links, approval rounds and their files; then the orders, which
 *      cascade to their files, product-number counter and mail rows;
 *   3. the due stock bookings;
 *   4. the due order-less mails;
 *   5. the due customers with no order left, their own entries first.
 *
 * The cron job and the service role call it; after a backup is restored, the
 * restore calls it once before anyone uses the app.
 */
CREATE OR REPLACE FUNCTION "public"."fn_erase_expired_records"() RETURNS "public"."record_erasure_runs"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  v_retention_years integer;
  v_orders          uuid[];
  v_held            uuid[] := '{}';
  v_customers       uuid[];
  v_stock_bookings  uuid[];
  v_sent_emails     uuid[];
  v_failed_emails   uuid[];
  v_project_url     text;
  v_service_key     text;
  v_paths           text[];
  v_batch_start     integer;
  v_count           integer;
  v_order_count     integer;
  v_product_count   integer;
  v_file_count      integer;
  v_customer_count  integer;
  v_stock_count     integer;
  v_email_count     integer;
  v_history_count   integer;
  v_run             public.record_erasure_runs;
BEGIN
  -- One run at a time: a second caller waits and then finds nothing left.
  PERFORM pg_advisory_xact_lock(hashtext('public.fn_erase_expired_records'));

  SELECT s.retention_years INTO v_retention_years FROM public.record_retention_settings s;

  SELECT
    coalesce(array_agg(d.id) FILTER (WHERE d.kind = 'order'), '{}'),
    coalesce(array_agg(d.id) FILTER (WHERE d.kind = 'customer'), '{}'),
    coalesce(array_agg(d.id) FILTER (WHERE d.kind = 'stock_booking'), '{}'),
    coalesce(array_agg(d.id) FILTER (WHERE d.kind = 'sent_email'), '{}'),
    coalesce(array_agg(d.id) FILTER (WHERE d.kind = 'failed_email'), '{}')
  INTO v_orders, v_customers, v_stock_bookings, v_sent_emails, v_failed_emails
  FROM public.list_records_due_for_erasure() d;

  -- 1. The proof copies in storage, which erasing the order would orphan.
  SELECT nullif(decrypted_secret, '') INTO v_project_url
  FROM vault.decrypted_secrets WHERE name = 'project_url';
  SELECT nullif(decrypted_secret, '') INTO v_service_key
  FROM vault.decrypted_secrets WHERE name = 'service_role_key';

  IF v_project_url IS NULL OR v_service_key IS NULL THEN
    SELECT coalesce(array_agg(DISTINCT p.order_id), '{}') INTO v_held
    FROM public.product_approval_request_files f
    JOIN public.product_approval_requests r ON r.id = f.request_id
    JOIN public.products p ON p.id = r.product_id
    WHERE f.purged_at IS NULL
      AND p.order_id = ANY (v_orders);

    v_orders := ARRAY(SELECT unnest(v_orders) EXCEPT SELECT unnest(v_held));
  ELSE
    WITH stamped AS (
      UPDATE public.product_approval_request_files AS f
      SET purged_at = now()
      FROM public.product_approval_requests r, public.products p
      WHERE r.id = f.request_id
        AND p.id = r.product_id
        AND f.purged_at IS NULL
        AND p.order_id = ANY (v_orders)
      RETURNING f.storage_path
    )
    SELECT coalesce(array_agg(storage_path), '{}') INTO v_paths FROM stamped;

    FOR v_batch_start IN 1 .. coalesce(array_length(v_paths, 1), 0) BY 1000 LOOP
      PERFORM net.http_delete(
        url := v_project_url || '/storage/v1/object/approval-proofs',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || v_service_key,
          'apikey', v_service_key
        ),
        body := jsonb_build_object('prefixes', to_jsonb(v_paths[v_batch_start : v_batch_start + 999])),
        timeout_milliseconds := 25000
      );
    END LOOP;
  END IF;

  -- 2. The orders: their entries first, so the restricting history keys let them go.
  SELECT count(*) INTO v_product_count FROM public.products p WHERE p.order_id = ANY (v_orders);
  SELECT count(*) INTO v_file_count FROM public.files f WHERE f.order_id = ANY (v_orders);
  SELECT (SELECT count(*) FROM public.sent_emails e WHERE e.order_id = ANY (v_orders))
       + (SELECT count(*) FROM public.failed_emails e WHERE e.order_id = ANY (v_orders))
  INTO v_email_count;

  DELETE FROM public.history h WHERE h.order_id = ANY (v_orders);
  GET DIAGNOSTICS v_history_count = ROW_COUNT;

  -- The products in a statement of their own, before the order: a round's
  -- files and a textile design point at the order's files with NO ACTION
  -- keys, and inside the order's cascade the files can go first. Their AFTER
  -- DELETE trigger runs once every product of the order is gone, so it
  -- finishes no order.
  DELETE FROM public.products p WHERE p.order_id = ANY (v_orders);

  DELETE FROM public.orders o WHERE o.id = ANY (v_orders);
  GET DIAGNOSTICS v_order_count = ROW_COUNT;

  -- 3. The stock bookings: the entry alone; the item and its stock stay.
  DELETE FROM public.history h WHERE h.id = ANY (v_stock_bookings);
  GET DIAGNOSTICS v_stock_count = ROW_COUNT;
  v_history_count := v_history_count + v_stock_count;

  -- 4. The order-less mails.
  DELETE FROM public.sent_emails e WHERE e.id = ANY (v_sent_emails);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_email_count := v_email_count + v_count;

  DELETE FROM public.failed_emails e WHERE e.id = ANY (v_failed_emails);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_email_count := v_email_count + v_count;

  -- 5. The customers, once none of their orders is left: an order held back keeps its customer.
  v_customers := ARRAY(
    SELECT c.id FROM public.customers c
    WHERE c.id = ANY (v_customers)
      AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.customer_id = c.id)
  );

  DELETE FROM public.history h WHERE h.customer_id = ANY (v_customers);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_history_count := v_history_count + v_count;

  DELETE FROM public.customers c WHERE c.id = ANY (v_customers);
  GET DIAGNOSTICS v_customer_count = ROW_COUNT;

  INSERT INTO public.record_erasure_runs (
    retention_years, cutoff_year, orders, products, files, customers,
    stock_bookings, emails, history_entries, held_back_orders
  ) VALUES (
    v_retention_years, public.fn_record_year(now()) - v_retention_years - 1,
    v_order_count, v_product_count, v_file_count, v_customer_count,
    v_stock_count, v_email_count, v_history_count, coalesce(array_length(v_held, 1), 0)
  )
  RETURNING * INTO v_run;

  RETURN v_run;
END;
$$;

ALTER FUNCTION "public"."fn_erase_expired_records"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_erase_expired_records"() FROM PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."fn_erase_expired_records"() TO "service_role";

-- ── The daily run ────────────────────────────────────────────────────────────
-- 02:00 UTC, while nobody works. Scheduling under an existing name replaces
-- the job, so re-running this is harmless.

SELECT "cron"."schedule"('erase_expired_records', '0 2 * * *', 'SELECT public.fn_erase_expired_records()');
