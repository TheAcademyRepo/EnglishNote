# EnglishNote

EnglishNote is an educational publishing platform built with Django REST Framework and React/Vite.

## Local setup

### Backend

1. Create and activate a Python virtual environment in `backend/`.
2. Install dependencies with `pip install -r requirements.txt`.
3. Copy `backend/.env.example` to `backend/.env` and configure your local database and Django settings.
4. Run `python manage.py migrate`.
5. Run `python manage.py collectstatic --noinput` when testing the production-style static-file setup.
6. Start Django with `python manage.py runserver`.

### Frontend

1. Copy `frontend/.env.example` to `frontend/.env`.
2. Confirm `VITE_API_BASE_URL` points to the backend API root and ends in `/api`.
3. Run `npm ci`.
4. Run `npm run dev` for local development or `npm run build` to create a production build.

## Author workspace update

See [AUTHOR_WORKSPACE_IMPLEMENTATION.md](AUTHOR_WORKSPACE_IMPLEMENTATION.md) for the Author Dashboard, analytics, CKEditor integration, publishing workflow, new migrations, and deployment notes.

## Secrets and user data

Never commit `.env` files, database backups, production credentials, user-uploaded media, Python virtual environments, or `node_modules`. Use deployment environment variables and preserve the existing Railway database and media volume.
