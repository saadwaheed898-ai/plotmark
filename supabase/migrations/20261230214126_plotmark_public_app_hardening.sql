-- Public API hardening for PlotMark launch.
-- Preflight completed: current published rows are Sale/Rent in supported categories;
-- current prices and areas satisfy the new integrity constraints.

DROP POLICY IF EXISTS "public can view published properties" ON public.properties;
CREATE POLICY "public can view published properties"
  ON public.properties FOR SELECT TO anon
  USING (
    approval_status = 'approved'
    AND is_active = true
    AND city = 'Shahdadpur'
    AND submission_type IN ('Sale','Rent')
    AND category IN ('Plot','House','Flat','Shop','Office','Residential','Commercial')
    AND COALESCE(status,'Available') NOT IN ('Sold','Leased','Inactive')
  );

DROP POLICY IF EXISTS "public can view published property images" ON public.property_images;
CREATE POLICY "public can view published property images"
  ON public.property_images FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_images.property_id
        AND p.approval_status = 'approved'
        AND p.is_active = true
        AND p.city = 'Shahdadpur'
        AND p.submission_type IN ('Sale','Rent')
        AND p.category IN ('Plot','House','Flat','Shop','Office','Residential','Commercial')
        AND COALESCE(p.status,'Available') NOT IN ('Sold','Leased','Inactive')
    )
  );

DROP POLICY IF EXISTS "public can view published property features" ON public.property_features;
CREATE POLICY "public can view published property features"
  ON public.property_features FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_features.property_id
        AND p.approval_status = 'approved'
        AND p.is_active = true
        AND p.city = 'Shahdadpur'
        AND p.submission_type IN ('Sale','Rent')
        AND p.category IN ('Plot','House','Flat','Shop','Office','Residential','Commercial')
        AND COALESCE(p.status,'Available') NOT IN ('Sold','Leased','Inactive')
    )
  );

DROP POLICY IF EXISTS "public can view verified property checks" ON public.verification_records;
CREATE POLICY "public can view verified property checks"
  ON public.verification_records FOR SELECT TO anon
  USING (
    status = 'verified'
    AND property_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = verification_records.property_id
        AND p.approval_status = 'approved'
        AND p.is_active = true
        AND p.city = 'Shahdadpur'
        AND p.submission_type IN ('Sale','Rent')
        AND p.category IN ('Plot','House','Flat','Shop','Office','Residential','Commercial')
        AND COALESCE(p.status,'Available') NOT IN ('Sold','Leased','Inactive')
    )
  );

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_area_positive_check,
  ADD CONSTRAINT submissions_area_positive_check
    CHECK (area_value IS NULL OR area_value > 0),
  DROP CONSTRAINT IF EXISTS submissions_asking_price_positive_check,
  ADD CONSTRAINT submissions_asking_price_positive_check
    CHECK (
      price_mode = 'Contact for Price'
      OR (asking_price IS NOT NULL AND asking_price > 0)
    ),
  DROP CONSTRAINT IF EXISTS submissions_bedrooms_nonnegative_check,
  ADD CONSTRAINT submissions_bedrooms_nonnegative_check
    CHECK (bedrooms IS NULL OR bedrooms >= 0),
  DROP CONSTRAINT IF EXISTS submissions_bathrooms_nonnegative_check,
  ADD CONSTRAINT submissions_bathrooms_nonnegative_check
    CHECK (bathrooms IS NULL OR bathrooms >= 0);

ALTER TABLE public.properties
  DROP CONSTRAINT IF EXISTS properties_area_positive_check,
  ADD CONSTRAINT properties_area_positive_check
    CHECK (area IS NULL OR area > 0),
  DROP CONSTRAINT IF EXISTS properties_price_positive_check,
  ADD CONSTRAINT properties_price_positive_check
    CHECK (
      price_mode = 'Contact for Price'
      OR price > 0
    ),
  DROP CONSTRAINT IF EXISTS properties_bedrooms_nonnegative_check,
  ADD CONSTRAINT properties_bedrooms_nonnegative_check
    CHECK (bedrooms IS NULL OR bedrooms >= 0),
  DROP CONSTRAINT IF EXISTS properties_bathrooms_nonnegative_check,
  ADD CONSTRAINT properties_bathrooms_nonnegative_check
    CHECK (bathrooms IS NULL OR bathrooms >= 0);

NOTIFY pgrst, 'reload schema';
