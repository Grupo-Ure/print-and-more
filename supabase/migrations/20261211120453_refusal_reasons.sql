-- 20261211120453_refusal_reasons.sql — a refusal the user can act on names its reason (MKS-141)
--
-- The app shows its own sentence for every failure and never the text of the
-- failure itself. Most refusals of the database mean a defect in the app and
-- get the generic sentence of the action that failed. A few carry a reason
-- the user should hear: someone else changed the record first, the stock
-- does not cover the booking, the customer has no email address. The app has
-- to tell those apart without reading the English message, so each of them
-- now states its reason as the exception's HINT — a fixed word the app
-- matches on:
--
--   RECORD_CHANGED          the record is no longer in the state the action
--                           needs (released, closed, cancelled, deleted, …):
--                           the user was looking at a stale view
--   APPROVAL_REQUEST_CLOSED the approval round was answered, expired or
--                           withdrawn in the meantime
--   CUSTOMER_EMAIL_MISSING  an approval is asked of a customer without an
--                           email address
--   INSUFFICIENT_STOCK      a release's deductions exceed the stock; the
--                           short targets stay in DETAIL
--   STOCK_EXCEEDED          an outbound booking exceeds the available stock;
--                           DETAIL holds what is available
--   NOT_ALLOWED             the action needs a role the caller does not have
--
-- The reason travels as the HINT, not as the SQLSTATE: every guard keeps
-- raising P0001 (or 42501 where it did), so a guard's refusal is still told
-- apart from a row-level security refusal by its code. Messages, conditions
-- and everything else in these functions are unchanged — each function below
-- is its current definition with `USING HINT` added to the refusals named
-- above. Refusals without a hint are the ones only a defect can cause.

/**
 * Cancels an order: every product not yet cancelled is cancelled and the
 * order archived, in one transaction — both happen or neither does. Writes
 * CANCELLED with the order's full content as it stood (meta.before); the
 * triggers add a PRODUCT_CANCELLED per product and the ORDER_ARCHIVED, all
 * under the cancel's action id.
 *
 * Runs as the owner, which the guards let through, so it refuses what they
 * refuse a direct write: a billed order (its status is final and the app
 * offers no cancel), and a finished order that still has a product to cancel
 * (a closed order's products keep is_cancelled). A signed-in session is
 * required: the function is for the app, as delete_quote is.
 *
 * @raises when there is no session, the order does not exist, it is billed,
 *   or it is finished with a product not yet cancelled.
 */
CREATE OR REPLACE FUNCTION "public"."cancel_order"("p_order_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  v_status public.order_status;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'cancel_order requires a signed-in user';
  END IF;

  SELECT o.status INTO v_status
  FROM public.orders o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Order (%) does not exist', p_order_id USING HINT = 'RECORD_CHANGED';
  END IF;

  IF v_status = 'BILLED' THEN
    RAISE EXCEPTION 'Order (%) has been billed and cannot be cancelled', p_order_id USING HINT = 'RECORD_CHANGED';
  END IF;

  IF v_status = 'FINISHED'
     AND EXISTS (SELECT 1 FROM public.products p WHERE p.order_id = p_order_id AND NOT p.is_cancelled) THEN
    RAISE EXCEPTION
      'Order (%) is finished; its products are part of the record and cannot be cancelled',
      p_order_id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  PERFORM public.fn_write_history(
    'CANCELLED',
    jsonb_build_object('order_id', p_order_id),
    jsonb_build_object('before', public.fn_order_snapshot(p_order_id))
  );

  UPDATE public.products SET is_cancelled = true
  WHERE order_id = p_order_id AND NOT is_cancelled;

  UPDATE public.orders SET is_archived = true
  WHERE id = p_order_id AND NOT is_archived;
END;
$$;

/**
 * Deletes a quote with everything under it, its history included — the one
 * order deletion the app offers (the sidebar's row menu). Refuses any other
 * status. Runs as the owner, so it passes the record guards and may delete
 * history, which no app login can. The products and files are deleted first
 * so that fn_forget_history removes their entries and refuses what may not go
 * (a product that took stock); then the order's remaining entries, then the
 * order. Nothing of a deleted quote remains in `history`. A signed-in session
 * is required: the function is for the app, not for a key.
 *
 * @raises when there is no session, the order does not exist, it is not a
 *   quote, or one of its products has taken stock.
 */
CREATE OR REPLACE FUNCTION "public"."delete_quote"("p_order_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  current_status public.order_status;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'delete_quote requires a signed-in user';
  END IF;

  SELECT status INTO current_status
  FROM public.orders WHERE id = p_order_id
  FOR UPDATE;

  IF current_status IS NULL THEN
    RAISE EXCEPTION 'Order (%) does not exist', p_order_id USING HINT = 'RECORD_CHANGED';
  END IF;

  IF current_status <> 'QUOTE' THEN
    RAISE EXCEPTION
      'Order (%) is % and cannot be deleted; only a quote can',
      p_order_id, current_status
      USING HINT = 'RECORD_CHANGED';
  END IF;

  DELETE FROM public.products WHERE order_id = p_order_id;
  DELETE FROM public.files WHERE order_id = p_order_id;
  DELETE FROM public.history WHERE order_id = p_order_id;
  DELETE FROM public.orders WHERE id = p_order_id;
END;
$$;

/**
 * Creates a product or changes its specification, in one transaction: the
 * parent row, its children and the history entry are written together or
 * not at all.
 *
 *   p_product   {"id"?, "order_id", "department", "type", "quantity",
 *               "notes", "sort_order"} — without an id the product is
 *               created; with one, its type, quantity, notes and sort_order
 *               are written (order_id and department are the product's own
 *               and are not changed).
 *   p_child     the typed child row of a single-child type, without
 *               product_id. Null for a textile batch.
 *   p_garments  a textile batch's garment lines, p_designs its designs —
 *               arrays of rows without id and product_id. Null for every
 *               other type.
 *
 * The specification is saved as a whole (decision 8): the children are
 * replaced by what is handed in, and a change of type moves the product to
 * the new type's child table. A create writes PRODUCT_CREATED with the full
 * content; a change writes PRODUCT_UPDATED with the content before and after,
 * and nothing when the save changed nothing. The client validates the form
 * with the type's Zod schema and maps it to rows; this takes the mapped rows,
 * and the tables' own constraints hold as for any write.
 *
 * Runs as the owner, whom the guards let through, so it refuses what they
 * refuse a direct write: a product on a finished or billed order, and one
 * awaiting approval, in production or done. A signed-in session is required:
 * the function is for the app, as cancel_order is.
 *
 * Its search_path names `public` where the other functions of this stream
 * leave it empty: the triggers of the base schema that fire on the inserts
 * it makes (fn_generate_product_number, fn_check_product_type) name their
 * tables unqualified and set no path of their own, so they resolve them
 * through the caller's. Everything written here is schema-qualified all the
 * same. fn_insert_product_rows carries the same path for the same reason.
 *
 * @returns the product's id.
 * @raises when there is no session, the type is unknown, the rows do not fit
 *   the type, the order or product does not exist, the order is closed, or
 *   the product's specification is locked.
 */
CREATE OR REPLACE FUNCTION "public"."save_product"(
    "p_product" "jsonb",
    "p_child" "jsonb" DEFAULT NULL,
    "p_garments" "jsonb" DEFAULT NULL,
    "p_designs" "jsonb" DEFAULT NULL
) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = "public", "pg_temp"
    AS $$
DECLARE
  v_product_id    uuid := (p_product->>'id')::uuid;
  v_type          text := p_product->>'type';
  v_is_textile    boolean;
  v_child_table   text;
  v_child         jsonb := NULLIF(p_child, 'null'::jsonb);
  v_garments      jsonb := NULLIF(p_garments, 'null'::jsonb);
  v_designs       jsonb := NULLIF(p_designs, 'null'::jsonb);
  v_order_id      uuid;
  v_order_status  public.order_status;
  v_current       RECORD;
  v_before        jsonb;
  v_after         jsonb;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'save_product requires a signed-in user';
  END IF;

  IF v_type IS NULL THEN
    RAISE EXCEPTION 'save_product: the product has no type';
  END IF;

  v_is_textile := v_type = 'TEXTILE_GARMENT';
  v_child_table := public.fn_child_table_for_type(v_type);

  IF v_is_textile THEN
    v_garments := COALESCE(v_garments, '[]'::jsonb);
    v_designs := COALESCE(v_designs, '[]'::jsonb);
    IF v_child IS NOT NULL
       OR jsonb_typeof(v_garments) <> 'array'
       OR jsonb_typeof(v_designs) <> 'array' THEN
      RAISE EXCEPTION 'save_product: a textile batch takes garment lines and designs, not a child row';
    END IF;
  ELSIF v_child_table IS NULL THEN
    RAISE EXCEPTION 'save_product: unknown product type %', v_type;
  ELSIF v_child IS NULL
        OR jsonb_typeof(v_child) <> 'object'
        OR v_garments IS NOT NULL
        OR v_designs IS NOT NULL THEN
    RAISE EXCEPTION 'save_product: a % product takes one child row, not garment lines or designs', v_type;
  END IF;

  IF v_product_id IS NULL THEN
    -- Create.
    v_order_id := (p_product->>'order_id')::uuid;

    SELECT o.status INTO v_order_status
    FROM public.orders o
    WHERE o.id = v_order_id
    FOR UPDATE;

    IF v_order_status IS NULL THEN
      RAISE EXCEPTION 'Order (%) does not exist', v_order_id USING HINT = 'RECORD_CHANGED';
    END IF;

    IF v_order_status IN ('FINISHED', 'BILLED') THEN
      RAISE EXCEPTION 'Order (%) is closed (%); no product can be added', v_order_id, v_order_status USING HINT = 'RECORD_CHANGED';
    END IF;

    INSERT INTO public.products (order_id, department, type, quantity, notes, sort_order)
    VALUES (
      v_order_id,
      (p_product->>'department')::public.department,
      v_type,
      (p_product->>'quantity')::integer,
      p_product->>'notes',
      COALESCE((p_product->>'sort_order')::integer, 0)
    )
    RETURNING id INTO v_product_id;
  ELSE
    -- Change.
    SELECT p.order_id, p.type, p.status INTO v_current
    FROM public.products p
    WHERE p.id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product (%) does not exist', v_product_id USING HINT = 'RECORD_CHANGED';
    END IF;

    IF v_current.status IN ('AWAITING_APPROVAL', 'IN_PRODUCTION', 'DONE') THEN
      RAISE EXCEPTION
        'Product (%) has been released (%); its specification is locked',
        v_product_id, v_current.status
        USING HINT = 'RECORD_CHANGED';
    END IF;

    IF public.fn_order_is_closed(v_current.order_id) THEN
      RAISE EXCEPTION
        'Product (%) belongs to a closed order; its specification is locked',
        v_product_id
        USING HINT = 'RECORD_CHANGED';
    END IF;

    v_before := public.fn_product_snapshot(v_product_id);

    UPDATE public.products p
    SET type = v_type,
        quantity = (p_product->>'quantity')::integer,
        notes = p_product->>'notes',
        sort_order = COALESCE((p_product->>'sort_order')::integer, p.sort_order)
    WHERE p.id = v_product_id;

    -- The children as they stood go, from the table of the type the product
    -- had; what was handed in replaces them below.
    IF v_current.type = 'TEXTILE_GARMENT' THEN
      DELETE FROM public.textile_garments g WHERE g.product_id = v_product_id;
      DELETE FROM public.textile_designs d WHERE d.product_id = v_product_id;
    ELSE
      EXECUTE format(
        'DELETE FROM public.%I c WHERE c.product_id = $1',
        public.fn_child_table_for_type(v_current.type)
      ) USING v_product_id;
    END IF;
  END IF;

  IF v_is_textile THEN
    PERFORM public.fn_insert_product_rows('textile_garments', v_product_id, v_garments);
    PERFORM public.fn_insert_product_rows('textile_designs', v_product_id, v_designs);
  ELSE
    PERFORM public.fn_insert_product_rows(v_child_table, v_product_id, jsonb_build_array(v_child));
  END IF;

  IF v_before IS NULL THEN
    PERFORM public.fn_record_product_created(v_product_id);
  ELSE
    v_after := public.fn_product_snapshot(v_product_id);
    IF public.fn_product_snapshot_comparable(v_after)
       IS DISTINCT FROM public.fn_product_snapshot_comparable(v_before) THEN
      PERFORM public.fn_write_history(
        'PRODUCT_UPDATED',
        jsonb_build_object('product_id', v_product_id),
        jsonb_build_object('before', v_before, 'after', v_after)
      );
    END IF;
  END IF;

  RETURN v_product_id;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."release_to_production"("product_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  actor          uuid := auth.uid();
  product        RECORD;
  newest_status  public.approval_request_status;
  deductions     jsonb;
BEGIN
  IF actor IS NULL THEN
    RAISE EXCEPTION 'release_to_production: a signed-in user is required';
  END IF;

  SELECT p.id, p.order_id, p.status, p.is_cancelled, p.deadline,
         o.order_number, o.status AS order_status, o.deadline AS order_deadline
  INTO product
  FROM public.products p
  JOIN public.orders o ON o.id = p.order_id
  WHERE p.id = release_to_production.product_id
  FOR UPDATE OF p;

  IF product.id IS NULL THEN
    RAISE EXCEPTION 'release_to_production: product % does not exist', release_to_production.product_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.is_cancelled THEN
    RAISE EXCEPTION 'release_to_production: product % is cancelled', product.id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.status <> 'PREPRESS' THEN
    RAISE EXCEPTION 'release_to_production: product % is % and must be in PREPRESS', product.id, product.status USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.order_status = 'QUOTE' THEN
    RAISE EXCEPTION 'release_to_production: order % is still a quote', product.order_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF COALESCE(product.deadline, product.order_deadline) IS NULL THEN
    RAISE EXCEPTION 'release_to_production: product % has no deadline', product.id;
  END IF;

  SELECT r.status INTO newest_status
  FROM public.product_approval_requests r
  WHERE r.product_id = product.id
  ORDER BY r.round DESC
  LIMIT 1;

  IF newest_status IS NOT NULL AND newest_status <> 'APPROVED' THEN
    RAISE EXCEPTION 'release_to_production: the newest approval round of product % is %', product.id, newest_status USING HINT = 'RECORD_CHANGED';
  END IF;

  deductions := public.fn_production_deductions(product.id);
  IF jsonb_array_length(deductions) > 0 THEN
    PERFORM public.fn_book_production_deductions(
      deductions,
      'Automatic on production release ' || product.order_number,
      false
    );
  END IF;

  -- As the owner, past fn_refuse_direct_release.
  UPDATE public.products SET status = 'IN_PRODUCTION' WHERE id = product.id;

  PERFORM public.fn_write_history(
    'PRODUCTION_READY_SET',
    jsonb_build_object('order_id', product.order_id, 'product_id', product.id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION "public"."force_release_to_production"("product_id" "uuid", "reason" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  actor         uuid := auth.uid();
  clean_reason  text := NULLIF(btrim(force_release_to_production.reason), '');
  product       RECORD;
  deductions    jsonb;
  booking       jsonb := jsonb_build_object('ok', true, 'shortages', '[]'::jsonb);
BEGIN
  IF actor IS NULL THEN
    RAISE EXCEPTION 'force_release_to_production: a signed-in user is required';
  END IF;
  IF public.current_user_role() IS DISTINCT FROM 'ADMIN'
     AND public.current_user_role() IS DISTINCT FROM 'SUPER_ADMIN' THEN
    RAISE EXCEPTION 'force_release_to_production: only an admin may force a release' USING HINT = 'NOT_ALLOWED';
  END IF;
  IF clean_reason IS NULL THEN
    RAISE EXCEPTION 'force_release_to_production: a reason is required';
  END IF;

  SELECT p.id, p.order_id, p.status, p.is_cancelled, o.order_number, o.status AS order_status
  INTO product
  FROM public.products p
  JOIN public.orders o ON o.id = p.order_id
  WHERE p.id = force_release_to_production.product_id
  FOR UPDATE OF p;

  IF product.id IS NULL THEN
    RAISE EXCEPTION 'force_release_to_production: product % does not exist', force_release_to_production.product_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.is_cancelled THEN
    RAISE EXCEPTION 'force_release_to_production: product % is cancelled', product.id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.status NOT IN ('IN_SETUP', 'PREPRESS') THEN
    RAISE EXCEPTION 'force_release_to_production: product % is % and must be in IN_SETUP or PREPRESS', product.id, product.status USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.order_status = 'QUOTE' THEN
    RAISE EXCEPTION 'force_release_to_production: order % is still a quote', product.order_id USING HINT = 'RECORD_CHANGED';
  END IF;

  deductions := public.fn_production_deductions(product.id);
  IF jsonb_array_length(deductions) > 0 THEN
    booking := public.fn_book_production_deductions(
      deductions,
      'Automatic on production release ' || product.order_number,
      true
    );
  END IF;

  -- As the owner, past fn_refuse_direct_release.
  UPDATE public.products SET status = 'IN_PRODUCTION' WHERE id = product.id;

  PERFORM public.fn_write_history(
    'EMERGENCY_TRIGGERED',
    jsonb_build_object('order_id', product.order_id, 'product_id', product.id),
    jsonb_build_object('shortages', booking->'shortages'),
    clean_reason
  );
END;
$$;

CREATE OR REPLACE FUNCTION "public"."create_approval_request"(
    "request_id" "uuid",
    "product_id" "uuid",
    "file_ids" "uuid"[],
    "storage_paths" "text"[],
    "message" "text" DEFAULT NULL,
    "mailed" boolean DEFAULT true
) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  actor           uuid := auth.uid();
  product         RECORD;
  customer_email  text;
  next_round      smallint;
  token           text;
  valid_days      integer;
  expiry          timestamp with time zone;
BEGIN
  IF actor IS NULL THEN
    RAISE EXCEPTION 'create_approval_request: a signed-in user is required';
  END IF;
  IF create_approval_request.request_id IS NULL OR create_approval_request.product_id IS NULL THEN
    RAISE EXCEPTION 'create_approval_request: request_id and product_id are required';
  END IF;
  IF COALESCE(cardinality(create_approval_request.file_ids), 0) = 0 THEN
    RAISE EXCEPTION 'create_approval_request: at least one file is required';
  END IF;
  IF COALESCE(cardinality(create_approval_request.storage_paths), 0) <> cardinality(create_approval_request.file_ids) THEN
    RAISE EXCEPTION 'create_approval_request: one storage path per file is required';
  END IF;

  SELECT p.id, p.order_id, p.status, p.is_cancelled
  INTO product
  FROM public.products p
  WHERE p.id = create_approval_request.product_id
  FOR UPDATE;

  IF product.id IS NULL THEN
    RAISE EXCEPTION 'create_approval_request: product % does not exist', create_approval_request.product_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.is_cancelled THEN
    RAISE EXCEPTION 'create_approval_request: product % is cancelled', product.id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF product.status <> 'PREPRESS' THEN
    RAISE EXCEPTION 'create_approval_request: product % is % and must be in PREPRESS', product.id, product.status USING HINT = 'RECORD_CHANGED';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.product_approval_requests r
    WHERE r.product_id = product.id AND r.status = 'PENDING'
  ) THEN
    RAISE EXCEPTION 'create_approval_request: product % already has a pending request', product.id USING HINT = 'RECORD_CHANGED';
  END IF;

  IF create_approval_request.mailed THEN
    SELECT c.email INTO customer_email
    FROM public.orders o
    JOIN public.customers c ON c.id = o.customer_id
    WHERE o.id = product.order_id;

    IF customer_email IS NULL OR btrim(customer_email) = '' THEN
      RAISE EXCEPTION 'create_approval_request: the customer of order % has no email address', product.order_id USING HINT = 'CUSTOMER_EMAIL_MISSING';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM unnest(create_approval_request.file_ids) AS wanted(file_id)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.files f WHERE f.id = wanted.file_id AND f.order_id = product.order_id
    )
  ) THEN
    RAISE EXCEPTION 'create_approval_request: every file must belong to order %', product.order_id;
  END IF;

  SELECT COALESCE(MAX(r.round), 0) + 1 INTO next_round
  FROM public.product_approval_requests r
  WHERE r.product_id = product.id;

  SELECT s.expiry_days INTO valid_days
  FROM public.customer_approval_settings s
  WHERE s.id;
  expiry := now() + make_interval(days => COALESCE(valid_days, 14));

  token := encode(extensions.gen_random_bytes(32), 'hex');

  INSERT INTO public.product_approval_requests (
    id, product_id, round, message, token_hash, status, mailed, expires_at, requested_by
  ) VALUES (
    create_approval_request.request_id,
    product.id,
    next_round,
    NULLIF(btrim(create_approval_request.message), ''),
    encode(sha256(convert_to(token, 'UTF8')), 'hex'),
    'PENDING',
    create_approval_request.mailed,
    expiry,
    actor
  );

  INSERT INTO public.product_approval_request_files (request_id, file_id, storage_path)
  SELECT create_approval_request.request_id, wanted.file_id, wanted.storage_path
  FROM unnest(create_approval_request.file_ids, create_approval_request.storage_paths) AS wanted(file_id, storage_path);

  -- As the owner, past the lock guards and fn_refuse_awaiting_without_request
  -- (the PENDING row above is what it looks for).
  UPDATE public.products SET status = 'AWAITING_APPROVAL' WHERE id = product.id;

  PERFORM public.fn_write_history(
    'CUSTOMER_APPROVAL_REQUESTED',
    jsonb_build_object('order_id', product.order_id, 'product_id', product.id),
    jsonb_build_object(
      'request_id', create_approval_request.request_id,
      'round', next_round,
      'file_ids', to_jsonb(create_approval_request.file_ids),
      'mailed', create_approval_request.mailed
    )
  );

  IF create_approval_request.mailed THEN
    PERFORM public.queue_email(
      'approval-request',
      product.order_id,
      product.id,
      jsonb_build_object('request_id', create_approval_request.request_id, 'token', token)
    );
  END IF;

  RETURN create_approval_request.request_id;
END;
$$;

/**
 * Records the customer's answer by hand — the customer called or walked in.
 * Moves a PENDING request to APPROVED or CHANGES_REQUESTED, stamps who
 * recorded it and when; everything that follows on the product is
 * fn_approval_request_closed's. A request for changes needs a note, as it
 * does on the customer's page. Refuses a request that is not PENDING.
 */
CREATE OR REPLACE FUNCTION "public"."settle_approval_request"(
    "request_id" "uuid",
    "decision" "public"."approval_request_status",
    "note" "text" DEFAULT NULL
) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  actor           uuid := auth.uid();
  current_status  public.approval_request_status;
  clean_note      text := NULLIF(btrim(settle_approval_request.note), '');
BEGIN
  IF actor IS NULL THEN
    RAISE EXCEPTION 'settle_approval_request: a signed-in user is required';
  END IF;
  IF settle_approval_request.decision NOT IN ('APPROVED', 'CHANGES_REQUESTED') THEN
    RAISE EXCEPTION 'settle_approval_request: the decision must be APPROVED or CHANGES_REQUESTED';
  END IF;
  IF settle_approval_request.decision = 'CHANGES_REQUESTED' AND clean_note IS NULL THEN
    RAISE EXCEPTION 'settle_approval_request: a request for changes needs a note';
  END IF;

  SELECT r.status INTO current_status
  FROM public.product_approval_requests r
  WHERE r.id = settle_approval_request.request_id
  FOR UPDATE;

  IF current_status IS NULL THEN
    RAISE EXCEPTION 'settle_approval_request: request % does not exist', settle_approval_request.request_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF current_status <> 'PENDING' THEN
    RAISE EXCEPTION 'settle_approval_request: request % is % and no longer pending', settle_approval_request.request_id, current_status USING HINT = 'APPROVAL_REQUEST_CLOSED';
  END IF;

  UPDATE public.product_approval_requests
  SET status = settle_approval_request.decision,
      note = clean_note,
      responded_at = now(),
      settled_by = actor
  WHERE id = settle_approval_request.request_id;
END;
$$;

/**
 * Takes an open request back: a wrong file, note or address is corrected by
 * sending a new round. Moves a PENDING request to WITHDRAWN and stamps who
 * did it; fn_approval_request_closed returns the product to pre-press and,
 * for a mailed request, tells the customer the link no longer works.
 */
CREATE OR REPLACE FUNCTION "public"."withdraw_approval_request"("request_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  actor           uuid := auth.uid();
  current_status  public.approval_request_status;
BEGIN
  IF actor IS NULL THEN
    RAISE EXCEPTION 'withdraw_approval_request: a signed-in user is required';
  END IF;

  SELECT r.status INTO current_status
  FROM public.product_approval_requests r
  WHERE r.id = withdraw_approval_request.request_id
  FOR UPDATE;

  IF current_status IS NULL THEN
    RAISE EXCEPTION 'withdraw_approval_request: request % does not exist', withdraw_approval_request.request_id USING HINT = 'RECORD_CHANGED';
  END IF;
  IF current_status <> 'PENDING' THEN
    RAISE EXCEPTION 'withdraw_approval_request: request % is % and no longer pending', withdraw_approval_request.request_id, current_status USING HINT = 'APPROVAL_REQUEST_CLOSED';
  END IF;

  UPDATE public.product_approval_requests
  SET status = 'WITHDRAWN',
      responded_at = now(),
      settled_by = actor
  WHERE id = withdraw_approval_request.request_id;
END;
$$;

/**
 * A manual stock booking from the stock pages: goods in (INBOUND) or out
 * (OUTBOUND) of a stamp model or textile variant. One transaction — the item
 * is locked, the new stock computed and written, and STOCK_BOOKED written
 * through the writer, linked to the item, with the direction, the quantity,
 * the stock before and after, and the note. A new item's first stock is
 * booked through it as well.
 *
 * Admins only: it runs as the owner, past RLS, so it checks the role itself.
 *
 * @returns the item's new stock.
 * @raises when the caller is not a signed-in admin; on an unknown kind or
 *   direction; on a quantity below one; when the item does not exist; when an
 *   outbound booking exceeds the available stock (fn_available_stock).
 */
CREATE OR REPLACE FUNCTION "public"."book_stock"(
    "p_kind" "text",
    "p_item_id" "uuid",
    "p_type" "text",
    "p_quantity" integer,
    "p_note" "text" DEFAULT NULL
) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  stock_before  integer;
  stock_after   integer;
  available     integer;
  links         jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'book_stock: a signed-in user is required';
  END IF;
  IF public.current_user_role() IS DISTINCT FROM 'ADMIN'
     AND public.current_user_role() IS DISTINCT FROM 'SUPER_ADMIN' THEN
    RAISE EXCEPTION 'book_stock: only an admin may book stock' USING HINT = 'NOT_ALLOWED';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('STAMP', 'TEXTILE') THEN
    RAISE EXCEPTION 'book_stock: unknown kind %', p_kind;
  END IF;
  IF p_type IS NULL OR p_type NOT IN ('INBOUND', 'OUTBOUND') THEN
    RAISE EXCEPTION 'book_stock: unknown booking type %', p_type;
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION 'book_stock: the quantity must be at least 1';
  END IF;

  IF p_kind = 'STAMP' THEN
    SELECT m.stock INTO stock_before FROM public.stamp_models m WHERE m.id = p_item_id FOR UPDATE;
    links := jsonb_build_object('stamp_model_id', p_item_id);
  ELSE
    SELECT v.stock INTO stock_before FROM public.textile_variants v WHERE v.id = p_item_id FOR UPDATE;
    links := jsonb_build_object('textile_variant_id', p_item_id);
  END IF;

  IF stock_before IS NULL THEN
    RAISE EXCEPTION 'book_stock: % item % does not exist', p_kind, p_item_id;
  END IF;

  IF p_type = 'OUTBOUND' THEN
    available := public.fn_available_stock(p_kind, p_item_id);
    IF p_quantity > available THEN
      RAISE EXCEPTION 'Quantity exceeds available stock (% available)', available USING HINT = 'STOCK_EXCEEDED', DETAIL = available::text;
    END IF;
    stock_after := stock_before - p_quantity;
  ELSE
    stock_after := stock_before + p_quantity;
  END IF;

  -- As the owner, past fn_refuse_direct_stock_write.
  IF p_kind = 'STAMP' THEN
    UPDATE public.stamp_models SET stock = stock_after WHERE id = p_item_id;
  ELSE
    UPDATE public.textile_variants SET stock = stock_after WHERE id = p_item_id;
  END IF;

  PERFORM public.fn_write_history(
    'STOCK_BOOKED',
    links,
    jsonb_build_object(
      'direction', p_type,
      'quantity', p_quantity,
      'stock_before', stock_before,
      'stock_after', stock_after,
      'note', NULLIF(btrim(p_note), '')
    )
  );

  RETURN stock_after;
END;
$$;

/**
 * Books a release's stock deductions, as fn_production_deductions lists them
 * ([{target, id, quantity, product_id, line_id?}]): per target one row-locked
 * decrement and one STOCK_AUTO_DEDUCTED entry, linked to the item and to the
 * product that used it, with the quantity taken, the stock before and after,
 * the note, and a textile batch's line. Targets are locked in a stable order,
 * so two releases at the same moment wait for each other instead of losing
 * an update. What may be taken is fn_available_stock: a variant's samples
 * stay.
 *
 * `p_allow_shortage` false (a plain release): a target short of its quantity,
 * or missing, aborts the whole booking with INSUFFICIENT_STOCK and the short
 * targets as the error's detail. True (a force release, an approval): a short
 * target is floored at what is available and its entry records what was
 * actually taken; a target with nothing to take writes no entry.
 *
 * Not executable by an app role: its callers — release_to_production,
 * force_release_to_production, fn_approval_request_closed — run as the owner.
 * Body as book_production_deductions had it, with the entry in place of the
 * movement row; the admin check on the shortage went with the app's access.
 *
 * @returns {"ok": true, "shortages": [...]}.
 */
CREATE OR REPLACE FUNCTION "public"."fn_book_production_deductions"(
    "p_deductions" "jsonb",
    "p_note" "text",
    "p_allow_shortage" boolean
) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  item          RECORD;
  stock_before  integer;
  available     integer;
  deducted      integer;
  links         jsonb;
  shortages     jsonb := '[]'::jsonb;
BEGIN
  FOR item IN
    SELECT
      d->>'target'                AS target,
      (d->>'id')::uuid            AS id,
      (d->>'quantity')::integer   AS quantity,
      (d->>'product_id')::uuid    AS product_id,
      (d->>'line_id')::uuid       AS line_id
    FROM jsonb_array_elements(p_deductions) AS d
    ORDER BY d->>'target', d->>'id'
  LOOP
    IF item.target IS NULL OR item.target NOT IN ('STAMP', 'TEXTILE') THEN
      RAISE EXCEPTION 'unknown deduction target %', item.target;
    END IF;
    IF item.quantity IS NULL OR item.quantity < 1 THEN
      RAISE EXCEPTION 'invalid deduction quantity for %', item.id;
    END IF;

    IF item.target = 'STAMP' THEN
      SELECT m.stock INTO stock_before FROM public.stamp_models m WHERE m.id = item.id FOR UPDATE;
      links := jsonb_build_object('stamp_model_id', item.id);
    ELSE
      SELECT v.stock INTO stock_before FROM public.textile_variants v WHERE v.id = item.id FOR UPDATE;
      links := jsonb_build_object('textile_variant_id', item.id);
    END IF;
    available := public.fn_available_stock(item.target, item.id);

    IF available IS NULL OR available < item.quantity THEN
      shortages := shortages || jsonb_build_object(
        'target', item.target,
        'id', item.id,
        'required', item.quantity,
        'available', COALESCE(available, 0)
      );
    END IF;

    -- Missing row: nothing to deduct. Without the shortage allowed, the
    -- exception below rolls back every deduction already made.
    CONTINUE WHEN available IS NULL;

    deducted := LEAST(available, item.quantity);
    CONTINUE WHEN deducted <= 0;

    -- As the owner, past fn_refuse_direct_stock_write. Relative: physical
    -- pieces leave, a variant's sample count stays.
    IF item.target = 'STAMP' THEN
      UPDATE public.stamp_models SET stock = stock - deducted WHERE id = item.id;
    ELSE
      UPDATE public.textile_variants SET stock = stock - deducted WHERE id = item.id;
    END IF;

    PERFORM public.fn_write_history(
      'STOCK_AUTO_DEDUCTED',
      links || jsonb_build_object('product_id', item.product_id),
      jsonb_strip_nulls(jsonb_build_object(
        'direction', 'OUTBOUND',
        'quantity', deducted,
        'stock_before', stock_before,
        'stock_after', stock_before - deducted,
        'note', p_note,
        'line_id', item.line_id
      ))
    );
  END LOOP;

  IF NOT p_allow_shortage AND jsonb_array_length(shortages) > 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK' USING DETAIL = shortages::text, HINT = 'INSUFFICIENT_STOCK';
  END IF;

  RETURN jsonb_build_object('ok', true, 'shortages', shortages);
END;
$$;

/**
 * Trigger guard: an order is deleted only through delete_quote, keeps the
 * customer it was created for, and the billing-relevant columns of a
 * finished or billed order cannot change.
 *
 * @trigger BEFORE UPDATE OR DELETE ON orders (per row)
 * @raises on any delete by an app role; on any change of customer_id by an
 *   app role; when the order is FINISHED or BILLED and a locked column
 *   changes; when a BILLED order's status changes.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_order_record_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION
      'Order (%) can only be deleted through delete_quote, and only while it is a quote',
      OLD.id;
  END IF;

  IF NEW.customer_id IS DISTINCT FROM OLD.customer_id THEN
    RAISE EXCEPTION
      'Order (%) keeps the customer it was created for',
      OLD.id;
  END IF;

  IF OLD.status = 'BILLED' AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION
      'Order (%) has been billed; its status is final',
      OLD.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  IF OLD.status IN ('FINISHED', 'BILLED')
     AND (NEW.order_number, NEW.created_at, NEW.created_by,
          NEW.payment_method, NEW.delivery, NEW.deadline, NEW.priority)
         IS DISTINCT FROM
         (OLD.order_number, OLD.created_at, OLD.created_by,
          OLD.payment_method, OLD.delivery, OLD.deadline, OLD.priority) THEN
    RAISE EXCEPTION
      'Order (%) is closed (%); its billing-relevant columns are locked',
      OLD.id, OLD.status
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

/**
 * Trigger guard: a product is deleted only while in setup on an open order;
 * a product of a closed order keeps its workflow columns.
 *
 * @trigger BEFORE UPDATE OR DELETE ON products (per row)
 * @raises on a delete past IN_SETUP or on a closed order; when the order is
 *   closed and a locked column changes.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_product_record_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'IN_SETUP' THEN
      RAISE EXCEPTION
        'Product (%) has left setup (%); it can be cancelled but not deleted',
        OLD.id, OLD.status
        USING HINT = 'RECORD_CHANGED';
    END IF;
    IF public.fn_order_is_closed(OLD.order_id) THEN
      RAISE EXCEPTION
        'Product (%) belongs to a closed order; it cannot be deleted',
        OLD.id
        USING HINT = 'RECORD_CHANGED';
    END IF;
    RETURN OLD;
  END IF;

  IF public.fn_order_is_closed(OLD.order_id)
     AND (NEW.product_number, NEW.order_id, NEW.created_at, NEW.status,
          NEW.is_cancelled, NEW.deadline, NEW.delivery, NEW.priority)
         IS DISTINCT FROM
         (OLD.product_number, OLD.order_id, OLD.created_at, OLD.status,
          OLD.is_cancelled, OLD.deadline, OLD.delivery, OLD.priority) THEN
    RAISE EXCEPTION
      'Product (%) is part of the record (%); its workflow columns are locked',
      OLD.id, OLD.status
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

/**
 * Trigger guard: the file rows of a closed order can neither be deleted nor
 * changed, and a file linked to a released product is not deleted.
 *
 * @trigger BEFORE UPDATE OR DELETE ON files (per row)
 * @raises when the order is FINISHED or BILLED; on a delete, when a product
 *   that is AWAITING_APPROVAL, IN_PRODUCTION or DONE links the file.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_file_record_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF public.fn_order_is_closed(OLD.order_id) THEN
    RAISE EXCEPTION
      'File (%) belongs to a closed order; it is part of the record',
      OLD.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  -- Deleting the file row would cascade into product_files as the owner,
  -- past the guard on that table — so the released links are checked here.
  IF TG_OP = 'DELETE' AND EXISTS (
    SELECT 1
    FROM public.product_files pf
    JOIN public.products p ON p.id = pf.product_id
    WHERE pf.file_id = OLD.id
      AND p.status IN ('AWAITING_APPROVAL', 'IN_PRODUCTION', 'DONE')
  ) THEN
    RAISE EXCEPTION
      'File (%) is linked to a released product; it is part of the record',
      OLD.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

/**
 * Trigger guard: the file links of a product that has left pre-press, or of
 * any product on a closed order, can neither be removed nor changed.
 *
 * @trigger BEFORE UPDATE OR DELETE ON product_files (per row)
 * @raises when the product is AWAITING_APPROVAL, IN_PRODUCTION or DONE, or
 *   its order FINISHED or BILLED.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_product_file_record_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
DECLARE
  parent_status public.product_status;
  parent_order_id uuid;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  SELECT status, order_id INTO parent_status, parent_order_id
  FROM public.products WHERE id = OLD.product_id;

  IF parent_status IN ('AWAITING_APPROVAL', 'IN_PRODUCTION', 'DONE')
     OR public.fn_order_is_closed(parent_order_id) THEN
    RAISE EXCEPTION
      'Product (%) has been released (%); its file links are part of the record',
      OLD.product_id, parent_status
      USING HINT = 'RECORD_CHANGED';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

/**
 * Trigger guard: a waiting product's deadline, delivery and priority cannot
 * change — the request was sent against them.
 *
 * @trigger BEFORE UPDATE OF deadline, delivery, priority ON products (per row)
 * @raises when the product is AWAITING_APPROVAL and one of those columns changes.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_awaiting_product_settings_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF OLD.status = 'AWAITING_APPROVAL'
     AND (NEW.deadline, NEW.delivery, NEW.priority)
         IS DISTINCT FROM (OLD.deadline, OLD.delivery, OLD.priority) THEN
    RAISE EXCEPTION
      'Product (%) is awaiting customer approval; its settings are locked',
      OLD.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

/**
 * Trigger guard: a product is in AWAITING_APPROVAL exactly while it has a
 * PENDING request. Refuses AWAITING_APPROVAL without one, and any other
 * status while one is PENDING — the request closing is the only way out.
 * The create RPC and the closing trigger run as the owner and pass.
 *
 * @trigger BEFORE UPDATE OF status ON products (per row), when the status changes
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_awaiting_without_request"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
DECLARE
  has_pending boolean;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.product_approval_requests r
    WHERE r.product_id = NEW.id AND r.status = 'PENDING'
  ) INTO has_pending;

  IF NEW.status = 'AWAITING_APPROVAL' AND NOT has_pending THEN
    RAISE EXCEPTION
      'Product (%) has no open approval request; only create_approval_request moves it to AWAITING_APPROVAL',
      NEW.id;
  END IF;

  IF NEW.status <> 'AWAITING_APPROVAL' AND has_pending THEN
    RAISE EXCEPTION
      'Product (%) is awaiting customer approval; the request has to close before it moves',
      NEW.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

/**
 * Trigger guard: time is logged only while a product is worked on — not while
 * it is still in setup, and not once its work is finished.
 *
 * @trigger BEFORE INSERT ON product_time_logs (per row)
 * @raises when the product is IN_SETUP; when it is DONE or its order
 *   FINISHED or BILLED.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_time_log_outside_work"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
DECLARE
  parent_status public.product_status;
  parent_order_id uuid;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  SELECT status, order_id INTO parent_status, parent_order_id
  FROM public.products WHERE id = NEW.product_id;

  IF parent_status = 'IN_SETUP' THEN
    RAISE EXCEPTION
      'Product (%) is still in setup; time is logged from pre-press on',
      NEW.product_id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  IF parent_status = 'DONE' OR public.fn_order_is_closed(parent_order_id) THEN
    RAISE EXCEPTION
      'Product (%) is finished work; no time is logged on it any more',
      NEW.product_id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

/**
 * Trigger guard: a time log of a done product, or of any product on a closed
 * order, cannot be deleted. Corrections stay possible while the work is open.
 *
 * @trigger BEFORE DELETE ON product_time_logs (per row)
 * @raises when the product is DONE or its order FINISHED or BILLED.
 */
CREATE OR REPLACE FUNCTION "public"."fn_refuse_time_log_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" = ''
    AS $$
DECLARE
  parent_status public.product_status;
  parent_order_id uuid;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN OLD;
  END IF;

  SELECT status, order_id INTO parent_status, parent_order_id
  FROM public.products WHERE id = OLD.product_id;

  IF parent_status = 'DONE' OR public.fn_order_is_closed(parent_order_id) THEN
    RAISE EXCEPTION
      'Time log (%) belongs to finished work; it is part of the record',
      OLD.id
      USING HINT = 'RECORD_CHANGED';
  END IF;

  RETURN OLD;
END;
$$;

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
      USING ERRCODE = '42501', HINT = 'NOT_ALLOWED';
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
      USING ERRCODE = '42501', HINT = 'NOT_ALLOWED';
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
