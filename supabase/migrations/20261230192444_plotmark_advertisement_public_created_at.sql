GRANT SELECT (created_at) ON TABLE public.advertisements TO anon;
NOTIFY pgrst, 'reload schema';