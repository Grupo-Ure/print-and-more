-- 20261218115006_german_emails_and_app_notes.sql — the mails are German, and a
-- stock deduction carries no note
--
-- INTERNATIONALIZATION (MKS-126), decisions 12 and 13.
--
-- 1. A release's stock deduction stores no note. "Automatic on production
--    release <order>" was the app's own sentence, stored in English in the
--    record; the entry already links the item, the product and its order, so
--    the app words the deduction when it shows it, in the reader's language.
--    fn_book_production_deductions loses its note parameter, its three
--    callers pass none, and the note leaves the entries already written.
-- 2. The default wording of every mail is German. A mail is worded once, by
--    the shop, and reads the same whoever caused it; what the functions fill
--    into it is German as well. The wording stays the shop's to change in
--    Settings → Emails.

-- ── fn_book_production_deductions: no note ───────────────────────────────────
-- Body as 20261211120453 had it, without the note parameter and the entry's
-- `note`. A parameter cannot be dropped in place, so the function is created
-- under its new signature, its callers are pointed at it, and the old one is
-- dropped at the end of this section.

/**
 * Books a release's stock deductions, as fn_production_deductions lists them
 * ([{target, id, quantity, product_id, line_id?}]): per target one row-locked
 * decrement and one STOCK_AUTO_DEDUCTED entry, linked to the item and to the
 * product, with direction, quantity, stock before and after, and a textile
 * batch's line. Targets are locked in a stable order, so two releases at the
 * same moment wait for each other instead of losing an update. What may be
 * taken is fn_available_stock: a variant's samples stay.
 *
 * `p_allow_shortage` false (a plain release): a target short of its quantity,
 * or missing, aborts the whole booking with INSUFFICIENT_STOCK and the short
 * targets as the error's detail. True (a force release, an approval): a short
 * target is floored at what is available and its entry records what was
 * actually taken; a target with nothing to take writes no entry.
 *
 * Not executable by an app role: its callers — release_to_production,
 * force_release_to_production, fn_approval_request_closed — run as the owner.
 *
 * @returns {"ok": true, "shortages": [...]}.
 */
CREATE OR REPLACE FUNCTION "public"."fn_book_production_deductions"(
    "p_deductions" "jsonb",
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

ALTER FUNCTION "public"."fn_book_production_deductions"("jsonb", boolean) OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."fn_book_production_deductions"("jsonb", boolean) FROM PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."fn_book_production_deductions"("jsonb", boolean) TO "service_role";

-- ── The three callers: no note passed ────────────────────────────────────────
-- Bodies as 20261211120453 (the two releases) and 20261120154223 (the
-- approval's trigger) had them, the note argument removed.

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

CREATE OR REPLACE FUNCTION "public"."fn_approval_request_closed"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  product       RECORD;
  by_whom       text;
  file_ids      jsonb;
  deductions    jsonb;
  booking       jsonb := jsonb_build_object('ok', true, 'shortages', '[]'::jsonb);
  links         jsonb;
BEGIN
  by_whom := COALESCE(NEW.settled_by::text, 'CUSTOMER');

  SELECT p.id, p.order_id, o.order_number
  INTO product
  FROM public.products p
  JOIN public.orders o ON o.id = p.order_id
  WHERE p.id = NEW.product_id
  FOR UPDATE OF p;

  links := jsonb_build_object('order_id', product.order_id, 'product_id', product.id);

  SELECT COALESCE(jsonb_agg(f.file_id), '[]'::jsonb) INTO file_ids
  FROM public.product_approval_request_files f
  WHERE f.request_id = NEW.id;

  IF NEW.status = 'APPROVED' THEN
    deductions := public.fn_production_deductions(product.id);
    IF jsonb_array_length(deductions) > 0 THEN
      booking := public.fn_book_production_deductions(
        deductions,
        true
      );
    END IF;

    UPDATE public.products
    SET status = 'IN_PRODUCTION', approved_request_id = NEW.id
    WHERE id = product.id;

    PERFORM public.fn_write_history(
      'CUSTOMER_APPROVAL_GRANTED',
      links,
      jsonb_build_object(
        'request_id', NEW.id, 'round', NEW.round, 'by', by_whom, 'note', NEW.note,
        'file_ids', file_ids, 'shortages', booking->'shortages'
      )
    );
    PERFORM public.fn_write_history(
      'PRODUCTION_READY_SET',
      links,
      jsonb_build_object('automatic', true, 'request_id', NEW.id)
    );

    PERFORM public.queue_email('approval-decided', product.order_id, product.id, jsonb_build_object('request_id', NEW.id));

  ELSIF NEW.status = 'CHANGES_REQUESTED' THEN
    UPDATE public.products SET status = 'PREPRESS' WHERE id = product.id;

    PERFORM public.fn_write_history(
      'CUSTOMER_APPROVAL_CHANGES_REQUESTED',
      links,
      jsonb_build_object('request_id', NEW.id, 'round', NEW.round, 'by', by_whom, 'note', NEW.note)
    );

    PERFORM public.queue_email('approval-decided', product.order_id, product.id, jsonb_build_object('request_id', NEW.id));

  ELSIF NEW.status = 'EXPIRED' THEN
    UPDATE public.products SET status = 'PREPRESS' WHERE id = product.id;

    PERFORM public.fn_write_history(
      'CUSTOMER_APPROVAL_EXPIRED',
      links,
      jsonb_build_object('request_id', NEW.id, 'round', NEW.round)
    );

    PERFORM public.queue_email('approval-expired', product.order_id, product.id, jsonb_build_object('request_id', NEW.id));

  ELSIF NEW.status = 'WITHDRAWN' THEN
    UPDATE public.products SET status = 'PREPRESS' WHERE id = product.id;

    PERFORM public.fn_write_history(
      'CUSTOMER_APPROVAL_WITHDRAWN',
      links,
      jsonb_build_object('request_id', NEW.id, 'round', NEW.round, 'by', by_whom)
    );

    IF NEW.mailed THEN
      PERFORM public.queue_email('approval-withdrawn', product.order_id, product.id, jsonb_build_object('request_id', NEW.id));
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

DROP FUNCTION "public"."fn_book_production_deductions"("jsonb", "text", boolean);

-- ── The entries already written lose their note ──────────────────────────────
-- As the owner, which fn_refuse_history_record_change exempts. The note said
-- nothing the entry's links do not: the product, and through it the order.

UPDATE "public"."history"
SET "meta" = "meta" - 'note'
WHERE "event_type" = 'STOCK_AUTO_DEDUCTED'
  AND "meta" ? 'note';

-- ── The mails' default wording, in German ────────────────────────────────────
-- Subject and body only; the switches, delays and placeholders of each row
-- stay as they are. The shop edits the wording in Settings → Emails.

UPDATE "public"."email_settings" SET
    "subject" = 'Testnachricht von Print And More',
    "body" = E'Dies ist eine Testnachricht des E-Mail-Systems von Print And More. Wenn Sie sie lesen können, funktionieren die Vorlage, das gemeinsame Layout und der Versand.\n\nAuftrag {{orderId}} · erstellt {{renderedAt}}'
WHERE "template" = 'test-message';

UPDATE "public"."email_settings" SET
    "subject" = 'Bitte geben Sie den Korrekturabzug für Auftrag {{orderNumber}} frei',
    "body" = E'Guten Tag {{customerName}},\n\nbitte sehen Sie sich den Korrekturabzug für {{productLabel}} ({{productNumber}}) Ihres Auftrags {{orderNumber}} an und teilen Sie uns mit, ob wir fortfahren dürfen. Die Schaltfläche unten öffnet eine Seite, auf der Sie die Dateien herunterladen und uns Ihre Antwort geben können.\n\n{{message}}\n\nDer Link ist bis zum {{expiresAt}} gültig.'
WHERE "template" = 'approval-request';

UPDATE "public"."email_settings" SET
    "subject" = 'Kundenfreigabe für {{productNumber}}: {{outcome}}',
    "body" = E'{{decidedBy}} hat die Freigabeanfrage für {{productLabel}} ({{productNumber}}) des Auftrags {{orderNumber}}, Kunde {{customerName}}, beantwortet: {{outcome}}.\n\n{{note}}'
WHERE "template" = 'approval-decided';

UPDATE "public"."email_settings" SET
    "subject" = 'Freigabeanfrage für Auftrag {{orderNumber}} zurückgezogen',
    "body" = E'Guten Tag {{customerName}},\n\nwir haben unsere Anfrage zur Freigabe des Korrekturabzugs für {{productLabel}} ({{productNumber}}) Ihres Auftrags {{orderNumber}} zurückgezogen. Der Link aus unserer vorherigen E-Mail funktioniert nicht mehr. Sollten wir Ihre Freigabe erneut benötigen, erhalten Sie einen neuen.'
WHERE "template" = 'approval-withdrawn';

UPDATE "public"."email_settings" SET
    "subject" = 'Keine Antwort auf die Freigabeanfrage für {{productNumber}}',
    "body" = E'Die Freigabeanfrage für {{productLabel}} ({{productNumber}}) des Auftrags {{orderNumber}}, Kunde {{customerName}}, wurde am {{sentAt}} gesendet und ist nach {{waitedDays}} Tagen ohne Antwort abgelaufen.\n\nDas Produkt ist zurück in PrePress. Bitte entscheiden Sie, ob Sie den Kunden erinnern und eine neue Runde senden oder das Produkt auf anderem Weg freigeben.'
WHERE "template" = 'approval-expired';

UPDATE "public"."email_settings" SET
    "subject" = 'Sicherung {{period}} ist nicht im Betriebsordner angekommen',
    "body" = E'Die Sicherung der Woche {{period}}, erstellt am {{madeAt}}, wartet seit {{waitedDays}} Tagen und ist noch nicht im Betriebsordner angekommen. Fehlgeschlagene Ablagen bisher: {{attempts}}.\n\nEine Sicherung wird von jedem Computer abgelegt, auf dem Print And More läuft und der den Betriebsordner erreicht. Bitte öffnen Sie die App auf einem Computer im Betrieb und prüfen Sie unter Einstellungen → Sicherungen, „Dieser Computer“, ob er den Ordner erreicht.'
WHERE "template" = 'backup-undelivered';

UPDATE "public"."email_settings" SET
    "subject" = 'Seit {{daysSince}} Tagen keine neue Sicherung',
    "body" = E'Die neueste Sicherung ist die der Woche {{lastPeriod}}, erstellt am {{lastMadeAt}}, vor {{daysSince}} Tagen. Inzwischen hätte eine neue erstellt werden müssen.\n\nSicherungen werden online erstellt, ohne einen Computer im Betrieb, daher ist im Betrieb nichts zu tun. Die Entwickler erhalten diese E-Mail ebenfalls und kümmern sich darum.'
WHERE "template" = 'backup-missing';
