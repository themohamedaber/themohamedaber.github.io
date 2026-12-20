// Local analytics dashboard for the portfolio.
//
// Serves the dashboard page and a single JSON endpoint (/api/data) that it
// builds from the GoatCounter API. The API key stays on this machine: it is
// read from _analytics/.env (git-ignored) and never sent to the browser.
//
// Run:   node _analytics/server.mjs          (real data, needs .env)
//        node _analytics/server.mjs --demo   (sample data, no key needed)
//
// No dependencies: uses Node's built-in http, fs and fetch (Node 18+).

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8787;
const HOST = '127.0.0.1'; // local only, never exposed to the network

/* ---------- config ---------- */
function loadEnv() {
    const file = path.join(DIR, '.env');
    if (!existsSync(file)) return {};
    const env = {};
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
        if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
    return env;
}

const env = { ...loadEnv(), ...process.env };
const SITE = env.GOATCOUNTER_SITE || 'aber';
const TOKEN = env.GOATCOUNTER_TOKEN || '';
const DEMO = process.argv.includes('--demo') || !TOKEN;
const API = `https://${SITE}.goatcounter.com/api/v0`;
const CV_PATH = 'cv-download';

/* ---------- GoatCounter API (rate limit: 4 requests/second) ---------- */
let queue = Promise.resolve();
const GAP_MS = 300;

function apiGet(endpoint, params) {
    const url = `${API}${endpoint}?${new URLSearchParams(params)}`;
    const run = async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
            const res = await fetch(url, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` }
            });
            if (res.status === 429) { await sleep(1000 * (attempt + 1)); continue; }
            if (!res.ok) {
                const err = new Error(`GoatCounter ${endpoint} returned ${res.status}`);
                err.status = res.status;
                throw err;
            }
            return res.json();
        }
        throw new Error('GoatCounter rate limit: try again in a few seconds');
    };
    // Serialise calls with a small gap so a dashboard refresh stays under the limit.
    const next = queue.then(run, run);
    queue = next.catch(() => {}).then(() => sleep(GAP_MS));
    return next;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- date range ---------- */
function rangeFor(days) {
    const end = new Date();
    end.setUTCMinutes(0, 0, 0);
    end.setUTCHours(end.getUTCHours() + 1); // round up to the next full hour
    const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - days + 1));
    const iso = d => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const dayList = [];
    for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
        dayList.push(d.toISOString().slice(0, 10));
    }
    return { start: iso(start), end: iso(end), dayList };
}

/* ---------- real data ---------- */
async function fetchData(days) {
    const { start, end, dayList } = rangeFor(days);
    const span = { start, end };
    const list = { ...span, limit: 8 };

    const total = await apiGet('/stats/total', span);
    const hits = await apiGet('/stats/hits', { ...span, group: 'day', limit: 100 });
    const refs = await apiGet('/stats/toprefs', list);
    const locations = await apiGet('/stats/locations', list);
    const browsers = await apiGet('/stats/browsers', list);
    const systems = await apiGet('/stats/systems', list);

    const visitsByDay = Object.fromEntries(dayList.map(d => [d, 0]));
    const cvByDay = Object.fromEntries(dayList.map(d => [d, 0]));
    let cvTotal = 0;

    for (const h of hits.hits || []) {
        const isCv = h.event && h.path === CV_PATH;
        if (isCv) cvTotal += h.count;
        for (const s of h.stats || []) {
            if (!(s.day in visitsByDay)) continue;
            if (isCv) cvByDay[s.day] += s.daily;
            else if (!h.event) visitsByDay[s.day] += s.daily;
        }
    }

    const pick = r => {
        const merged = new Map();
        for (const s of r.stats || []) {
            const name = s.name || s.id || '(unknown)';
            merged.set(name, (merged.get(name) || 0) + s.count);
        }
        return [...merged].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    };

    return {
        demo: false,
        site: SITE,
        range: { days, start, end },
        totals: {
            visits: Math.max(0, (total.total || 0) - (total.total_events || 0)),
            cvDownloads: cvTotal
        },
        daily: dayList.map(day => ({ day, visits: visitsByDay[day], cv: cvByDay[day] })),
        pages: (hits.hits || []).map(h => ({ path: h.path, title: h.title || '', count: h.count, event: !!h.event })),
        referrers: pick(refs),
        locations: pick(locations),
        browsers: pick(browsers),
        systems: pick(systems)
    };
}

/* ---------- sample data (clearly flagged as demo) ---------- */
function demoData(days) {
    const { start, end, dayList } = rangeFor(days);
    let seed = 7 + days;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const daily = dayList.map((day, i) => {
        const launch = i >= dayList.length - 10 ? 2.6 : 1; // a LinkedIn-post bump near the end
        const visits = Math.round((3 + rand() * 6) * launch);
        const cv = Math.round(visits * (0.08 + rand() * 0.14));
        return { day, visits, cv };
    });
    const visits = daily.reduce((a, d) => a + d.visits, 0);
    const cv = daily.reduce((a, d) => a + d.cv, 0);
    const split = (parts) => parts.map(([name, share]) => ({ name, count: Math.max(1, Math.round(visits * share)) }));
    return {
        demo: true,
        site: SITE,
        range: { days, start, end },
        totals: { visits, cvDownloads: cv },
        daily,
        pages: [
            { path: '/', title: 'Mohamed Aber Hassan | QA Engineer', count: visits, event: false },
            { path: CV_PATH, title: 'CV download (nav)', count: cv, event: true }
        ],
        referrers: split([['linkedin.com', 0.46], ['(unknown)', 0.27], ['github.com', 0.14], ['google.com', 0.08], ['codeforces.com', 0.05]]),
        locations: split([['Egypt', 0.58], ['Germany', 0.12], ['United States', 0.1], ['Saudi Arabia', 0.08], ['United Arab Emirates', 0.07], ['Netherlands', 0.05]]),
        browsers: split([['Chrome', 0.55], ['Safari', 0.28], ['Edge', 0.1], ['Firefox', 0.07]]),
        systems: split([['macOS', 0.34], ['iOS', 0.27], ['Windows', 0.24], ['Android', 0.15]])
    };
}

/* ---------- cache ---------- */
const cache = new Map();
const CACHE_MS = 60_000;

async function getData(days, fresh) {
    const hit = cache.get(days);
    if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.data;
    const data = DEMO ? demoData(days) : await fetchData(days);
    data.fetchedAt = new Date().toISOString();
    cache.set(days, { at: Date.now(), data });
    return data;
}

/* ---------- http ---------- */
const STATIC = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/dashboard.css': ['dashboard.css', 'text/css; charset=utf-8'],
    '/dashboard.js': ['dashboard.js', 'text/javascript; charset=utf-8']
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
    res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });
    res.end(body);
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${HOST}`);
    try {
        if (url.pathname === '/api/data') {
            const days = [7, 30, 90, 365].includes(Number(url.searchParams.get('days')))
                ? Number(url.searchParams.get('days')) : 30;
            const data = await getData(days, url.searchParams.has('fresh'));
            return send(res, 200, JSON.stringify(data));
        }
        const file = STATIC[url.pathname];
        if (file) return send(res, 200, await readFile(path.join(DIR, file[0])), file[1]);
        send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    } catch (err) {
        const hint = err.status === 401 ? 'The API key in _analytics/.env is missing or wrong.'
            : err.status === 403 ? 'The API key needs the "Read statistics" permission.'
            : err.message;
        send(res, 502, JSON.stringify({ error: hint }));
    }
});

server.on('error', err => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use: the dashboard is probably already running.`);
        console.error(`Open http://${HOST}:${PORT}, or stop the other copy, or start on another port: PORT=${PORT + 1} node _analytics/server.mjs`);
        process.exit(1);
    }
    throw err;
});

server.listen(PORT, HOST, () => {
    console.log(`Analytics dashboard: http://${HOST}:${PORT}  (${DEMO ? 'SAMPLE DATA' : `live data from ${SITE}.goatcounter.com`})`);
    if (DEMO && !process.argv.includes('--demo')) {
        console.log('No GOATCOUNTER_TOKEN found in _analytics/.env, so sample data is shown. See _analytics/README.md.');
    }
});
