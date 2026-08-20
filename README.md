# OpsPilot

Internal operating system for a Founder's Office intern: **track, chase, and report** without ever committing money, dates, or scope to outside parties.

The human reviews and decides. The app tracks, flags, and drafts. **Nothing auto-sends externally** until someone clicks Approve / send.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router) + TypeScript + Tailwind |
| Backend / DB | Prisma + SQLite (snake_case table maps ready for Supabase/Postgres) |
| Auth | Signed HTTP-only session cookie, roles: `founder` / `intern` / `operator` |
| Scheduled jobs | `/api/jobs/run` + Vercel Cron (`vercel.json`) + `npm run jobs` |
| Notifications | In-app inbox; Slack is an **outbound draft** that only fires a webhook after approval |
| Google | Optional Calendar + Gmail OAuth (`/api/google/connect`) |

## Demo login

After seed:

- `intern@opspilot.local` / `opspilot`
- `founder@opspilot.local` / `opspilot`

## Local setup

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

- `/dashboard` — stale items, today's meetings, pending approvals, weekly report status
- `/tracker` — master tracker
- `/meetings` — weekly cadence + action extraction + action-log drafts
- `/agencies` — promised vs delivered, internal escalation only
- `/founder` — calendar, inbox triage, prep packs
- `/content` — content calendar
- `/documents` — file log + naming-convention flags
- `/support` — tier-1 tickets + canned drafts + routing
- `/hiring` — kanban + follow-up flags + onboarding checklist
- `/admin` — non-financial asset log (no payment fields)
- `/reports` — weekly one-pager + monthly roll-up

## Automation

| Cadence | What it does |
| --- | --- |
| Daily | Flag tracker items with no update in 48h (status ≠ done); stall content pending approval 48h+ and candidates past `CANDIDATE_FOLLOWUP_DAYS` |
| Weekly (Friday) | Draft `weekly_reports` from tracker, agencies, and content; prompt agency owners if this week's log is missing |
| Monthly | Roll the last weekly reports into `monthly_summaries` |
| On meeting save | Heuristic extraction of `ACTION` / `TODO` / checklist lines into **unconfirmed** action items, plus an email draft for attendees |

Mark a weekly report `sent` only after founder edit. Approving a Slack draft is the only path that may POST to `SLACK_WEBHOOK_URL`.

## Moving to Supabase

Tables already use `@@map("snake_case")`. Point `DATABASE_URL` at Postgres, change the Prisma `provider` to `postgresql`, and run `prisma db push` (or generate migrations).
