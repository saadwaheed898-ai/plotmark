# PlotMark Properties

A Shahdadpur-first property marketplace and installable public PWA.

## Product scope

- Property Sale and Property Rent only.
- Categories: Plot (Sale only), House, Shop, Office, Residential and Commercial.
- Public property submissions are reviewed by an authorized admin before publication.
- Owner and submitter contact details remain private; public inquiries use the configured PlotMark WhatsApp number.
- Up to three listing photos; private pending uploads are reviewed before publication.
- One scheduled/active sponsored placement at a time.
- Sale listings support Cash or Installments, with cash price and a structured payment schedule; rent listings use advance amount, advance months and optional security deposit.
- Housing Society workflows are not part of the launch product.

## Separate public and admin deployments

Both deployments use this repository and the same Supabase project, but they are published as two separate Cloudflare Pages sites:

### Public site
- Build command: leave blank.
- Project name: `plotmark-shahdadpur`.
- Publish directory: `.`
- Custom domain: `plotmark.pk` (after DNS is configured).

### Admin site
- Build command: `node build-admin.cjs`
- Project name: `plotmark-admin`
- Publish directory: `admin-dist`
- Custom domain: `admin.plotmark.pk` (after DNS is configured).
- The build script creates SPA fallback routing so `/login` and `/dashboard` reload correctly.

The admin interface is not linked from the public navigation. It uses Supabase email/password authentication and checks the signed-in user's active `admin_users` record. Creating an Auth user alone does not grant admin access.

## Configure the first admin

1. Create/invite the intended administrator in Supabase Auth.
2. Add that Auth user's UUID and email to `public.admin_users`, with `role='admin'` and `is_active=true`.
3. Use `https://admin.plotmark.pk/login`.

Never put a Supabase service-role key, database password, or private token in this repository. The browser uses only the Supabase publishable key in `config.js`; RLS must remain enabled.

## Admin controls

- Independent commission enable/disable and percentage for Seller, Buyer, Landlord and Tenant.
- Website & Contact settings for WhatsApp, phone, email and the install-prompt switch.
- Submission review, property management, owners/contacts, photos, verification, deals, advertisements and activity logs.

## Local preview

Serve the public directory with an HTTPS host or local server:

```sh
python -m http.server 8000
```

The install experience and service worker require HTTPS (localhost is accepted for development). The browser-native install prompt is not available in every browser; iOS uses Add to Home Screen instructions.

## Important launch checks

- Create two Cloudflare Pages projects from this repository: public root publish directory `.` with no build command; admin build command `node build-admin.cjs` and output directory `admin-dist`. Free URLs: `plotmark-shahdadpur.pages.dev` and `plotmark-admin.pages.dev`.
- Configure Supabase Auth redirect URLs for the admin domain.
- Create the first active admin user.
- Set WhatsApp and business contact details from Admin → Website & Contact.
- Test public submissions, image uploads, admin review, publication, commission controls and contact links before public launch.
- Security advisories for unrelated legacy tables still need review; do not treat the project as fully security-cleared until that review is complete.

The bundled Supabase JavaScript client is distributed under the MIT license. The hero photograph is credited in the original asset source.
