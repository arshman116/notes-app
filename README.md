# Noted — private notes app

A complete, self-hosted notes and productivity workspace: a Laravel REST API
with Sanctum SPA authentication, PostgreSQL, Redis, and a React + TypeScript SPA
with a TipTap editor, note types, templates, daily notes, reminders, checklists,
linked notes, advanced filters, personalization, tags, search, and secure
read-only email sharing.

## Stack

| Layer | Technology |
| --- | --- |
| API | Laravel 13, PHP 8.4, Sanctum, PostgreSQL 17, Redis 7 |
| Web | React 19, TypeScript (strict), Vite 8, React Router 7, TanStack Query 5, React Hook Form, Zod, Tailwind CSS, shadcn/ui, TipTap 3 |
| Local mail | Mailpit |
| Containers | Docker Compose; Coolify-compatible production Compose override |
| Tests | PHPUnit 12, Vitest 5 |

## Run locally

Requirements: Docker + Docker Compose. Everything else runs in containers.

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec -T backend php bin/sync-env-key.php /workspace/.env
docker compose up -d --force-recreate backend
docker compose exec -T backend php artisan migrate:fresh --force
docker compose exec -T backend php artisan db:seed --force
```

If `make` is available, the same flow is:

```bash
make setup
```

Services after startup:

| Service | URL |
| --- | --- |
| Frontend | http://localhost:8080 |
| API | http://localhost:8000/api/v1 |
| Mailpit | http://localhost:8025 |

Seeded local account (development only):

- Email: `demo@example.com`
- Password: `ChangeMe-LocalOnly!`

The seeder refuses to run outside local/testing unless `SEED_DEMO=true` is set
explicitly. Change or remove these credentials before exposing the app.

Useful commands:

```bash
docker compose ps
docker compose logs -f backend
docker compose exec -T backend php artisan migrate --force
docker compose exec -T backend php artisan db:seed --force
docker compose down
```

### Live source editing with HMR

The default Compose file builds the frontend into Nginx, which is ideal for a
stable local preview. For active development, use the overlay instead:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up -d --build
```

This runs Vite inside the frontend container and mounts Laravel source
directories into the backend, so ordinary source edits are reflected without a
rebuild. The SPA remains at http://localhost:8080 with HMR enabled. Rebuild
only when `package.json`, Composer dependencies, or a Dockerfile changes.

## What is implemented

- Registration, login, logout, and session lookup (`/api/v1/auth/*`) using
  Sanctum cookie authentication for the SPA.
- Notes CRUD with an explicit **Save note** action (including dirty/saved/failed
  status), a delete confirmation, and dashboard quick capture that uses the same
  notes API.
- **New Note** opens the full TipTap editor route; **Quick Draft** stays in
  place and opens a compact dialog that saves through the same notes API, then
  offers to open the saved note in the full editor.
- TipTap document editing with H1–H3, bold, italic, strike, code, lists,
  blockquotes, safe links, task lists, tables, and highlights. Content is stored
  as sanitized JSONB; plain text and checklist completion counts are derived on
  the server.
- Tags: 1–30 characters, lowercased, whitespace-normalised, deduplicated, and
  unique per user. Up to 30 tags per note.
- Ten note types (General, Study, Work, Ideas, Meeting, To-do, Journal,
  Research, Technical, Personal) are separate metadata from tags. Five
  structured templates can prefill the editor: Study, Meeting, Journal,
  Project, and Research.
- Pin, favourite, archive, restore, recent-note tracking, and dedicated sidebar
  focus views for Recent, Favourites, Pinned, Reminders, and Archived.
- Reminders appear in the editor, the Reminders view, and in-app notifications.
  Daily notes are user-scoped by date and can be created or reopened from the
  command palette; the calendar groups notes by modification date.
- Notes can be linked to other owned notes; a separate related-notes panel shows
  other owned notes sharing tags. All link and related queries are ownership
  scoped.
- Search across note titles and generated plain text, with tag and type filters,
  archived/favourite/pinned/reminder filters, date ranges on creation or update
  time, and updated/created/title/oldest sorting with pagination.
- Personalization is persisted in the database (`user_preferences`): light,
  dark, or system theme; forest/sage/sky/amber/violet/rose accents; inter/serif/
  mono fonts; compact spacing; grid/list view; sidebar collapse; and reminder
  notifications.
- Email sharing: a 32-character random token is hashed with SHA-256 before
  storage, sent by Laravel Mail, expires after 7 days, and can be revoked.
  Shared links are read-only, expose only title and sanitized content, and
  return a generic `404` when invalid, expired, or revoked.
- Ownership is enforced on every user-owned note, tag, share, link, and
  preference query; catalog endpoints require an authenticated session.
  Cross-user resources return `404`.
- Shared content is rendered from TipTap JSON as React elements — never with
  `innerHTML` or raw HTML injection.
- The SPA includes a keyboard command palette (`Ctrl/Cmd + K`) with note results,
  focused views, daily notes, templates, and settings; search highlighting;
  accessible responsive navigation; a real focus-writing mode; and word/
  character/reading metrics.

## API

All private endpoints require an authenticated Sanctum session.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create account and start session |
| `POST` | `/api/v1/auth/login` | Start session |
| `POST` | `/api/v1/auth/logout` | End session |
| `GET` | `/api/v1/auth/me` | Current user |
| `GET` | `/api/v1/notes` | List/search/filter notes (see below) |
| `POST` | `/api/v1/notes` | Create note |
| `GET` | `/api/v1/notes/{id}` | Get note and update `last_accessed_at` |
| `PUT` | `/api/v1/notes/{id}` | Update note |
| `DELETE` | `/api/v1/notes/{id}` | Delete note |
| `POST` | `/api/v1/notes/{id}/archive` | Archive a note |
| `POST` | `/api/v1/notes/{id}/restore` | Restore an archived note |
| `POST` | `/api/v1/notes/{id}/links` | Link another owned note (`target_note_id`) |
| `DELETE` | `/api/v1/notes/{id}/links/{targetId}` | Remove a note link |
| `GET` | `/api/v1/notes/{id}/related` | Other owned notes sharing tags |
| `GET` | `/api/v1/tags` | Tags used by the current user |
| `GET` | `/api/v1/note-types` | Available note type metadata |
| `GET` | `/api/v1/templates` | Available note template metadata |
| `GET` | `/api/v1/preferences` | Current user preferences (created lazily) |
| `PUT` | `/api/v1/preferences` | Update current user preferences |
| `POST` | `/api/v1/daily-notes` | Create or reopen a daily note (`date` is optional) |
| `GET` | `/api/v1/notes/{id}/shares` | Sharing history |
| `POST` | `/api/v1/notes/{id}/shares` | Email a read-only link |
| `DELETE` | `/api/v1/notes/{id}/shares/{shareId}` | Revoke a link |
| `GET` | `/api/v1/shared/{token}` | Public, read-only shared note |

`GET /api/v1/notes` accepts `search`, `tag`, `type`, `archived`, `favourite`,
`pinned`, `reminder=upcoming`, `date_from`, `date_to`,
`date_field=created_at|updated_at`, `sort=updated|created|title|oldest`, `page`,
and `per_page`. Boolean filters are enabled with `1`. By default, non-archived
notes are returned; pinned notes lead most sorted views. `sort=oldest` orders by
`created_at` ascending.

A note payload looks like:

```json
{
  "title": "Trip planning",
  "content": { "type": "doc", "content": [{ "type": "paragraph" }] },
  "tags": ["travel", "lisbon"],
  "type": "personal",
  "is_pinned": false,
  "is_favourite": true,
  "is_archived": false,
  "reminder_at": "2026-12-01T09:00:00Z",
  "template_key": "journal",
  "daily_date": null
}
```

Only `title`, `content`, `content_text`, and `tags` remain core fields; the
other fields are optional metadata with safe defaults. Single resources are
wrapped as `{"data": {...}}`; lists include `data` and `meta`. Share responses
expose only recipient, status, and timestamps — never the raw token or token
hash, and `GET /api/v1/shared/{token}` exposes only the note title and
sanitized content.

### Database additions

Three additive migrations support the workspace without replacing the original
schema:

- `2026_01_02_000001_add_note_metadata_columns` adds `type`, `is_pinned`,
  `is_favourite`, `is_archived`, `reminder_at`, `template_key`, `daily_date`,
  and `last_accessed_at` to `notes`, plus owner-scoped indexes and a unique
  `(user_id, daily_date)` constraint for daily notes.
- `2026_01_02_000002_create_note_links_table` stores user-scoped note-to-note
  links with uniqueness on each source/target pair and cascade deletion.
- `2026_01_02_000003_create_user_preferences_table` stores theme, accent, font,
  compact spacing, view mode, sidebar state, and reminder preference per user.

## Tests

Backend (PHPUnit 12):

```bash
docker compose exec -T backend php bin/ensure-test-db.php
docker compose exec -T backend ./vendor/bin/phpunit
```

Current result: **OK (55 tests, 502 assertions)**. The original 34 backend tests
remain green alongside 21 expansion tests covering metadata, catalogs,
preferences, daily notes, links, ownership, and content sanitization.

Frontend (typecheck, Vitest, production build):

```bash
docker compose -f compose.yaml run --rm frontend-tools run typecheck
docker compose -f compose.yaml run --rm frontend-tools run test
docker compose -f compose.yaml run --rm frontend-tools run build
```

Current result: typecheck and build pass; Vitest passes **32 tests across 6
files**, including expansion tests for note cards, templates, settings
persistence, calendar grouping, related notes, reminders, and note links. The
build reports a chunk-size advisory for the initial bundle and editor chunk;
this is a performance warning, not a failure.

With `make`:

```bash
make test
make frontend-check
```

Laravel 13 no longer ships `artisan test`; the project uses `vendor/bin/phpunit`
directly.

Compose configuration was also validated for both overlays:

```bash
docker compose -f compose.yaml -f compose.dev.yaml config --quiet
docker compose -f compose.yaml -f compose.coolify.yaml config --quiet
```

A live Docker API check against the seeded local account verified login/session,
preference reads and writes, note type and template catalogs, metadata create,
checklist counts, linking, related notes, archive/restore, daily-note reuse,
expanded filters, and `404` isolation for cross-user note access and linking.

## Deploying with Coolify

A production-oriented Compose file is provided at `compose.coolify.yaml`. It
builds the same backend and frontend images, uses persistent volumes for
PostgreSQL, Redis, and Laravel storage, and does not publish host ports — let
Coolify's proxy route domains to the services.

1. Import the repository into Coolify as a **Docker Compose** application and
   select `compose.coolify.yaml`.
2. Set these variables in Coolify (no secrets belong in Git):
   - `APP_KEY` — generate with `php artisan key:generate --show` or any 32-byte
     base64 key.
   - `APP_URL=https://api.example.com`
   - `FRONTEND_URL=https://notes.example.com`
   - `VITE_API_URL=https://api.example.com`
   - `SANCTUM_STATEFUL_DOMAINS=notes.example.com,api.example.com` — **hostnames
     only, no schemes or paths**.
   - `CORS_ALLOWED_ORIGINS=https://notes.example.com` — full origin.
   - `SESSION_DOMAIN=.example.com` when the API and SPA are subdomains of the
     same registrable domain; otherwise SPA cookie auth will not work.
   - `SESSION_SECURE_COOKIE=true`, `APP_DEBUG=false`, `APP_ENV=production`.
   - Real `DB_*`, `REDIS_*`, and `MAIL_*` values.
3. Expose the backend service on domain `api.example.com` and the frontend
   service on `notes.example.com`, both targeting container port `80`.
4. After the first deploy, run a one-off command in the backend service:

   ```bash
   php artisan migrate --force
   ```

   Do not enable the demo seeder in production (`SEED_DEMO=false`).
5. Rebuild the frontend whenever `VITE_API_URL` changes — Vite bakes it into
   the JavaScript bundle at build time.

The local `compose.yaml` is intended for development: it publishes ports
`8000`, `8080`, and `8025` and includes Mailpit. Do not use it unchanged for a
public deployment.

## Configuration notes

- Copy `.env.example` to `.env`; `.env` is gitignored. The setup target generates
  `APP_KEY` inside the backend container.
- For SPA auth the browser origin must be listed in both
  `SANCTUM_STATEFUL_DOMAINS` (hostname) and `CORS_ALLOWED_ORIGINS` (full origin).
- `SESSION_DRIVER=redis` and `CACHE_STORE=redis` are used locally and in
  production. The `cache` Redis connection uses database `1`; sessions use `0`.
- Mail is sent through Mailpit locally. Configure a real SMTP provider before
  sharing notes publicly.

## Repository layout

```text
backend/   Laravel API, migrations, tests, Dockerfile
frontend/  React SPA, Vitest config, nginx config, Dockerfile
compose.yaml          Local development stack
compose.dev.yaml      Live-source/HMR overlay for compose.yaml
compose.coolify.yaml  Production-oriented Coolify stack
Makefile              Convenience wrappers (optional)
```

No commits or deployments are made by this repository; it is ready to be
committed and deployed by you.
