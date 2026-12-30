-- Enforce public listing form validation at the database boundary.
-- Preflight verified all current rows satisfy these constraints.

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_title_length_check,
  ADD CONSTRAINT submissions_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 5 AND 120),
  DROP CONSTRAINT IF EXISTS submissions_owner_name_length_check,
  ADD CONSTRAINT submissions_owner_name_length_check
    CHECK (char_length(btrim(owner_name)) BETWEEN 2 AND 120),
  DROP CONSTRAINT IF EXISTS submissions_owner_phone_digits_check,
  ADD CONSTRAINT submissions_owner_phone_digits_check
    CHECK (length(regexp_replace(coalesce(owner_phone,''), '[^0-9]', '', 'g')) BETWEEN 7 AND 15),
  DROP CONSTRAINT IF EXISTS submissions_description_length_check,
  ADD CONSTRAINT submissions_description_length_check
    CHECK (char_length(coalesce(description,'')) <= 3000),
  DROP CONSTRAINT IF EXISTS submissions_photo_paths_max_three_check,
  ADD CONSTRAINT submissions_photo_paths_max_three_check
    CHECK (cardinality(photo_paths) <= 3),
  DROP CONSTRAINT IF EXISTS submissions_utilities_allowed_check,
  ADD CONSTRAINT submissions_utilities_allowed_check
    CHECK (utilities <@ ARRAY['Electricity','Gas','Water']::text[]),
  DROP CONSTRAINT IF EXISTS submissions_bedrooms_residential_only_check,
  ADD CONSTRAINT submissions_bedrooms_residential_only_check
    CHECK (category IN ('House','Flat','Residential') OR bedrooms IS NULL);

ALTER TABLE public.properties
  DROP CONSTRAINT IF EXISTS properties_title_length_check,
  ADD CONSTRAINT properties_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 5 AND 120),
  DROP CONSTRAINT IF EXISTS properties_description_length_check,
  ADD CONSTRAINT properties_description_length_check
    CHECK (char_length(coalesce(description,'')) <= 3000),
  DROP CONSTRAINT IF EXISTS properties_bedrooms_residential_only_check,
  ADD CONSTRAINT properties_bedrooms_residential_only_check
    CHECK (category IN ('House','Flat','Residential') OR bedrooms IS NULL);

NOTIFY pgrst, 'reload schema';
