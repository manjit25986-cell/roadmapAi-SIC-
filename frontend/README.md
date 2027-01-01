# Pathly Frontend

The web app for Pathly. Enter something you want to learn and get a roadmap you can follow topic by topic. You can track progress, save or copy public roadmaps, export the graph as an image and install the site as an app.

**Live site:** https://roadmap-ai-sic-87nw.vercel.app

## Technologies

- React 19 and Vite
- React Router for pages
- React Flow and Dagre for the graph
- Firebase Authentication
- Motion for animations, Lucide for icons

## Setup

You need Node 24 and the backend running (see `backend/README.md`).

```bash
git clone https://github.com/manjit25986-cell/roadmapAi-SIC-.git
cd roadmapAi-SIC-/frontend
npm install
cp .env.example .env
```

`.env` needs your Firebase web app settings (Firebase console, Project settings) and the API address:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_API_URL=http://localhost:4000/api
```

If your backend runs on another port, change `VITE_API_URL` to match.

Start it:

```bash
npm run dev
```

Open http://localhost:5173.

## Pages

| Page | What you do there |
|---|---|
| `/` | Landing page for visitors |
| `/login` | Sign in or sign up |
| `/explore` | Browse public roadmaps |
| `/dashboard` | Your roadmaps |
| `/generate` | Make a new one with AI |
| `/roadmap/:slug` | View the graph, study topics, track progress |
| `/settings` | Theme and app settings |

## Where things are

```
src/pages/        one file per screen
src/components/   graph, drawers, navbar and other shared pieces
src/lib/          API calls and helpers
src/styles/       CSS
public/           icons
```

## Deploying

It runs on Vercel. Add the same variables in the project settings, with `VITE_API_URL` pointing to your deployed backend. In Firebase, add your domain under Authentication, Settings, Authorised domains.

## Installing as an app

Use **Download app** on the home or Settings page. On iPhone, open the site in Safari, tap Share, then Add to Home Screen.

The install prompt doesn't work under `npm run dev`. Test it on the deployed site.
