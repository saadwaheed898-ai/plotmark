-- Restore private property addresses from their source submissions.
-- These values remain inaccessible to the public anon role.
UPDATE public.properties p
SET address = s.address
FROM public.submissions s
WHERE p.public_id = 'PM-' || upper(left(replace(s.submission_id::text, '-', ''), 12))
  AND s.submission_type IN ('Sale','Rent')
  AND s.address IS NOT NULL
  AND trim(s.address) <> ''
  AND p.address IS DISTINCT FROM s.address;
