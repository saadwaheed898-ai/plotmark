-- Public users submit listings for admin review. RLS still limits inserts to pending rows;
-- no anonymous SELECT, UPDATE, or DELETE privilege is granted.
GRANT INSERT ON TABLE public.submissions TO anon;
