# Admin deployment

The PlotMark admin panel is deployed as a separate Cloudflare Pages project from the same repository.

- Project name: `plotmark-admin`
- Build command: `node build-admin.cjs`
- Publish directory: `admin-dist`
- Production URL: `https://plotmark-admin.pages.dev`

The build script copies the shared application assets into `admin-dist`, injects the admin-page flag, and publishes the independent admin experience. The admin and public sites use the same Supabase project and database, but remain separate URLs.

The admin interface uses Supabase email/password authentication and checks that the signed-in user has an active `public.admin_users` record. Creating an Auth user alone does not grant admin access.
