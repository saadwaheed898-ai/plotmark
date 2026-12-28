# PlotMark Properties

Shahdadpur property marketplace and installable PWA.

## Pages

- Home, sale, rent and saved listings
- Property details and WhatsApp inquiries
- Property submission with up to three photos
- Plot marking map at /map/
- Admin workspace at /#admin

The admin workspace includes submissions, properties, contacts, images, features, transactions, advertisements, admin users, logs, verification and website settings. Business settings control commission percentages, city areas and property types. An existing authorized Supabase admin account is required.

Homepage advertisements can be images or videos. Set their start and end dates and activate one advertisement at a time. Videos use playback controls.

## Run

Serve this directory with a local HTTP server. Netlify can publish the directory directly.

    python -m http.server 8000

The app uses the existing PLOT MARK Supabase project. Its live database must permit the intended app operations. The fallback catalogue is a published snapshot and does not update automatically. The current snapshot contains no approved properties.

## Assets

The hero photograph is from Unsplash, image identifier photo-1600596542815-ffad4c1539a9. The bundled Supabase JavaScript library is distributed under the MIT license.
