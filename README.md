# VitaIQ — vitalstats.netlify.app

Free Apple Watch health dashboard + nutrition tracking + AI coach.
Rebuilt on 9 Nov 2026 from the live site (deploy of 16 Sep 2026) after the iMac was reformatted, plus the newer dashboard.

## How changes go live (no Mac needed)

Code lives on GitHub at **waigit/vitaiq** (branch `main`). Netlify project **vitalstats** is linked to it:
every push to `main` is built by Netlify (`npm run build`, publish `dist`, functions `netlify/functions`,
all from `netlify.toml`) and published to https://vitalstats.netlify.app automatically.

- Ask Claude (any device) for a change → it pushes to `main` → live in ~2 minutes.
- Or edit a file on github.com and commit to `main`.
- A failed build never publishes — the previous version stays live.
- Deploy history: Netlify → vitalstats → Deploys.

## Working on a computer (optional)

```
git clone https://github.com/waigit/vitaiq && cd vitaiq
npm install
npm i -g netlify-cli && netlify login && netlify link   # pick vitalstats
netlify dev     # local test incl. AI functions
```
Commit and push to `main` to deploy — no `netlify deploy` needed.

## Netlify environment variables (already set on Netlify — nothing to do)

- `ADMIN_PASSWORD` — admin page password (type "vitaiq" on the landing page to open admin).
- `VITAIQ_OPENROUTER_KEY` — used by both AI functions. Don't rename it to `OPENROUTER_API_KEY`: Netlify's AI Gateway silently overrides that name.

## Layout

```
src/App.jsx                  page routing (landing / dashboard / admin — type "vitaiq" for admin)
src/components/Landing.jsx   landing page, language strings, upload handling
src/components/Dashboard.jsx all dashboard tabs, AI coach, nutrition
src/components/Admin.jsx     affiliate link admin
src/lib/parseHealth.js       reads the Simple Health Export CSV zip in the browser
src/lib/supabase.js          Supabase (users, uploads, affiliates, nutrition logs, meal photos) — loaded lazily
src/lib/shortcutSync.js      "Sync from iPhone": reads #sync=... data sent by the VitaIQ Sync Apple Shortcut
public/shortcut.html         setup guide: one-tap install of the VitaIQ Sync shortcut (iCloud link in src/lib/shortcutSync.js)
public/VitaIQ Sync.shortcut  the same shortcut as a file (fallback download) — replace both when the shortcut changes
src/lib/handoff.js           "View on a computer": QR code → iPhone sends its data, end-to-end encrypted (AES-GCM)
netlify/functions/handoff.js      one-time relay for that ciphertext (Netlify Blobs store vitaiq-handoff, 10-min expiry, deleted on pickup)
src/lib/visits.js            visitor count: tells /api/visit once per visit (random ID in this browser, no cookies)
src/components/Visitors.jsx  Admin → Visitors page
netlify/functions/visit.js         stores a visit (Netlify Blobs store vitaiq-visits, kept 90 days)
netlify/functions/visitor-stats.js visitor list, only with the pass admin-auth gives after the right password
src/components/Referrals.jsx       /#referrals page and the landing-page row that opens it
src/components/ReferralsAdmin.jsx  Admin → Referrals: paste links, show / hide them
netlify/functions/referrals.js     stores those links (Netlify Blobs store vitaiq-referrals); changes need the admin pass
netlify/lib/                       shared by those functions: what a visit contains, the admin pass
netlify/functions/chat.js         AI Coach  → OpenRouter qwen/qwen3-14b
netlify/functions/analyze-food.js food photo → OpenRouter google/gemini-2.5-flash-lite
supabase/*.sql               table definitions (already applied — keep for reference)
```

## Added 9 Nov 2026

- Upload history: each upload merges into a history kept in the browser (`src/lib/history.js`), so trends keep growing; "Clear" on the Today tab wipes it.
- Streaks (7h+ sleep, 8k steps, 3+ workouts/week, meals logged), 10-second daily check-in with next-day-HRV insights (`src/lib/insights.js`, `src/components/Extras.jsx`).
- "Share my week" story image (`src/lib/shareCard.js`), Add-to-Home-Screen app (`public/manifest.webmanifest`, icons).
- AI Coach quick buttons (Plan my week, Train hard today?, Fix my sleep); coach sees streaks and check-ins.
- Admin password checked server-side by `netlify/functions/admin-auth.js` against the `ADMIN_PASSWORD` env var.
- Fixed: steps double-counted iPhone + Watch; cramped header on phones; Effort/Vitals drill-down showed placeholder values.

## Changes compared with the 16 Sep live site

- Sleep tab: personal sleep need, 7-night sleep debt, real bedtime tip (replaces fixed "7.8 hrs" and invented tips).
- Effort tab: new Training Load card (7-day vs 28-day strain, overtraining warning).
- Blood Pressure tab: shows real cuff readings when present, otherwise says so — no more estimated numbers; new Heart Trend card.
- AI Coach gets sleep need, sleep debt, training load and "never invent BP".
- Fixed: bed/wake times were read 8 hours late in Malaysia (habit insights said nearly every night was "after midnight").
- Fixed: naps made Sleep Consistency 0/100.
- Fixed: Sleep Stages always showed Core 0h.
- Food analysis function rewritten (original source was lost); reads `VITAIQ_OPENROUTER_KEY`, falls back to the old name.

## Added 10 Nov 2026

- Sync from iPhone without the CSV app: an Apple Shortcut ("VitaIQ Sync", guide at /shortcut.html) reads Apple Health
  and opens `/#sync=<gzip+base64 text>`. The data stays in the URL fragment (never sent to a server) and goes through
  the same analysis as the ZIP upload (`analyzeRows` in parseHealth.js), then merges into history.
- Today tab: "Sync from iPhone" card with a 7 / 30 days / 3 / 6 months picker that launches the shortcut.
- Black-page fix: Supabase loads lazily; crashes show a "VitaIQ hit a snag" screen.

## Added 25 Dec 2026

- Visitor tracking: Admin → Visitors shows other people per day, country, device, referring site and each visitor.
  Logging in to admin marks that device as yours; "This is me" marks your other ones (e.g. the Home Screen app).
  Stored per visit: time, random ID, country, device type, referring site. No IP address, no health data. Bots are skipped.
- Admin also opens at /#admin (for phones, where you can't type "vitaiq").
- Referral sign-up links (Shopee, moomoo, Luno…): pasted in Admin → Referrals, shown at /#referrals and on the landing page.
  Only links switched on are shown. The starting list (moomoo, Luno and ShopBack on) is in netlify/functions/referrals.js and is used until
  the first save in Admin; after that only the saved list counts. Investing and crypto links always carry a small
  "can go down as well as up" line. Card pictures are in public/referrals/, matched by each link's `look`.
  Shopee's affiliate terms ban lucky draws (6.4(i)) and links to other shopping platforms (6.2(e)) on this site.

## Added 26 Dec 2026

- Sessions never ask for a tag: unnamed ones are just "Workout" (naming by hand is optional). The same session found by two
  syncs is shown once, and heart rates are whole numbers (`mergeSessions` in `src/lib/sessions.js`).
- Workout names from a shortcut: `#Workouts types` / `starts` / `ends` in the sync text. A sync with only workouts adds names to
  the saved dashboard and leaves everything else alone (`mergeWorkoutsOnly`). Apple's Shortcuts has no action that reads
  workouts; the free Actions app (sindresorhus.com/actions, iOS 26+) adds "Find Workout". Keep it in a separate shortcut
  ("VitaIQ Workouts"): inside VitaIQ Sync it would break the sync for people without that app.
