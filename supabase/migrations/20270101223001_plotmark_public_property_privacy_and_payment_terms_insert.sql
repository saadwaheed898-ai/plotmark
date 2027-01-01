-- Restrict public property reads to the exact fields used by the public catalogue.
-- This prevents direct REST/API access to private address and owner-link columns.
REVOKE SELECT ON TABLE public.properties FROM anon, PUBLIC;
DO $$
DECLARE col record;
BEGIN
  FOR col IN
    SELECT attname
    FROM pg_attribute
    WHERE attrelid = 'public.properties'::regclass
      AND attnum > 0
      AND NOT attisdropped
  LOOP
    EXECUTE format(
      'REVOKE SELECT (%I) ON TABLE public.properties FROM anon, PUBLIC',
      col.attname
    );
  END LOOP;
END
$$;
GRANT SELECT (
  id, public_id, title, city, type, purpose, price, area, status, is_active,
  created_at, submission_type, category, neighborhood, description, price_mode,
  price_label, area_unit, bedrooms, bathrooms, payment_terms, approval_status,
  published_at
) ON TABLE public.properties TO anon;

-- The public submission form sends these sale/rent payment fields.
-- Keep them insert-only; anonymous visitors cannot read submissions.
REVOKE INSERT (payment_terms, monthly_installment, semi_annual_installment)
  ON TABLE public.submissions FROM anon, PUBLIC;
GRANT INSERT (payment_terms, monthly_installment, semi_annual_installment)
  ON TABLE public.submissions TO anon;

NOTIFY pgrst, 'reload schema';
