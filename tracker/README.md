# 90-Day Tracker

Personal habit and goal tracker for the 8 Dec 2026 → 7 Mar 2027 plan. Static React app; all data stays in the browser (`localStorage`), with JSON backup/restore under Settings.

```sh
pnpm exec vite --config tracker/vite.config.ts            # dev server on :4321
pnpm exec vite build --config tracker/vite.config.ts      # outputs tracker/dist
```

Deploy `tracker/dist` to any static host (Netlify drop, Vercel, Cloudflare Pages, GitHub Pages).
