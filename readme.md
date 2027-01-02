# Pathly

Pathly turns a learning goal, or an exam like SSC CGL, into a roadmap you can follow. You say what you want to learn, where you are now and how much time you have. It gives you the topics in order and a week-by-week plan.

**[Try it live](https://roadmap-ai-sic-87nw.vercel.app)**

![Explore page with public roadmaps](docs/explore.png)

## Why we built it

There is plenty of free material online, but it rarely tells you what to study first or what comes after. Pathly puts the topics in order so you can spend your time learning instead of planning.

## How it works

### 1. Set your goal

Type a goal, pick your level, and choose your weekly hours and duration. You can also mention what you already know or how you like to learn.

![Form for creating a roadmap](docs/create.png)

### 2. Follow the path

The roadmap is split into beginner, intermediate and advanced stages. Each module shows its weeks and estimated hours.

![Path view grouped by level](docs/path.png)

### 3. Track your progress

Switch to the flowchart to see how topics connect. Mark them as you go, and Pathly shows what's up next.

![Flowchart view of a roadmap](docs/flowchart.png)

## Features

- Roadmaps generated from your goal, level and available time
- Path, flowchart and weekly plan views
- Topic search and progress filters
- Public roadmaps you can search, save or copy
- Flowchart export as an image
- Installable as an app

## Behind the roadmap

A full syllabus is too much to ask for in one AI request, so we build it in steps:

1. The model first outlines 6 to 10 modules.
2. It then writes the topics for one module at a time, which helps us stay within rate limits.
3. Each module ends with a practical project as a checkpoint.
4. The server orders prerequisites first and spreads the hours across weeks.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, React Flow, Dagre, Motion |
| Backend | Node.js 24, Express 5, Zod |
| Database | PostgreSQL (Neon), Prisma 7 |
| Login | Firebase Authentication |
| AI | Groq, `openai/gpt-oss-20b` |
| Hosting | Vercel |

## Running it locally

You need Node 24, a Neon database, a Firebase project and a Groq API key.

```bash
git clone https://github.com/manjit25986-cell/roadmapAi-SIC-.git
cd roadmapAi-SIC-
```

Set up the [backend](backend/README.md) first, then the [frontend](frontend/README.md).

## Testing
Backend and frontend tests run on GitHub Actions. See [TESTING.md](TESTING.md).

### made with ❤️