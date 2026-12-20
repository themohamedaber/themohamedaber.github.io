# Portfolio analytics dashboard (local only)

A private dashboard for the [GoatCounter](https://www.goatcounter.com) stats of
[themohamedaber.github.io](https://themohamedaber.github.io).

It shows:

- **Visits**, **CV downloads** and **download rate** (CV downloads per visit)
- A **daily chart** of visits and CV downloads, with a hover readout and a table view
- **Where visitors come from**, **countries**, **browsers**, **operating systems**,
  and **pages and events**
- Date ranges of 7 days, 30 days, 90 days or 1 year, plus light and dark themes

## Local only

The dashboard runs on your own computer and is not part of the public website:

- GitHub Pages doesn't publish folders whose names start with `_`, so this folder
  never appears on the site.
- GitHub Pages only serves static files, so it can't run the server this dashboard needs.
- The server only listens on `127.0.0.1`, so other devices can't open it.

To check your stats from your phone, use GoatCounter's own dashboard at
https://aber.goatcounter.com.

## Run it

Requires Node.js 18 or newer. No packages to install.

```bash
node _analytics/server.mjs
```

Then open http://127.0.0.1:8787. Press **Ctrl+C** in the terminal to stop it.

- Without an API key it shows **sample data**, clearly labelled, so you can preview the layout.
- `node _analytics/server.mjs --demo` forces sample data even when a key is set.
- If port 8787 is busy, the dashboard is probably already running in another
  terminal. Open it there, or use another port: `PORT=8788 node _analytics/server.mjs`.
- Page changes (HTML, CSS, JS) show on refresh. Changes to `server.mjs` need a restart.

## Connect your real data (one time)

1. Log in at https://aber.goatcounter.com, click your email at the top, then **API**.
2. Create a key with only the **Read statistics** permission.
3. Copy `_analytics/.env.example` to `_analytics/.env` and paste the key after
   `GOATCOUNTER_TOKEN=`.
4. Restart the server. The terminal should say "live data from aber.goatcounter.com".

The key stays in `.env`, which Git ignores. Only the local server uses it, and it
is never sent to the browser or committed. If the key is wrong, the dashboard says
so instead of showing numbers.

## Reading "Where visitors come from"

- **A website**, such as `linkedin.com`, `lnkd.in`, `google.com` or `github.com/...`:
  the page the visitor clicked your link on.
- **(unknown)**: no referrer was sent. Typed or pasted links, bookmarks, WhatsApp,
  email, PDFs (like the link in your CV) and the LinkedIn mobile app usually land here.

To label links you share yourself, add a `ref` tag. GoatCounter uses it as the source:

| Where you share it | Link |
|---|---|
| LinkedIn post | `https://themohamedaber.github.io/?ref=linkedin` |
| CV | `https://themohamedaber.github.io/?ref=cv` |
| GitHub profile | `https://themohamedaber.github.io/?ref=github` |

## How CV downloads are counted

Both Resume buttons on the site have `data-goatcounter-click="cv-download"`.
Each click is counted as a `cv-download` event. Opening the PDF from a direct link
isn't counted, and visitors with ad blockers aren't counted at all, so treat every
number as a minimum.

## Files

| File | What it does |
|---|---|
| `server.mjs` | Tiny Node server with no packages. Calls the GoatCounter API with your key, paced under its limit of 4 requests a second, caches results for 60 seconds, and serves the page. |
| `index.html`, `dashboard.css`, `dashboard.js` | The dashboard: plain HTML, CSS and JavaScript with hand-drawn SVG charts. |
| `.env.example` | Template for your `.env` file. |
| `.env` | Your API key. Git-ignored, never committed. |
