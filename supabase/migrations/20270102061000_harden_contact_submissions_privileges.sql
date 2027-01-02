-- Restrict contact form table privileges. RLS does not protect TRUNCATE.
REVOKE ALL PRIVILEGES ON TABLE public.contact_submissions FROM anon;
GRANT INSERT ON TABLE public.contact_submissions TO anon;

-- Authenticated admins use row-scoped CRUD policies; elevated table privileges are unnecessary.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.contact_submissions FROM authenticated;

NOTIFY pgrst, 'reload schema';
