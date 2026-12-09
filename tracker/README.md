# 90-Day Tracker

A dark, offline-first habit and goal tracker for the 2026-12-08 → 2027-03-07 plan. React + TypeScript + Vite, Recharts, lucide-react. No backend.

```bash
cd tracker
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # typecheck + production build into dist/
```

## Data

Everything is stored in `localStorage` under the key `ninety-day-tracker` as one versioned JSON object (`version: 1`). The light/dark preference is kept separately under `ninety-day-tracker-theme`, and the "tour seen" flag under `ninety-day-tracker-onboarded`, so neither touches tracked data or backups. Weekly reviews gained optional `notes` and `plan` fields; data and backups from older versions (without them) still load. Settings can download a backup, restore a validated backup, export CSV, or reset to the default plan. Dates are local-timezone `YYYY-MM-DD` keys.

`#/habits/new` and `#/goals/new` open the create dialog directly; empty-state buttons use them.

Fields added after the first release are all optional, and `normalizeData()` in `src/lib/validate.ts` fills them in when older data or backups load:

- `startDate`: Day 1, or `null` until the user presses **Start my 90 days** or checks in for the first time. Older data that already has check-ins starts on its first check-in day. While not started, the plan floats on today, so it always reads Day 1. `PLAN_START`/`PLAN_END` in `defaults.ts` are live bindings that the store updates on every render.
- `todos`: the to-do list (title, due date, Low/Medium/High priority, done). Never counted in habit completion.
- `categories`: user-created goal categories. Goals have an optional `category`; older goals show the category matching their area.
- Habits have an optional `icon` (key from `src/lib/icons.tsx`) and a free-text `target`.

"Reset to default plan" (Settings, type `RESET`) clears check-ins, reviews and body logs, restores the default habits, goals and milestones, and un-starts the plan. The to-do list and custom categories are kept.

## Offline / install

`pnpm build` emits `dist/sw.js`, a service worker that precaches every built file (including the lazily loaded PDF exporter), plus `manifest.webmanifest` and PNG icons, so the app is installable and works offline after the first visit. The service worker is only registered in production builds. Icons in `public/` were rendered from the logo SVG.

## Rules worth knowing

- Streaks count scheduled days only. Rest days never break a streak, and an unchecked today only breaks it once the day is over.
- Days before the start date are ignored in every average.
- Only today can be checked in. A day locks when it ends; past days are view-only on the Dashboard and Habits grid and are archived on the History page.
- "Strong day" means at least 7/8 of that day's scheduled habits are done.
- Dashboard and weekly stats track the default habits by fixed ids (`fajr`, `prayers`, `workout`, `deepwork`, `clean`). Renaming those habits is fine; deleting one makes its stat read zero.
- Saving a body measurement updates the Body goals: max reps keep the best value, weight uses the latest entry.
