# EnglishNote creation workflow fixes

This source package contains fixes for the Article, Educational Post, Note, and DailyPost creation workflows.

## What changed

- Added the missing `note` value to `ContentItem.ContentType`. The serializer referenced `ContentItem.ContentType.NOTE` even though the model did not define it; this could raise an `AttributeError` during validation for every content type.
- Added the `0005_add_note_content_type` migration to update Django's recorded choices. It does not delete or rewrite existing content.
- Synced the model and serializer with SEO fields already introduced by migration `0004` so those values are stored and returned.
- Made custom slugs writable while keeping uniqueness validation.
- Kept the intended taxonomy rules: Articles and Educational Posts require a Category; Notes require a Topic; DailyPosts do not require either.
- Aligned creation permissions: Contributors can submit permitted content for review; Editors can create Notes only and those Notes remain drafts; Authors and Administrators can publish their permitted content.
- Imported `ValidationError` in publishing views, where the review endpoint uses it.
- Added the missing Note route used by the Author dashboard and added Create Note navigation for eligible roles.
- Corrected the Editor dashboard's Create Lesson shortcut so it opens the Lesson form rather than the Note form.
- Included newly published publishing Notes in the discovery filter and author profile content-type counts.
- Added publishing API tests for Author and Editor Note creation and Editor restrictions.

## Apply locally

1. Back up your existing EnglishNote folder and database first.
2. Copy/merge the files from this package into your existing project. Keep your existing `.git` directory, `.env` files, uploaded media, and local database.
3. In the backend folder, run:

   ```bash
   python manage.py migrate
   python manage.py test publishing
   ```

4. In the frontend folder, run:

   ```bash
   npm install
   npm run build
   ```

5. Test the four creation forms while signed in with the appropriate roles before deploying.

## Package exclusions

For safety and portability, this source ZIP does not include `.git`, virtual environments, `node_modules`, local `.env` secrets, SQLite database backups, generated build output, or uploaded media. Your `.env.example` template is retained.
