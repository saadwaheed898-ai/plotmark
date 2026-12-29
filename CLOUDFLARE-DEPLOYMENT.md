# Cloudflare Pages deployment trigger

This file confirms the GitHub-to-Cloudflare Pages integration. Public and admin Pages projects are connected to the main branch. The admin project builds with `node build-admin.cjs` into `admin-dist`; the public project publishes the repository root.
