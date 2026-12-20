/* Portfolio analytics dashboard: fetches /api/data from the local server and
   draws stat tiles, a daily trend chart (SVG) and ranked bar lists.
   All labels that come from the API are inserted with textContent. */

(() => {
    'use strict';

    const $ = id => document.getElementById(id);
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const fmt = new Intl.NumberFormat('en-US');
    const fmtDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const fmtDayLong = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const fmtTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

    const state = { days: 30, data: null, hover: null };
    const tooltip = $('tooltip');

    /* ---------- helpers ---------- */
    function el(tag, attrs = {}, text) {
        const node = tag.startsWith('svg:')
            ? document.createElementNS(SVG_NS, tag.slice(4))
            : document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
        if (text !== undefined) node.textContent = text;
        return node;
    }

    const dayLabel = iso => fmtDay.format(new Date(`${iso}T00:00:00Z`));
    const dayLong = iso => fmtDayLong.format(new Date(`${iso}T00:00:00Z`));
    const pct = (part, whole) => whole ? `${Math.round((part / whole) * 100)}%` : '0%';

    // A whole-number tick step (1, 2, 5, 10, 20, 50…) giving at most five steps.
    function niceStep(maxValue) {
        const raw = Math.max(1, maxValue / 5);
        const pow = 10 ** Math.floor(Math.log10(raw));
        for (const m of [1, 2, 5, 10]) {
            if (m * pow >= raw) return m * pow;
        }
        return 10 * pow;
    }

    /* ---------- tooltip ---------- */
    function showTooltip(head, rows, x, y) {
        tooltip.replaceChildren();
        tooltip.append(el('div', { class: 'tt-head' }, head));
        for (const r of rows) {
            const row = el('div', { class: 'tt-row' });
            const key = el('span', { class: 'tt-key', 'aria-hidden': 'true' });
            key.style.background = r.color || 'transparent';
            row.append(key, el('span', { class: 'tt-value' }, r.value), el('span', { class: 'tt-name' }, r.name));
            tooltip.append(row);
        }
        tooltip.hidden = false;
        const { width, height } = tooltip.getBoundingClientRect();
        const left = Math.min(Math.max(8, x + 14), window.innerWidth - width - 8);
        const top = y - height - 14 < 8 ? y + 18 : y - height - 14;
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    const hideTooltip = () => { tooltip.hidden = true; };
    const cssVar = name => getComputedStyle(document.querySelector('.viz-root')).getPropertyValue(name).trim();

    /* ---------- stat tiles ---------- */
    function renderTiles(d) {
        const { visits, cvDownloads } = d.totals;
        $('kpi-visits').textContent = fmt.format(visits);
        const avg = visits / d.range.days;
        $('kpi-visits-note').textContent = `Last ${d.range.days} days · ${avg < 10 ? avg.toFixed(1) : Math.round(avg)} a day on average`;
        $('kpi-cv').textContent = fmt.format(cvDownloads);
        $('kpi-rate').textContent = visits ? `${((cvDownloads / visits) * 100).toFixed(1)}%` : '–';

    }

    /* ---------- trend chart ---------- */
    function renderTrend(d) {
        const box = $('trend');
        const W = box.clientWidth;
        const H = box.clientHeight;
        if (!W || !H) return;

        const m = { top: 14, right: 44, bottom: 26, left: 34 };
        const iw = W - m.left - m.right;
        const ih = H - m.top - m.bottom;
        const pts = d.daily;
        const n = pts.length;
        const peak = Math.max(...pts.map(p => Math.max(p.visits, p.cv)));
        const step = niceStep(peak);
        const steps = Math.max(2, Math.ceil(peak / step));
        const yMax = step * steps;
        const x = i => m.left + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
        const y = v => m.top + ih - (v / yMax) * ih;

        const svg = el('svg:svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });

        // Gridlines and y ticks (recessive, solid hairlines)
        for (let i = 0; i <= steps; i++) {
            const v = step * i;
            const yy = Math.round(y(v)) + 0.5;
            svg.append(el('svg:line', { class: i === 0 ? 'baseline' : 'gridline', x1: m.left, x2: m.left + iw, y1: yy, y2: yy }));
            svg.append(el('svg:text', { class: 'tick', x: m.left - 8, y: yy + 4, 'text-anchor': 'end' }, fmt.format(v)));
        }

        // X ticks: about one per 90px
        const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 90))));
        for (let i = 0; i < n; i += every) {
            svg.append(el('svg:text', { class: 'tick', x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : 'middle' }, dayLabel(pts[i].day)));
        }

        if (!pts.some(p => p.visits || p.cv)) {
            svg.append(el('svg:text', { class: 'empty', x: m.left + iw / 2, y: m.top + ih / 2, 'text-anchor': 'middle' }, 'No visits in this period yet'));
        }

        const linePath = key => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('');
        const visitsLine = linePath('visits');
        svg.append(el('svg:path', { class: 'area-1', d: `${visitsLine}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` }));
        svg.append(el('svg:path', { class: 'line line-2', d: linePath('cv') }));
        svg.append(el('svg:path', { class: 'line line-1', d: visitsLine }));

        // End dots + end labels (skip the second label if they would collide)
        const last = pts[n - 1];
        const yv = y(last.visits);
        const yc = y(last.cv);
        svg.append(el('svg:circle', { class: 'dot dot-2', cx: x(n - 1), cy: yc, r: 4 }));
        svg.append(el('svg:circle', { class: 'dot dot-1', cx: x(n - 1), cy: yv, r: 4 }));
        svg.append(el('svg:text', { class: 'end-label', x: x(n - 1) + 9, y: yv + 4 }, fmt.format(last.visits)));
        if (Math.abs(yv - yc) >= 16) {
            svg.append(el('svg:text', { class: 'end-label', x: x(n - 1) + 9, y: yc + 4 }, fmt.format(last.cv)));
        }

        // Hover layer: crosshair snaps to the nearest day
        const hover = el('svg:g', { visibility: 'hidden' });
        const cross = el('svg:line', { class: 'crosshair', y1: m.top, y2: m.top + ih });
        const hv = el('svg:circle', { class: 'dot dot-1', r: 4.5 });
        const hc = el('svg:circle', { class: 'dot dot-2', r: 4.5 });
        hover.append(cross, hc, hv);
        svg.append(hover);

        const hit = el('svg:rect', { x: m.left - 10, y: 0, width: iw + 20, height: H, fill: 'transparent' });
        svg.append(hit);

        function focusIndex(i, clientX, clientY) {
            state.hover = i;
            const p = pts[i];
            const cx = x(i);
            cross.setAttribute('x1', cx); cross.setAttribute('x2', cx);
            hv.setAttribute('cx', cx); hv.setAttribute('cy', y(p.visits));
            hc.setAttribute('cx', cx); hc.setAttribute('cy', y(p.cv));
            hover.setAttribute('visibility', 'visible');
            const r = box.getBoundingClientRect();
            showTooltip(dayLong(p.day), [
                { value: fmt.format(p.visits), name: 'Visits', color: cssVar('--series-1') },
                { value: fmt.format(p.cv), name: 'CV downloads', color: cssVar('--series-2') }
            ], clientX ?? r.left + cx, clientY ?? r.top + y(Math.max(p.visits, p.cv)));
        }

        function clear() {
            hover.setAttribute('visibility', 'hidden');
            hideTooltip();
        }

        hit.addEventListener('pointermove', e => {
            const r = box.getBoundingClientRect();
            const px = (e.clientX - r.left) * (W / r.width);
            const i = Math.round(((px - m.left) / iw) * (n - 1));
            focusIndex(Math.min(n - 1, Math.max(0, i)), e.clientX, e.clientY);
        });
        hit.addEventListener('pointerleave', clear);

        box.onkeydown = e => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const cur = state.hover ?? n - 1;
            const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1
                : Math.min(n - 1, Math.max(0, cur + (e.key === 'ArrowRight' ? 1 : -1)));
            focusIndex(i);
        };
        box.onfocus = () => focusIndex(state.hover ?? n - 1);
        box.onblur = () => { state.hover = null; clear(); };

        box.replaceChildren(svg);

        const sum = k => pts.reduce((a, p) => a + p[k], 0);
        const span = d.range.days > 31 ? dayLong : dayLabel;
        $('trend-sub').textContent = `${span(pts[0].day)} – ${span(last.day)} · ${fmt.format(sum('visits'))} visits, ${fmt.format(sum('cv'))} CV downloads`;
    }

    function renderTable(d) {
        const rows = [...d.daily].reverse().map(p => {
            const tr = el('tr');
            tr.append(el('td', {}, dayLong(p.day)), el('td', {}, fmt.format(p.visits)), el('td', {}, fmt.format(p.cv)));
            return tr;
        });
        $('trend-table').replaceChildren(...rows);
    }

    /* ---------- ranked bar lists ---------- */
    function renderBars(id, items, { eventKey } = {}) {
        const list = $(id);
        const total = items.reduce((a, i) => a + i.count, 0);
        if (!items.length || !total) {
            list.replaceChildren(el('li', { class: 'bar-empty' }, 'Nothing yet'));
            return;
        }
        const max = Math.max(...items.map(i => i.count));
        list.replaceChildren(...items.map(item => {
            const li = el('li', { class: `bar-row${eventKey && item.event ? ' is-event' : ''}`, tabindex: '0' });
            const name = el('span', { class: 'bar-name', title: item.name }, item.name);
            const value = el('span', { class: 'bar-value' }, fmt.format(item.count));
            const track = el('div', { class: 'bar-track', 'aria-hidden': 'true' });
            const fill = el('div', { class: 'bar-fill' });
            fill.style.width = `${(item.count / max) * 100}%`;
            track.append(fill);
            li.append(name, value, track);
            li.setAttribute('aria-label', `${item.name}: ${fmt.format(item.count)} (${pct(item.count, total)})`);

            const tip = (cx, cy) => showTooltip(item.name, [
                { value: fmt.format(item.count), name: `${pct(item.count, total)} of total`, color: getComputedStyle(fill).backgroundColor }
            ], cx, cy);
            li.addEventListener('pointermove', e => tip(e.clientX, e.clientY));
            li.addEventListener('pointerleave', hideTooltip);
            li.addEventListener('focus', () => { const r = li.getBoundingClientRect(); tip(r.left + r.width / 2, r.top); });
            li.addEventListener('blur', hideTooltip);
            return li;
        }));
    }

    /* ---------- render everything ---------- */
    function render() {
        const d = state.data;
        if (!d) return;
        hideTooltip();
        $('demo-banner').hidden = !d.demo;
        $('source').textContent = d.demo ? 'sample data' : `${d.site}.goatcounter.com`;
        $('updated').textContent = `Updated ${fmtTime.format(new Date(d.fetchedAt))}`;
        renderTiles(d);
        renderTrend(d);
        renderTable(d);
        renderBars('referrers', d.referrers);
        renderBars('locations', d.locations);
        renderBars('browsers', d.browsers);
        renderBars('systems', d.systems);
        renderBars('pages', d.pages.map(p => ({
            name: p.path === 'cv-download' ? 'CV downloads'
                : p.event ? `${p.title || p.path} (event)`
                : p.path === '/' ? 'Home page' : p.path,
            count: p.count,
            event: p.event
        })), { eventKey: true });
    }

    async function load(fresh = false) {
        const content = $('content');
        content.classList.add('loading');
        $('error').hidden = true;
        try {
            const res = await fetch(`/api/data?days=${state.days}${fresh ? '&fresh' : ''}`);
            const body = await res.json();
            if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
            state.data = body;
            render();
        } catch (err) {
            $('error').textContent = `Couldn't load analytics: ${err.message}`;
            $('error').hidden = false;
        } finally {
            content.classList.remove('loading');
        }
    }

    /* ---------- controls ---------- */
    $('range').addEventListener('click', e => {
        const btn = e.target.closest('button[data-days]');
        if (!btn) return;
        state.days = Number(btn.dataset.days);
        state.hover = null;
        for (const b of $('range').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
        load();
    });

    $('refresh').addEventListener('click', () => load(true));

    $('theme').addEventListener('click', () => {
        const root = document.documentElement;
        const dark = root.dataset.theme
            ? root.dataset.theme === 'dark'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.dataset.theme = dark ? 'light' : 'dark';
        try { localStorage.setItem('dash-theme', root.dataset.theme); } catch (e) { /* ignore */ }
    });

    let resizeTimer;
    new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => state.data && renderTrend(state.data), 80);
    }).observe($('trend'));

    load();
})();
