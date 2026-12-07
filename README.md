# The Fit Book

A personal outfit lookbook: 110 outfits, 55 pieces, sized for 4′8″ with room to grow.
Vite + React + TypeScript, installable as a home-screen app (PWA), deployed on Vercel.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server at http://localhost:5173 |
| `npm test` | Data checks: ids, colors, totals, and the lookbook rules |
| `npm run lint` | ESLint |
| `npm run build` | Typecheck, build to `dist/`, prerender share tags for every page |
| `npm run preview` | Serve the built site at http://localhost:4173 |
| `npm run smoke` | Click-through test against `npm run preview` |
| `npm run screens` | Screenshots at 360/390/768/1280/1600 into `reports/screens/` |
| `npm run assets` | Re-render app icons and the share image into `public/` |
| `npm run check-links` | Open every product link in Chrome and write `reports/link-report.md` |
| `npm run apply-prices -- <id> …` | Apply new prices you approved from the report (`--all` for every change) |

## Data

Everything lives in `src/data/lookbook.json`. Outfit totals are always computed from piece prices;
the stored `total` is only used by the tests to catch drift. Rules from the brief are enforced in
`tests/data.test.ts`.

## Deploying (first time)

1. **Make a GitHub repo.** On github.com, click **New repository**, name it `fit-book`, keep it
   private or public, and don't add a README. Then in this folder:
   ```
   git remote add origin https://github.com/<you>/fit-book.git
   git push -u origin main
   ```
2. **Connect Vercel.** Sign in at vercel.com with GitHub, click **Add New → Project**, pick the
   `fit-book` repo, and click **Deploy**. Vercel reads `vercel.json`, so no settings need changing.
3. **Get the URL.** When the build finishes, Vercel shows a URL like `fit-book-xyz.vercel.app`.
   Every push to `main` redeploys automatically. Share links pick up the production URL by
   themselves (`VERCEL_PROJECT_PRODUCTION_URL`); on another host, set `SITE_URL` when building.
4. **Add to an iPhone home screen.** Open the URL in **Safari**, tap **Share** (square with an
   arrow), scroll down, tap **Add to Home Screen**, then **Add**. It opens full screen with the
   FB icon and works offline after the first visit.

Fallback hosting: `npm run build` makes a static `dist/` that works on Netlify or GitHub Pages
(`dist/404.html` handles deep links there).
