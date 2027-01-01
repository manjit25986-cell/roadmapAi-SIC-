# Pathly Backend

The API for Pathly, a site that turns a learning goal or an exam such as SSC CGL into a roadmap you can follow. This part handles login, AI generation, progress and saved roadmaps.

**Live site:** https://roadmap-ai-sic-87nw.vercel.app

## Technologies

- Node.js 24 and Express 5
- PostgreSQL on Neon, with Prisma 7
- Firebase Authentication
- Groq (`openai/gpt-oss-20b`) for generating roadmaps
- Zod for checking input

## Setup

You need Node 24, a Neon database, a Firebase project and a Groq API key.

```bash
git clone https://github.com/manjit25986-cell/roadmapAi-SIC-.git
cd roadmapAi-SIC-/backend
npm install
cp .env.example .env
```

Fill in `.env`:

| Variable | What it's for |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `FIREBASE_PROJECT_ID` | Used to check login tokens |
| `GROQ_API_KEY` | The server won't start without it |
| `GROQ_MODEL` | Optional. Defaults to `openai/gpt-oss-20b` |
| `AI_DAILY_LIMIT` | Roadmaps per user per day. Defaults to 5 |
| `CLIENT_URL` | Your frontend URL, so CORS lets it through |
| `PORT` | Defaults to 4000 |

Then create the tables and start the server:

```bash
npx prisma migrate deploy
npm run dev
```

It runs at http://localhost:4000 unless you set `PORT`.

## Where things are

A request goes route, auth check, controller, service, database.

```
prisma/            schema and migrations
src/routes/        URLs
src/controllers/   reads the request, sends the response
src/services/      the actual logic (AI code is in services/ai)
src/validators/    input rules
src/middlewares/   auth and errors
```

## API routes

All routes start with `/api`. "Login" means you must send a Firebase ID token.

| Route | What it does | Login |
|---|---|---|
| `GET /me` | Your account (created on first sign-in) | Yes |
| `GET /me/roadmaps` | Roadmaps you own | Yes |
| `GET /me/saved` | Roadmaps you saved | Yes |
| `POST /ai/generate-roadmap` | Builds a new roadmap from your goal | Yes |
| `GET /roadmaps` | Lists public roadmaps, 20 at a time | No |
| `GET /roadmaps/:slug` | Opens one roadmap with its topics and links | Only if private |
| `PATCH /roadmaps/:id` | Changes title, description or visibility | Owner |
| `DELETE /roadmaps/:id` | Deletes it | Owner |
| `POST /roadmaps/:id/copy` | Makes your own private copy | Yes |
| `PATCH /roadmaps/:id/schedule` | Re-plans the study weeks | Owner |
| `PUT /roadmaps/:id/save` | Saves it to your list | Yes |
| `DELETE /roadmaps/:id/save` | Removes it from your list | Yes |
| `GET /roadmaps/:id/progress` | Your progress on it | Yes |
| `POST /roadmaps/:id/topics` | Adds a topic | Owner |
| `POST /roadmaps/:id/links` | Connects two topics | Owner |
| `PATCH /topics/:id` | Edits a topic | Owner |
| `DELETE /topics/:id` | Deletes a topic | Owner |
| `PUT /topics/:id/progress` | Marks it learning, done or skipped | Yes |
| `POST /topics/:id/resources` | Adds a study link | Owner |
| `PATCH /resources/:id` | Edits a study link | Owner |
| `DELETE /resources/:id` | Deletes a study link | Owner |
| `DELETE /links/:id` | Removes a connection | Owner |

Unlisted roadmaps open for anyone with the link. Private ones open only for their owner.

