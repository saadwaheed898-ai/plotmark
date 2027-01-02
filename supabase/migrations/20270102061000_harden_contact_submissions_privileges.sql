-- The public Sparkle Labs enquiry Edge Function uses the service role.
-- Direct anonymous table access is not required and would bypass its validation/honeypot.
REVOKE ALL PRIVILEGES ON TABLE public.contact_submissions FROM anon;

-- Authenticated admins use row-scoped CRUD policies; elevated table privileges are unnecessary.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.contact_submissions FROM authenticated;

NOTIFY pgrst, 'reload schema';
