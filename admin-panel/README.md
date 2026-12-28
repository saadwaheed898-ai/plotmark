# Admin deployment

Create a second Netlify site from the same repository. Set build command to `node build-admin.cjs`, publish directory to `admin-dist`, and attach `admin.plotmark.pk`. The build creates SPA rewrites for /login and /dashboard.