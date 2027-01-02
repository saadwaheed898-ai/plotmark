-- Enforce a server-side size ceiling for public pending property photo uploads.
-- The public app compresses each photo to <= 800 KB before upload.
UPDATE storage.buckets
SET file_size_limit = 1048576,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
WHERE id = 'plotmark-pending';
