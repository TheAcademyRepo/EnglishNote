ENGLISHNOTE — REMAINING PHASES 4–7 (COMBINED PATCH)

This ZIP contains the remaining four requested phases together. It is an incremental patch, not a full project copy. Extract it into the existing EnglishNote project root and allow the listed files to be replaced.

PREREQUISITES
- Apply Phase 1 (Backend Content Foundations) first. It adds the ContentTag model, taxonomy image fields, titleless DailyPost support, and their migrations.
- Apply Phase 2 (Homepage Upgrade) and Phase 3 (Social DailyPosts) as already supplied.
- If Phase 1 has not been installed yet, install its ZIP and run `python manage.py migrate` from backend before this patch.

PHASE 4 — BLOGPOST TAGS AND RICH-TEXT DISPLAY
- Adds create/edit support for comma-separated tags/hashtags on Educational Posts.
- Stores tags through the ContentTag relation introduced in Phase 1 and exposes tag_names for display.
- Displays tags on publishing detail views.
- Adds explicit H1/H2/H3, paragraph, list, image, quote and code-block typography for published rich text in BlogDetails, ContentDetails and NoteDetails.

PHASE 5 — AUTHOR EDITING AND PUBLISHING PERMISSIONS
- Saves a version snapshot before editing already-published content.
- Editing an author's own published content no longer silently changes its status to draft or clears published_at. The edited content remains live.
- The Edit Content screen supports titleless DailyPosts and keeps the tags editable for Posts.

PHASE 6 — AUTHOR SUBJECT/TOPIC MANAGEMENT
- Adds optional image upload when creating Subjects and Topics.
- Adds optional image replacement when editing Subjects and Topics.
- Uses the existing backend taxonomy permissions: Authors and Editors can manage Subjects/Topics; Administrators retain their existing permissions. Category management remains restricted to Administrators as configured in the project.

PHASE 7 — NOTE TOPIC FILTERING
- Note creation first asks for a Subject.
- The Topic selector only displays Topics belonging to that Subject.
- Includes a topic search field to make large topic lists easier to navigate. Changing the Subject clears the previously selected Topic.

INSTALLATION
1. Commit or back up your current project.
2. Extract this ZIP into the EnglishNote project root.
3. Replace only the files included in this ZIP.
4. From the backend folder run: `python manage.py check`
5. No new database migration is introduced by Phases 4–7. The tags and taxonomy image migrations are part of Phase 1.
6. From the frontend folder run: `npm run dev` and test creating/editing a Post, editing a published Post/Note, uploading a Subject/Topic image, and creating a Note after selecting a Subject.

IMPORTANT TEST NOTES
- Python syntax compilation and JSX parser checks were performed on the changed files.
- A complete Django runtime check, frontend production build, database migration, and Railway test were not run in this environment. Test locally before pushing/deploying.
- The published-content update behavior is intentionally immediate: changes to a published item remain visible on the live page. If you prefer edits to require editorial review before going live, that workflow should be implemented separately.
- Tags are comma-separated in the editor (for example: jamb, mathematics, study-tips); the # prefix is optional.
