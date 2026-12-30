-- Restrict anonymous submissions to the public form fields and enforce the
-- configurable Seller commission agreement from the current public settings.

REVOKE INSERT (
  admin_notes,
  created_at,
  monthly_installment,
  owner_cnic,
  owner_email,
  payment_terms,
  reviewed_at,
  semi_annual_installment,
  society_name,
  submitter_name,
  submitter_phone
) ON TABLE public.submissions FROM anon;

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_sale_requires_seller_commission_agreement;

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
    IF COALESCE(NEW.seller_commission_agreed, false) = true
       OR COALESCE(NEW.seller_commission_rate, 0) <> 0
       OR NEW.seller_commission_agreed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Seller commission must be disabled for this submission.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS submissions_commission_policy_trigger ON public.submissions;
CREATE TRIGGER submissions_commission_policy_trigger
  BEFORE INSERT OR UPDATE OF
    submission_type,
    seller_commission_agreed,
    seller_commission_rate,
    seller_commission_agreed_at
  ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_submission_commission_policy();

NOTIFY pgrst, 'reload schema';
