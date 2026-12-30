# Roadmap API

Backend for creating, sharing and following learning roadmaps, with AI generation.

**Stack:** Node.js, Express 5, Prisma 7, PostgreSQL (Neon), Firebase Auth, Zod, Groq (`openai/gpt-oss-20b`).

**Flow:** route → auth middleware → controller → service → Prisma.

## Setup

Requires Node.js 22.18 or newer (the generated Prisma client is TypeScript).

```bash
npm install
cp .env.example .env      # then fill it in
npx prisma generate
npx prisma migrate deploy
npm run dev               # or: npm start
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `FIREBASE_PROJECT_ID` | Firebase project used to verify ID tokens |
| `GROQ_API_KEY` | Required, the server will not start without it |
| `PORT` | Default `4000` |
| `AI_DAILY_LIMIT` | AI generations per user per 24 hours, default `5` |

CORS allows `http://localhost:5173` only; change it in `src/server.js`.

### If your database already ran the old migrations

The `CREATE EXTENSION IF NOT EXISTS pg_trgm;` line was added to the `20261230083722_init` migration. Editing an applied migration changes its checksum, so `prisma migrate dev` may report it as modified and ask to reset the database, **which deletes all data**. Do not accept a reset on a database you care about. `prisma migrate deploy` does not reset.

## Authentication

Send a Firebase ID token: `Authorization: Bearer <token>`. The token must include an email. The user is created on first login.

## Access rules

| Visibility | Who can view |
|---|---|
| `PUBLIC` | Anyone, and it appears in the public list |
| `UNLISTED` | Anyone with the link |
| `PRIVATE` | Owner only; others get `404` |

Only the owner can edit or delete. Others get `403` (or `404` if it is private).

## Endpoints

All paths start with `/api`. Auth: ✔ required, ○ optional, – none.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/roadmaps?cursor=` | – | Public roadmaps, newest first, 20 per page. Returns `{ items, nextCursor }` |
| GET | `/roadmaps/:slug` | ○ | Roadmap with creator, topics, resources and links |
| PATCH | `/roadmaps/:id` | ✔ | `title`, `description`, `visibility` |
| DELETE | `/roadmaps/:id` | ✔ | Delete roadmap and its contents |
| POST | `/roadmaps/:id/topics` | ✔ | `title`, optional `content`, `kind`, `x`, `y` |
| POST | `/roadmaps/:id/links` | ✔ | `fromTopicId`, `toTopicId` |
| GET | `/roadmaps/:id/progress` | ✔ | Your progress on this roadmap |
| PUT | `/roadmaps/:id/save` | ✔ | Save |
| DELETE | `/roadmaps/:id/save` | ✔ | Unsave |
| PATCH | `/topics/:id` | ✔ | Update topic |
| DELETE | `/topics/:id` | ✔ | Delete topic |
| PUT | `/topics/:id/progress` | ✔ | `status`: `LEARNING`, `DONE`, `SKIPPED` |
| POST | `/topics/:id/resources` | ✔ | `title`, `url`, `format`, optional `isFree`, `position` |
| PATCH | `/resources/:id` | ✔ | Update resource |
| DELETE | `/resources/:id` | ✔ | Delete resource |
| DELETE | `/links/:id` | ✔ | Delete link |
| GET | `/me` | ✔ | Current user |
| GET | `/me/roadmaps` | ✔ | Your roadmaps, latest update first |
| GET | `/me/saved` | ✔ | Saved roadmaps, newest first |
| POST | `/ai/generate-roadmap` | ✔ | `goal`, optional `experienceLevel`, `weeklyHours`, `duration`, `preferences` |

`format` is one of `ARTICLE`, `VIDEO`, `COURSE`, `DOCS`, `BOOK`. `kind` is `MAIN`, `SUBTOPIC` or `CHECKPOINT`.

**Errors:** `400` invalid input, `401` missing or bad token, `403` not allowed, `404` not found, `409` already exists, `429` daily AI limit, `500` server error.

The AI limit covers a rolling 24 hours. Failed generations do not count against it.

## Not built yet

Tag endpoints, forking and images (marked "later" in the template). There is also no endpoint for creating an empty roadmap; roadmaps are created by AI generation.
