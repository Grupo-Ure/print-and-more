-- 20261204105453_order_customer_fixed.sql — an order keeps its customer (MKS-139)
--
-- Who an order is for is what its invoice rests on. The customer is chosen
-- once, when the order is created, and no screen changes it afterwards. The
-- database held that only once the order was FINISHED or BILLED: before
-- that, the "Employees: full access" policy let any app login rewrite
-- orders.customer_id, and fn_record_order_change records no such change, so
-- it left no trace.
--
-- The order's record guard now refuses a change of customer_id for every app
-- role, whatever the order's status. The owner and service_role stay exempt
-- as in every guard. The rest of the guard is unchanged; customer_id simply
-- leaves the list of columns locked from FINISHED on, since it is locked from
-- the start.
--
-- trg_order_apply_automatic_status still fires on a change of customer_id:
-- only a privileged correction can make one now, and its products are to be
-- re-checked like any other's.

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
      OLD.id;
  END IF;

  IF OLD.status IN ('FINISHED', 'BILLED')
     AND (NEW.order_number, NEW.created_at, NEW.created_by,
          NEW.payment_method, NEW.delivery, NEW.deadline, NEW.priority)
         IS DISTINCT FROM
         (OLD.order_number, OLD.created_at, OLD.created_by,
          OLD.payment_method, OLD.delivery, OLD.deadline, OLD.priority) THEN
    RAISE EXCEPTION
      'Order (%) is closed (%); its billing-relevant columns are locked',
      OLD.id, OLD.status;
  END IF;

  RETURN NEW;
END;
$$;
