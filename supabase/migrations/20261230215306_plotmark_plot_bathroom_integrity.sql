ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_plot_bathrooms_null_check,
  ADD CONSTRAINT submissions_plot_bathrooms_null_check
    CHECK (category <> 'Plot' OR bathrooms IS NULL);

ALTER TABLE public.properties
  DROP CONSTRAINT IF EXISTS properties_plot_bathrooms_null_check,
  ADD CONSTRAINT properties_plot_bathrooms_null_check
    CHECK (category <> 'Plot' OR bathrooms IS NULL);
