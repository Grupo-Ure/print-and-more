-- 20261204105455_approval_answer_without_ip.sql — the customer's answer keeps
-- no address and no browser (MKS-140)
--
-- The approval page's answer stored the IP address and the user agent the
-- customer answered from, in product_approval_requests.responded_ip and
-- responded_user_agent. No requirement asks for them and nothing reads them;
-- both are personal data, kept with the record for its whole retention. The
-- round already holds what the approval needs — the decision, the customer's
-- note, when they answered and that the answer came through the link sent to
-- them — and the CUSTOMER_APPROVAL_GRANTED / _CHANGES_REQUESTED history entry
-- holds it again.
--
-- settle_approval_request_by_token loses its ip and user_agent parameters,
-- and both columns are dropped with what they hold. The customer-approval
-- edge function stops reading the headers in the same release; the customer
-- app sends only token, decision and note, so its contract is unchanged.
--
-- export_business_audit (20261203143158) still subtracts the two keys from
-- each exported round; on a row without them that subtraction does nothing.

-- ── settle_approval_request_by_token ─────────────────────────────────────────

DROP FUNCTION "public"."settle_approval_request_by_token"("text", "public"."approval_request_status", "text", "text", "text");

/**
 * Records the customer's answer from the approval page. Moves the PENDING
 * request the token belongs to to APPROVED or CHANGES_REQUESTED, with the
 * customer's note and the time of the answer; settled_by stays null, which is
 * how the history and the decided mail tell the page's answers from an
 * employee's.
 *
 * Refuses: an unknown token (SQLSTATE P0002); a decision other than the two;
 * a request for changes without a note, as settle_approval_request does; a
 * request that is no longer PENDING; a request past its expiry the expiry run
 * has not closed yet — the link stops working at expires_at, not at the next
 * run. The edge function reads the request again after a refusal and shows
 * the customer what stands.
 *
 * @returns the request's id.
 */
CREATE FUNCTION "public"."settle_approval_request_by_token"(
    "token" "text",
    "decision" "public"."approval_request_status",
    "note" "text" DEFAULT NULL
) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" = ''
    AS $$
DECLARE
  request     RECORD;
  clean_note  text := NULLIF(btrim(settle_approval_request_by_token.note), '');
BEGIN
  IF settle_approval_request_by_token.decision NOT IN ('APPROVED', 'CHANGES_REQUESTED') THEN
    RAISE EXCEPTION 'settle_approval_request_by_token: the decision must be APPROVED or CHANGES_REQUESTED';
  END IF;
  IF settle_approval_request_by_token.decision = 'CHANGES_REQUESTED' AND clean_note IS NULL THEN
    RAISE EXCEPTION 'settle_approval_request_by_token: a request for changes needs a note';
  END IF;

  SELECT r.id, r.status, r.expires_at
  INTO request
  FROM public.product_approval_requests r
  WHERE r.token_hash = encode(sha256(convert_to(COALESCE(settle_approval_request_by_token.token, ''), 'UTF8')), 'hex')
  FOR UPDATE;

  IF request.id IS NULL THEN
    RAISE EXCEPTION 'settle_approval_request_by_token: no request has this token'
      USING ERRCODE = 'P0002';
  END IF;
  IF request.status <> 'PENDING' THEN
    RAISE EXCEPTION 'settle_approval_request_by_token: request % is % and no longer pending', request.id, request.status;
  END IF;
  IF request.expires_at <= now() THEN
    RAISE EXCEPTION 'settle_approval_request_by_token: request % expired at %', request.id, request.expires_at;
  END IF;

  UPDATE public.product_approval_requests
  SET status = settle_approval_request_by_token.decision,
      note = clean_note,
      responded_at = now()
  WHERE id = request.id;

  RETURN request.id;
END;
$$;

ALTER FUNCTION "public"."settle_approval_request_by_token"("text", "public"."approval_request_status", "text") OWNER TO "postgres";

-- The customer-approval edge function is the one caller, with the service
-- role; the key never leaves Supabase. Nobody signed in calls it — an
-- employee settles through settle_approval_request.
REVOKE ALL ON FUNCTION "public"."settle_approval_request_by_token"("text", "public"."approval_request_status", "text") FROM PUBLIC, "anon", "authenticated";

GRANT EXECUTE ON FUNCTION "public"."settle_approval_request_by_token"("text", "public"."approval_request_status", "text") TO "service_role";

-- ── product_approval_requests ────────────────────────────────────────────────

ALTER TABLE "public"."product_approval_requests"
    DROP COLUMN "responded_ip",
    DROP COLUMN "responded_user_agent";
