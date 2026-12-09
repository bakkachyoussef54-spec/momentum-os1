# 90-Day Tracker

A dark, offline-first habit and goal tracker for the 2026-12-08 → 2027-03-07 plan. React + TypeScript + Vite, Recharts, lucide-react. No backend.

```bash
cd tracker
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # typecheck + production build into dist/
```

## Data

Everything is stored in `localStorage` under the key `ninety-day-tracker` as one versioned JSON object (`version: 1`). The light/dark preference is kept separately under `ninety-day-tracker-theme`, so it never touches tracked data or backups. Settings can download a backup, restore a validated backup, or reset to the default plan. Dates are local-timezone `YYYY-MM-DD` keys.

`#/habits/new` and `#/goals/new` open the create dialog directly; empty-state buttons use them.

## Rules worth knowing

- Streaks count scheduled days only. Rest days never break a streak, and an unchecked today only breaks it once the day is over.
- Days before the start date are ignored in every average.
- "Strong day" means at least 7/8 of that day's scheduled habits are done.
- Dashboard and weekly stats track the default habits by fixed ids (`fajr`, `prayers`, `workout`, `deepwork`, `clean`). Renaming those habits is fine; deleting one makes its stat read zero.
- Saving a body measurement updates the Body goals: max reps keep the best value, weight uses the latest entry.
