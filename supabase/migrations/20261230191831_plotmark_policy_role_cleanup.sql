-- Keep public marketplace policies anonymous-only; admins retain their authenticated admin policies.
ALTER POLICY "public can view paid active ads" ON public.advertisements TO anon;
ALTER POLICY "public can view published properties" ON public.properties TO anon;
ALTER POLICY "public can view published property images" ON public.property_images TO anon;
ALTER POLICY "public can view public settings" ON public.website_settings TO anon;
ALTER POLICY "public can submit property for review" ON public.submissions TO anon;

-- A previous migration already created this equivalent partial unique index.
DROP INDEX IF EXISTS public.advertisements_one_active_idx;

NOTIFY pgrst, 'reload schema';
