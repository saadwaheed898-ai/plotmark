-- PlotMark launch-readiness hardening
-- Safe to apply with existing live listings: no property/submission rows are deleted.

-- Flat is a supported Sale/Rent category in the launch app.
ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_category_launch_check;
ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_category_launch_check
  CHECK (
    category = ANY (ARRAY['Plot','House','Flat','Shop','Office','Residential','Commercial'])
    AND (category <> 'Plot' OR submission_type = 'Sale')
  );

ALTER TABLE public.properties
  DROP CONSTRAINT IF EXISTS properties_category_launch_check;
ALTER TABLE public.properties
  ADD CONSTRAINT properties_category_launch_check
  CHECK (
    (category IS NULL OR category = ANY (ARRAY['Plot','House','Flat','Shop','Office','Residential','Commercial']))
    AND (category <> 'Plot' OR COALESCE(submission_type, purpose::text) = 'Sale')
  );

-- Public property cards need only public fields. Exact address and owner links stay private.
REVOKE SELECT ON TABLE public.properties FROM anon, PUBLIC;
GRANT SELECT (
  id, public_id, title, city, type, purpose, price, area, status, is_active,
  created_at, submission_type, category, neighborhood, description, price_mode,
  price_label, area_unit, bedrooms, bathrooms, approval_status, published_at
) ON TABLE public.properties TO anon;

-- Expose only the fields used by public listing cards/gallery.
REVOKE SELECT ON TABLE public.property_images FROM anon, PUBLIC;
GRANT SELECT (property_id, image_url, is_cover, sort_order)
  ON TABLE public.property_images TO anon;

-- Utilities are public only for approved, active Shahdadpur listings.
REVOKE SELECT ON TABLE public.property_features FROM anon, PUBLIC;
GRANT SELECT (property_id, feature_name, feature_value)
  ON TABLE public.property_features TO anon;
DROP POLICY IF EXISTS "public can view published property features" ON public.property_features;
CREATE POLICY "public can view published property features"
  ON public.property_features
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.properties p
      WHERE p.id = property_features.property_id
        AND p.approval_status = 'approved'
        AND p.is_active = true
        AND p.city = 'Shahdadpur'
    )
  );

-- Verification badges expose only verified check type + property ID, never notes or document paths.
REVOKE SELECT ON TABLE public.verification_records FROM anon, PUBLIC;
GRANT SELECT (property_id, verification_type, status)
  ON TABLE public.verification_records TO anon;
DROP POLICY IF EXISTS "public can view verified property checks" ON public.verification_records;
CREATE POLICY "public can view verified property checks"
  ON public.verification_records
  FOR SELECT
  TO anon
  USING (status = 'verified' AND property_id IS NOT NULL);

ALTER VIEW public.public_property_verifications SET (security_invoker = true);
GRANT SELECT ON public.public_property_verifications TO anon, authenticated;

-- Public ads expose creative fields and schedule only; advertiser/payment internals remain admin-only.
REVOKE SELECT ON TABLE public.advertisements FROM anon, PUBLIC;
GRANT SELECT (title, media_type, media_url, starts_at, ends_at, status, payment_status)
  ON TABLE public.advertisements TO anon;

-- Enforce one active sponsored ad even if two admin actions race.
CREATE UNIQUE INDEX IF NOT EXISTS advertisements_one_active_idx
  ON public.advertisements ((status))
  WHERE status = 'active';

-- Enforce the 3-photo listing limit at database level as well as in the admin UI.
CREATE OR REPLACE FUNCTION public.enforce_property_image_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  existing_count integer;
BEGIN
  IF NEW.property_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT count(*) INTO existing_count
  FROM public.property_images
  WHERE property_id = NEW.property_id
    AND image_id IS DISTINCT FROM NEW.image_id;
  IF existing_count >= 3 THEN
    RAISE EXCEPTION 'A property can have a maximum of 3 photos.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS property_images_max_three_trigger ON public.property_images;
CREATE TRIGGER property_images_max_three_trigger
  BEFORE INSERT OR UPDATE OF property_id
  ON public.property_images
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_property_image_limit();

-- Core foreign-key and public listing query indexes.
CREATE INDEX IF NOT EXISTS properties_owner_contact_id_idx ON public.properties(owner_contact_id);
CREATE INDEX IF NOT EXISTS properties_owner_id_idx ON public.properties(owner_id);
CREATE INDEX IF NOT EXISTS properties_housing_society_id_idx ON public.properties(housing_society_id);
CREATE INDEX IF NOT EXISTS properties_public_listing_idx
  ON public.properties(city, approval_status, is_active, submission_type, created_at DESC);
CREATE INDEX IF NOT EXISTS property_features_property_id_idx ON public.property_features(property_id);
CREATE INDEX IF NOT EXISTS property_images_submission_id_idx ON public.property_images(submission_id);
CREATE INDEX IF NOT EXISTS verification_records_property_id_idx ON public.verification_records(property_id);
CREATE INDEX IF NOT EXISTS verification_records_submission_id_idx ON public.verification_records(submission_id);
CREATE INDEX IF NOT EXISTS verification_records_verified_by_idx ON public.verification_records(verified_by);
CREATE INDEX IF NOT EXISTS activity_logs_actor_user_id_idx ON public.activity_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS deals_transactions_buyer_id_idx ON public.deals_transactions(buyer_id);
CREATE INDEX IF NOT EXISTS deals_transactions_owner_id_idx ON public.deals_transactions(owner_id);
CREATE INDEX IF NOT EXISTS deals_transactions_property_id_idx ON public.deals_transactions(property_id);
CREATE INDEX IF NOT EXISTS deals_transactions_submission_id_idx ON public.deals_transactions(submission_id);
CREATE INDEX IF NOT EXISTS deals_transactions_tenant_id_idx ON public.deals_transactions(tenant_id);
CREATE INDEX IF NOT EXISTS installment_plans_society_id_idx ON public.installment_plans(society_id);

NOTIFY pgrst, 'reload schema';
