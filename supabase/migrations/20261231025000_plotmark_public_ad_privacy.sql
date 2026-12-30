-- Advertiser payment state is internal admin data, not public listing content.
REVOKE SELECT (payment_status) ON TABLE public.advertisements FROM anon, PUBLIC;
NOTIFY pgrst, 'reload schema';
