# ResumeRun

ResumeRun is a mobile-first PWA for CSE students preparing for on-campus placements in India. It includes:

- 4-digit PIN auth
- daily task tracker with streaks and score progression
- resume upload and AI analysis
- weekly AI-generated placement prep tasks
- Groq-powered doubt chatbot
- company tracker
- push notification support

## Workspace

- `client`: React + Vite + Tailwind PWA
- `server`: Express + Drizzle ORM + SQLite-compatible schema
- `shared`: enums, score rules, labels, and validation helpers

## Local setup

1. Install Node.js 20+.
2. Copy `.env.example` to `server/.env` and fill in the values.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate`.
6. Run `npm run dev`.

## Deployment notes

- Frontend targets Vercel.
- Backend targets Render.
- Local development uses SQLite.
- Production can reuse the same Drizzle schema with a hosted SQL database if persistent SQLite is not available on the free tier.
