-- Business audit export (MKS-6): the document an admin hands a tax auditor.
--
--   fn_audit_export_class   which entries are business transactions: an
--                           entry's transaction name and group, or no row
--   export_business_audit   the document for a period: the statement, the
--                           exported entries and the records they name
--
-- Which transactions are exported is the "Audit export" column of the Notion
-- list *GoBD business transactions*; fn_audit_export_class is that column, and
-- changes with it, by a migration. Every entry stays recorded and protected
-- alike: the export is the one place that tells a business transaction from
-- an entry about the shop's internal handling.
--
-- export_business_audit is STABLE, so it cannot write: producing an export
-- changes nothing and leaves no history entry. One call is one statement, so
-- every part of the document is read at the same moment.

-- ── fn_audit_export_class ────────────────────────────────────────────────────

/**
 * An entry's transaction name, as the Notion list names it, and its group —
 * or no row for an entry that is not exported. The name is the stored event,
 * except where the database stores several of the list's rows as one event:
 * SETTINGS_CHANGED is one row per changed field (an order's term, or a
 * product's setting) and CANCELLED is the order's cancellation.
 *
 * Every value of history_event is named here, exported or not. An event that
 * is not raises, so an event added later fails the export (and the test that
 * calls this for every value) instead of being left out unnoticed.
 *
 * An order's SETTINGS_CHANGED names its field in meta. A field this function
 * does not know is still a term of the order: it is exported under the stored
 * event's own name rather than left out.
 */
CREATE OR REPLACE FUNCTION "public"."fn_audit_export_class"(
    "p_event" "public"."history_event",
    "p_product_id" "uuid",
    "p_meta" "jsonb"
) RETURNS TABLE("transaction_name" "text", "group_key" "text")
    LANGUAGE "plpgsql" IMMUTABLE PARALLEL SAFE
    SET "search_path" = ''
    AS $$
BEGIN
  CASE
    WHEN p_event IN ('ORDER_CREATED', 'PROCESSING_STARTED', 'ORDER_FINISHED', 'ORDER_BILLED',
                     'ORDER_CLOSED_CASH', 'ORDER_REOPENED') THEN
      transaction_name := p_event::text;
      group_key := 'order_lifecycle';
    WHEN p_event = 'CANCELLED' THEN
      transaction_name := 'ORDER_CANCELLED';
      group_key := 'order_lifecycle';

    WHEN p_event = 'SETTINGS_CHANGED' AND p_product_id IS NULL THEN
      transaction_name := CASE p_meta->>'field'
        WHEN 'deadline' THEN 'ORDER_DEADLINE_CHANGED'
        WHEN 'delivery' THEN 'ORDER_DELIVERY_CHANGED'
        WHEN 'priority' THEN 'ORDER_PRIORITY_CHANGED'
        WHEN 'payment_method' THEN 'ORDER_PAYMENT_METHOD_CHANGED'
        ELSE p_event::text
      END;
      group_key := 'order_terms';
    WHEN p_event = 'ORDER_BILLING_NOTE_CHANGED' THEN
      transaction_name := p_event::text;
      group_key := 'order_terms';

    WHEN p_event = 'SETTINGS_CHANGED' THEN
      transaction_name := 'PRODUCT_SETTINGS_CHANGED';
      group_key := 'products';
    WHEN p_event IN ('PRODUCT_CREATED', 'PRODUCT_UPDATED', 'PRODUCT_CANCELLED', 'PREPRESS_READY',
                     'PRODUCTION_READY_SET', 'EMERGENCY_TRIGGERED', 'RETURNED_TO_PREPRESS', 'MARKED_DONE') THEN
      transaction_name := p_event::text;
      group_key := 'products';

    WHEN p_event IN ('CUSTOMER_APPROVAL_REQUESTED', 'CUSTOMER_APPROVAL_GRANTED',
                     'CUSTOMER_APPROVAL_CHANGES_REQUESTED', 'CUSTOMER_APPROVAL_EXPIRED',
                     'CUSTOMER_APPROVAL_WITHDRAWN') THEN
      transaction_name := p_event::text;
      group_key := 'customer_approval';

    WHEN p_event = 'TIME_LOGGED' THEN
      transaction_name := p_event::text;
      group_key := 'worked_time';

    WHEN p_event IN ('FILE_ADDED', 'FILE_RENAMED', 'FILE_ROLE_CHANGED') THEN
      transaction_name := p_event::text;
      group_key := 'files';

    WHEN p_event IN ('CUSTOMER_CREATED', 'CUSTOMER_UPDATED') THEN
      transaction_name := p_event::text;
      group_key := 'customers';

    WHEN p_event = 'EMAIL_SENT' THEN
      transaction_name := p_event::text;
      group_key := 'correspondence';

    WHEN p_event IN ('STOCK_AUTO_DEDUCTED', 'STOCK_BOOKED') THEN
      transaction_name := p_event::text;
      group_key := 'stock';

    -- Recorded, not exported: the shop's internal handling.
    WHEN p_event IN ('ORDER_ARCHIVED', 'ASSIGNEE_CHANGED', 'EMAIL_FAILED', 'EMAIL_BOUNCED') THEN
      RETURN;
    -- Not exported: nothing writes them any more.
    WHEN p_event IN ('ERP_EXPORTED', 'ROLLED_BACK', 'PRODUCT_DELETED', 'FILE_REMOVED', 'TIME_LOG_DELETED',
                     'CUSTOMER_APPROVAL_ACTIVATED', 'CUSTOMER_APPROVAL_DEACTIVATED',
                     'CUSTOMER_APPROVAL_BYPASSED') THEN
      RETURN;

    ELSE
      RAISE EXCEPTION 'fn_audit_export_class: event % is not classified for the audit export', p_event;
  END CASE;

  RETURN NEXT;
END;
$$;

ALTER FUNCTION "public"."fn_audit_export_class"("public"."history_event", "uuid", "jsonb") OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_audit_export_class"("public"."history_event", "uuid", "jsonb")
    FROM PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."fn_audit_export_class"("public"."history_event", "uuid", "jsonb") TO "service_role";

-- ── export_business_audit ────────────────────────────────────────────────────

/**
 * The document for one export, as one JSON value:
 *
 *   statement        produced_at, produced_by (id, name), from, to, groups
 *                    (those included), groups_left_out, counts (rows per key)
 *   entries          the exported entries, oldest first: every history column
 *                    plus transaction_name and group_key
 *   orders           every order an exported entry names
 *   products         all products of those orders, each with its
 *                    specification (fn_product_snapshot)
 *   customers        the customers of those orders, and every customer an
 *                    exported entry names
 *   files, product_files, time_logs, approval_requests (without the link
 *   token's hash, and without the address and browser the customer answered
 *   from, which are no business record), approval_request_files, sent_emails
 *                    what belongs to those orders and their products
 *   stamp_models, textile_variants
 *                    every stock item an exported entry names; a variant with
 *                    its model's and brand's name
 *   users            id and name of everyone the rows above name
 *   erasure_runs     every run of the record erasure, whatever the period
 *
 * An exported entry is one fn_audit_export_class classifies, dated inside the
 * period, in one of the groups asked for. The period is whole days in the
 * shop's time zone, p_from and p_to both inclusive. Records are exported as
 * they stand now, and an order is never exported in part. The groups narrow
 * the entries; the records follow from the entries that remain.
 *
 * Admins only; the service role (no user) may call it too. Refuses a period
 * whose start lies after its end, and a group key that is not one of the nine.
 */
CREATE OR REPLACE FUNCTION "public"."export_business_audit"("p_from" "date", "p_to" "date", "p_groups" "text"[])
    RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  c_groups CONSTANT text[] := ARRAY['order_lifecycle', 'order_terms', 'products', 'customer_approval',
                                    'worked_time', 'files', 'customers', 'correspondence', 'stock'];
  v_entries            jsonb;
  v_orders             jsonb;
  v_products           jsonb;
  v_customers          jsonb;
  v_files              jsonb;
  v_product_files      jsonb;
  v_time_logs          jsonb;
  v_approval_requests  jsonb;
  v_approval_files     jsonb;
  v_sent_emails        jsonb;
  v_stamp_models       jsonb;
  v_textile_variants   jsonb;
  v_users              jsonb;
  v_erasure_runs       jsonb;
BEGIN
  -- The service role has no user; a signed-in caller must be an admin.
  IF auth.uid() IS NOT NULL AND public.current_user_role() NOT IN ('ADMIN', 'SUPER_ADMIN') THEN
    RAISE EXCEPTION 'export_business_audit: only admins may export the business records'
      USING ERRCODE = '42501';
  END IF;

  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to THEN
    RAISE EXCEPTION 'export_business_audit: the period must start on or before its end'
      USING ERRCODE = '22023';
  END IF;

  IF p_groups IS NULL OR NOT (p_groups <@ c_groups) THEN
    RAISE EXCEPTION 'export_business_audit: unknown group in %', p_groups
      USING ERRCODE = '22023';
  END IF;

  WITH entries AS (
    SELECT h.*, c.transaction_name, c.group_key
    FROM public.history h
    CROSS JOIN LATERAL public.fn_audit_export_class(h.event_type, h.product_id, h.meta) c
    WHERE h.created_at >= (p_from::timestamp AT TIME ZONE 'Europe/Berlin')
      AND h.created_at < ((p_to + 1)::timestamp AT TIME ZONE 'Europe/Berlin')
      AND c.group_key = ANY (p_groups)
  ),
  export_orders AS (
    SELECT o.* FROM public.orders o
    WHERE o.id IN (SELECT e.order_id FROM entries e)
  ),
  export_products AS (
    SELECT p.* FROM public.products p
    WHERE p.order_id IN (SELECT o.id FROM export_orders o)
  ),
  export_customers AS (
    SELECT c.* FROM public.customers c
    WHERE c.id IN (SELECT o.customer_id FROM export_orders o)
       OR c.id IN (SELECT e.customer_id FROM entries e)
  ),
  export_files AS (
    SELECT f.* FROM public.files f
    WHERE f.order_id IN (SELECT o.id FROM export_orders o)
  ),
  export_product_files AS (
    SELECT pf.* FROM public.product_files pf
    WHERE pf.product_id IN (SELECT p.id FROM export_products p)
  ),
  export_time_logs AS (
    SELECT t.* FROM public.product_time_logs t
    WHERE t.product_id IN (SELECT p.id FROM export_products p)
  ),
  export_requests AS (
    SELECT r.* FROM public.product_approval_requests r
    WHERE r.product_id IN (SELECT p.id FROM export_products p)
  ),
  export_request_files AS (
    SELECT rf.* FROM public.product_approval_request_files rf
    WHERE rf.request_id IN (SELECT r.id FROM export_requests r)
  ),
  export_sent_emails AS (
    SELECT s.* FROM public.sent_emails s
    WHERE s.order_id IN (SELECT o.id FROM export_orders o)
  ),
  export_stamp_models AS (
    SELECT m.* FROM public.stamp_models m
    WHERE m.id IN (SELECT e.stamp_model_id FROM entries e)
  ),
  export_textile_variants AS (
    SELECT v.*, tm.name AS model_name, tb.name AS brand_name
    FROM public.textile_variants v
    JOIN public.textile_models tm ON tm.id = v.model_id
    JOIN public.textile_brands tb ON tb.id = tm.brand_id
    WHERE v.id IN (SELECT e.textile_variant_id FROM entries e)
  ),
  named_users AS (
    SELECT auth.uid() AS id
    UNION SELECT e.user_id FROM entries e
    UNION SELECT o.created_by FROM export_orders o
    UNION SELECT p.assignee_id FROM export_products p
    UNION SELECT f.created_by FROM export_files f
    UNION SELECT t.user_id FROM export_time_logs t
    UNION SELECT t.created_by FROM export_time_logs t
    UNION SELECT r.requested_by FROM export_requests r
    UNION SELECT r.settled_by FROM export_requests r
  )
  SELECT
    (SELECT COALESCE(jsonb_agg(to_jsonb(e) ORDER BY e.created_at, e.id), '[]') FROM entries e),
    (SELECT COALESCE(jsonb_agg(to_jsonb(o) ORDER BY o.order_number), '[]') FROM export_orders o),
    (SELECT COALESCE(jsonb_agg(
              to_jsonb(p) || jsonb_build_object('specification', public.fn_product_snapshot(p.id))
              ORDER BY p.product_number, p.id), '[]')
     FROM export_products p),
    (SELECT COALESCE(jsonb_agg(to_jsonb(c) ORDER BY c.name, c.id), '[]') FROM export_customers c),
    (SELECT COALESCE(jsonb_agg(to_jsonb(f) ORDER BY f.created_at, f.id), '[]') FROM export_files f),
    (SELECT COALESCE(jsonb_agg(to_jsonb(pf) ORDER BY pf.created_at, pf.id), '[]') FROM export_product_files pf),
    (SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.created_at, t.id), '[]') FROM export_time_logs t),
    (SELECT COALESCE(jsonb_agg(to_jsonb(r) - 'token_hash' - 'responded_ip' - 'responded_user_agent'
                               ORDER BY r.created_at, r.id), '[]')
     FROM export_requests r),
    (SELECT COALESCE(jsonb_agg(to_jsonb(rf) ORDER BY rf.request_id, rf.file_id), '[]') FROM export_request_files rf),
    (SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.sent_at, s.id), '[]') FROM export_sent_emails s),
    (SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY m.name, m.id), '[]') FROM export_stamp_models m),
    (SELECT COALESCE(jsonb_agg(to_jsonb(v) ORDER BY v.brand_name, v.model_name, v.sort_order, v.id), '[]')
     FROM export_textile_variants v),
    (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name) ORDER BY u.name, u.id), '[]')
     FROM public.users u WHERE u.id IN (SELECT n.id FROM named_users n)),
    (SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r.ran_at, r.id), '[]') FROM public.record_erasure_runs r)
  INTO v_entries, v_orders, v_products, v_customers, v_files, v_product_files, v_time_logs,
       v_approval_requests, v_approval_files, v_sent_emails, v_stamp_models, v_textile_variants,
       v_users, v_erasure_runs;

  RETURN jsonb_build_object(
    'statement', jsonb_build_object(
      'produced_at', now(),
      'produced_by', (SELECT jsonb_build_object('id', u.id, 'name', u.name) FROM public.users u WHERE u.id = auth.uid()),
      'from', p_from,
      'to', p_to,
      'groups', to_jsonb(ARRAY(SELECT g FROM unnest(c_groups) WITH ORDINALITY AS t(g, n)
                               WHERE g = ANY (p_groups) ORDER BY n)),
      'groups_left_out', to_jsonb(ARRAY(SELECT g FROM unnest(c_groups) WITH ORDINALITY AS t(g, n)
                                        WHERE NOT (g = ANY (p_groups)) ORDER BY n)),
      'counts', jsonb_build_object(
        'entries', jsonb_array_length(v_entries),
        'orders', jsonb_array_length(v_orders),
        'products', jsonb_array_length(v_products),
        'customers', jsonb_array_length(v_customers),
        'files', jsonb_array_length(v_files),
        'product_files', jsonb_array_length(v_product_files),
        'time_logs', jsonb_array_length(v_time_logs),
        'approval_requests', jsonb_array_length(v_approval_requests),
        'approval_request_files', jsonb_array_length(v_approval_files),
        'sent_emails', jsonb_array_length(v_sent_emails),
        'stamp_models', jsonb_array_length(v_stamp_models),
        'textile_variants', jsonb_array_length(v_textile_variants),
        'users', jsonb_array_length(v_users),
        'erasure_runs', jsonb_array_length(v_erasure_runs)
      )
    ),
    'entries', v_entries,
    'orders', v_orders,
    'products', v_products,
    'customers', v_customers,
    'files', v_files,
    'product_files', v_product_files,
    'time_logs', v_time_logs,
    'approval_requests', v_approval_requests,
    'approval_request_files', v_approval_files,
    'sent_emails', v_sent_emails,
    'stamp_models', v_stamp_models,
    'textile_variants', v_textile_variants,
    'users', v_users,
    'erasure_runs', v_erasure_runs
  );
END;
$$;

ALTER FUNCTION "public"."export_business_audit"("date", "date", "text"[]) OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."export_business_audit"("date", "date", "text"[]) FROM PUBLIC, "anon";

GRANT EXECUTE ON FUNCTION "public"."export_business_audit"("date", "date", "text"[]) TO "authenticated";
GRANT EXECUTE ON FUNCTION "public"."export_business_audit"("date", "date", "text"[]) TO "service_role";
