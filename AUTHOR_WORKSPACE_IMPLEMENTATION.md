# EnglishNote Author Workspace – implementation notes

This release updates the existing EnglishNote publishing workflow rather than replacing the project's authentication, dashboard routing, roles, or content APIs.

## Included changes

### Author dashboard

- Reworked the author workspace around an author profile summary, horizontal performance cards, engagement chart, quick-access links, recent publications, and a content table.
- Added a floating create button with Article, Educational Post, and Daily Post choices.
- Added edit and delete actions to the author content table. Deletion still uses the existing authenticated content-management endpoint and its server-side ownership checks.
- Added shares and bookmarks to the author overview statistics.
- Activated the existing Academy Django app and its `/api/academy/` routes; the project already contained its models, migrations, frontend service and tests, but the app and URL include were missing from Django configuration.

### Analytics

- Added `GET /api/dashboard/author-analytics/?days=7|30|90|365`.
- The endpoint only returns analytics for the signed-in author and that author's content/follower events.
- The chart is built from timestamped views, likes, comments, shares, bookmarks, and new followers.
- Existing `ContentItem.views` values remain the lifetime view total. Per-view timestamps did not exist in the old database, so old lifetime counts cannot be backfilled into daily history.
- New view events are recorded from this release onward by the existing content-view endpoint. The event stores only the content reference and timestamp; it does not store an IP address or user-agent.

### Publishing and editing

- The shared Article/Post/Daily Post form now uses the existing CKEditor 5 custom build served by Django. It does not add a second CKEditor package or replace the editor configured in Django Admin.
- Added a sanitized content preview and a live word count.
- Added optional SEO title and SEO description fields, including public-page document title and meta-description updates.
- Added an explicit Save Draft action for authors and administrators. Publish Now continues to use the existing role rules. Contributors can save a draft or submit for editorial review.
- The existing Edit Content page now uses the same rich-text editor and exposes SEO fields.

## Required database migrations

Run from the `backend` directory:

```powershell
python manage.py migrate
```

The new migrations are:

- `publishing.0002_contentitem_seo_fields` – adds `seo_title` and `seo_description`.
- `publishing.0003_contentviewevent` – creates the timestamped content-view event table.

Back up the production database before applying migrations. Do not delete or recreate the existing database.

## Frontend checks

Run from the `frontend` directory:

```powershell
npm ci
npm run build
```

The project keeps its existing dependency versions; no new frontend package is required for the editor integration.

## CKEditor static files

The React editor loads the existing Django bundle from:

`/static/django_ckeditor_5/dist/bundle.js`

It also loads the project's custom stylesheet from:

`/static/app/css/englishnote-editor.css`

The frontend's existing `VITE_API_BASE_URL` must point to the Django API root ending in `/api`. Safe environment templates are included as `backend/.env.example` and `frontend/.env.example`; copy them to local `.env` files and insert your own values. Django static files must be collected and served by the backend deployment (the project already configures WhiteNoise and `STATIC_ROOT`).

## Analytics interpretation

The lifetime `Total views` card includes the full pre-existing counter. The daily chart's view series begins only after the new view-event migration and code are deployed. There is deliberately no fabricated historical view trend.

## Files intentionally excluded from release archives

Do not ship `.env` files, database dumps, `.git`, Python virtual environments, `node_modules`, caches, or user-uploaded media as part of a source release. Keep production secrets in the deployment environment and retain the existing Railway media volume.
