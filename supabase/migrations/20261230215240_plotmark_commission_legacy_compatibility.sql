-- Keep the current production UI compatible during the staged rollout.
-- When Seller commission is disabled/zero, accept both the new form's
-- no-agreement state and the old form's explicit 0% agreement state.
CREATE OR REPLACE FUNCTION public.enforce_submission_commission_policy()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_policy jsonb;
  v_enabled boolean;
  v_rate numeric;
  v_required boolean;
BEGIN
  SELECT setting_value
    INTO v_policy
  FROM public.website_settings
  WHERE setting_key = 'commission_policy';

  v_enabled := COALESCE((v_policy->>'seller_enabled')::boolean, true);
  v_rate := COALESCE(NULLIF(v_policy->>'seller','')::numeric, 1);

  IF v_rate < 0 OR v_rate > 100 THEN
    RAISE EXCEPTION 'Configured Seller commission rate is invalid.'
      USING ERRCODE = 'check_violation';
  END IF;

  v_required := NEW.submission_type = 'Sale' AND v_enabled AND v_rate > 0;

  IF v_required THEN
    IF NEW.seller_commission_agreed IS DISTINCT FROM true
       OR NEW.seller_commission_rate IS DISTINCT FROM v_rate
       OR NEW.seller_commission_agreed_at IS NULL THEN
      RAISE EXCEPTION 'Seller commission agreement and current rate are required for this Sale submission.'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSE
    IF COALESCE(NEW.seller_commission_rate, 0) <> 0 THEN
      RAISE EXCEPTION 'Seller commission must be zero when disabled.'
        USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.submission_type = 'Rent'
       AND (COALESCE(NEW.seller_commission_agreed, false) OR NEW.seller_commission_agreed_at IS NOT NULL) THEN
      RAISE EXCEPTION 'Rent submissions cannot include a Seller commission agreement.'
        USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.submission_type = 'Sale'
       AND (
         (COALESCE(NEW.seller_commission_agreed, false) AND NEW.seller_commission_agreed_at IS NULL)
         OR (NOT COALESCE(NEW.seller_commission_agreed, false) AND NEW.seller_commission_agreed_at IS NOT NULL)
       ) THEN
      RAISE EXCEPTION 'Zero-commission Sale agreement fields are inconsistent.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
