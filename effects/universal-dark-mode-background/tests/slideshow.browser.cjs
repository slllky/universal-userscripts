'use strict';

// Run: node effects/universal-dark-mode-background/tests/slideshow.browser.cjs
// Needs Playwright and Chromium. Tests use real DOM/image decoding with a small
// synchronous Tampermonkey storage mock, intercepted HTTPS images, and fake time.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright', {
    paths: [process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES || process.cwd(), process.cwd()]
}));

const SOURCE = path.resolve(__dirname, '../Universal-Dark-Mode-and-Custom-Background.user.js');
const ARTIFACTS = process.env.SLIDESHOW_TEST_ARTIFACTS || path.resolve(process.cwd(), 'slideshow-test-artifacts');
const PREFIX = 'slllky-appearance:v1:';
const K = { settings: PREFIX + 'settings', slides: PREFIX + 'slides', image: PREFIX + 'image', site: PREFIX + 'site:test.example' };
const GIFS = [
    'R0lGODlhIAAgAIEAAB0lTQAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQADwAAACwAAAAAIAAgAAAINQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkyhTqlzJUmRAACH5BAEPAAEALAAAAAAgACAAgVZEkwAAAAAAAAAAAAg1AAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHEmypMmTKFOqXMlSZEAAOw==',
    'R0lGODlhIAAgAIEAABc8TwAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQADwAAACwAAAAAIAAgAAAINQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkyhTqlzJUmRAACH5BAEPAAEALAAAAAAgACAAgTuZfwAAAAAAAAAAAAg1AAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHEmypMmTKFOqXMlSZEAAOw==',
    'R0lGODlhIAAgAIEAAFMjMQAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQADwAAACwAAAAAIAAgAAAINQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkyhTqlzJUmRAACH5BAEPAAEALAAAAAAgACAAgaRPaQAAAAAAAAAAAAg1AAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHEmypMmTKFOqXMlSZEAAOw=='
];
const HTML = `<!doctype html><html><head><meta charset="utf-8"><title>Slideshow browser fixture</title><style>
body{margin:0;background:#f6f7fb;color:#202636;font:16px/1.6 system-ui}main{max-width:1040px;margin:65px auto;padding:32px}header h1{font-size:42px;line-height:1.2}header p{max-width:520px}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:40px}.card{background:white;border:1px solid #d9deeb;padding:24px;border-radius:16px}.card h2{margin-top:0;font-size:21px}a{color:#4568c9}button{padding:12px;border:1px solid #bbc4d8;border-radius:8px;background:#edf0fb}@media(max-width:600px){main{margin:12px auto;padding:22px}.cards{grid-template-columns:1fr}header h1{font-size:30px}}
</style></head><body><main><header><small>YOUR READING SPACE</small><h1>A background that moves with you.</h1><p>This ordinary webpage exercises the userscript’s background, translucent cards, controls, and saved appearance settings.</p></header><div class="cards"><section class="card"><h2>Read</h2><p>Cards remain readable while animated backgrounds rotate behind them.</p><a href="#details">Explore the details</a></section><section class="card"><h2>Create</h2><p>Links and uploaded GIFs can share the same slideshow.</p><button>Keep working</button></section><section class="card"><h2>Unwind</h2><p>Pause on a favorite frame’s GIF or choose a different display duration.</p></section></div></main></body></html>`;

function seedPlaylist({ count = 3, interval = 1, playing = true, seconds = [], overrides = {} } = {}) {
    const seed = {
        [K.image]: { source: 'https://assets.example/legacy.gif', name: 'My original background' },
        [K.settings]: { enabled: true, darkMode: true, background: { enabled: true, mode: 'slideshow', interval, playing, shuffle: false, fit: 'cover', opacity: 85, dim: 25 }, ...overrides },
        [K.slides]: []
    };
    for (let i = 0; i < count; i++) {
        const id = 'fixture-' + i;
        seed[K.slides].push({ id, name: ['Violet midnight', 'Forest reflections', 'Crimson dusk'][i % 3] + ' ' + (i + 1), seconds: seconds[i] ?? null });
        seed[PREFIX + 'slide:' + id] = `https://assets.example/slide-${i}.gif`;
    }
    return seed;
}

async function makePage(browser, seed = {}, viewport = { width: 1280, height: 900 }) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('https://test.example/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: HTML }));
    await page.route('https://assets.example/**', route => {
        const url = route.request().url();
        if (url.includes('missing')) return route.fulfill({ status: 404, body: 'missing' });
        if (url.includes('not-image')) return route.fulfill({ status: 200, contentType: 'text/plain', body: 'not an image' });
        const n = Number(/slide-(\d+)/.exec(url)?.[1] || 0) % GIFS.length;
        return route.fulfill({ status: 200, contentType: 'image/gif', body: Buffer.from(GIFS[n], 'base64') });
    });
    await page.addInitScript(({ seed }) => {
        const storageKey = 'udb-browser-test-store';
        const data = JSON.parse(localStorage.getItem(storageKey) || JSON.stringify(seed));
        const listeners = new Map();
        const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
        window.__gm = {
            data, writes: [], failures: new Set(),
            remote(key, value) {
                const old = clone(data[key]); data[key] = clone(value);
                localStorage.setItem(storageKey, JSON.stringify(data));
                for (const cb of listeners.get(key) || []) cb(key, old, clone(value), true);
            }
        };
        window.GM_getValue = (key, fallback) => key in data ? clone(data[key]) : clone(fallback);
        window.GM_setValue = (key, value) => {
            if (window.__gm.failures.has(key) || window.__gm.failures.has('*')) throw new Error('Quota exceeded');
            const old = clone(data[key]); data[key] = clone(value);
            window.__gm.writes.push({ key, value: clone(value) });
            localStorage.setItem(storageKey, JSON.stringify(data));
            for (const cb of listeners.get(key) || []) cb(key, old, clone(value), false);
        };
        window.GM_deleteValue = key => { delete data[key]; localStorage.setItem(storageKey, JSON.stringify(data)); };
        window.GM_addValueChangeListener = (key, cb) => { if (!listeners.has(key)) listeners.set(key, []); listeners.get(key).push(cb); return listeners.size; };
        window.GM_registerMenuCommand = () => {};
        window.__testHidden = false;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__testHidden });
        // Expose the otherwise closed settings root only within this test page.
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (options) { return attach.call(this, this.id === 'udb-tools' ? { ...options, mode: 'open' } : options); };
    }, { seed });
    await page.addInitScript({ content: fs.readFileSync(SOURCE, 'utf8') });
    await page.clock.install({ time: new Date('2026-12-03T12:00:00Z') });
    await page.clock.pauseAt(new Date('2026-12-03T12:00:00Z'));
    await page.goto('https://test.example/fixture');
    await settle(page, 180);
    assert.equal(await page.locator('#orb').count(), 1, 'settings control mounts exactly once');
    return { page, context, errors };
}

async function settle(page, milliseconds = 50) {
    await page.clock.runFor(milliseconds);
    await new Promise(resolve => setTimeout(resolve, 20));
    await page.clock.runFor(20);
}
async function eventually(page, predicate, message, iterations = 100) {
    for (let i = 0; i < iterations; i++) {
        if (await predicate()) return;
        await settle(page, 15);
    }
    throw new Error(message + ' (status: ' + await page.locator('#status').textContent() + ')');
}
async function data(page) { return page.evaluate(() => structuredClone(window.__gm.data)); }
async function source(page) { return page.evaluate(() => getComputedStyle(document.documentElement).backgroundImage); }
async function openBackground(page, slideshow = true) {
    if (!(await page.locator('#panel').isVisible())) await page.locator('#orb').click();
    await page.locator('#tab-background').click();
    if (slideshow) await page.locator('#background-tab-slideshow').click();
    await settle(page);
}
async function setNumber(page, selector, value) {
    await page.locator(selector).fill(String(value));
    await page.locator(selector).dispatchEvent('change');
    await settle(page);
}
async function setCheck(page, selector, value) {
    await page.locator(selector).setChecked(value);
    await settle(page);
}
async function noRuntimeErrors(errors) { assert.deepEqual(errors, [], 'no uncaught browser errors'); }

const checks = [];
function check(name, run) { checks.push({ name, run }); }

check('Upgrade retains the original background and appearance settings', async browser => {
    const legacy = {
        [K.image]: { source: 'https://assets.example/legacy.gif', name: 'Original saved GIF' },
        [K.settings]: { enabled: true, darkMode: false, background: { enabled: true, opacity: 72, dim: 35, fit: 'contain' }, fontFamily: 'Arial, sans-serif' }
    };
    const { page, context, errors } = await makePage(browser, legacy);
    try {
        assert.match(await source(page), /legacy\.gif/);
        await openBackground(page, false);
        assert.equal(await page.locator('#background-tab-single').getAttribute('aria-selected'), 'true');
        assert.equal(await page.locator('#fit').inputValue(), 'contain');
        assert.equal(await page.locator('#opacity').inputValue(), '72');
        await page.locator('#background-tab-slideshow').click();
        await settle(page);
        assert.equal(await page.locator('#slideshow-list [data-slide-id]').count(), 0);
        await page.locator('#background-tab-single').click();
        await settle(page);
        assert.match(await source(page), /legacy\.gif/);
        assert.deepEqual((await data(page))[K.image], legacy[K.image]);
        assert.equal((await data(page))[K.settings].darkMode, false);
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Multiple linked and uploaded GIFs persist together without losing single-image mode', async browser => {
    const { page, context, errors } = await makePage(browser);
    try {
        await openBackground(page);
        await page.locator('#slideshow-urls').fill('https://assets.example/slide-0.gif\nhttps://assets.example/slide-1.gif');
        await page.locator('#slideshow-add-urls').click();
        await eventually(page, async () => ((await data(page))[K.slides] || []).length === 2, 'both links should be saved');
        await page.locator('#slideshow-files').setInputFiles([
            { name: 'Violet night.gif', mimeType: 'image/gif', buffer: Buffer.from(GIFS[0], 'base64') },
            { name: 'Forest reflections.gif', mimeType: 'image/gif', buffer: Buffer.from(GIFS[1], 'base64') }
        ]);
        await eventually(page, async () => ((await data(page))[K.slides] || []).length === 4, 'both uploads should be saved');
        let saved = await data(page);
        assert.equal(saved[K.slides].filter(s => saved[PREFIX + 'slide:' + s.id]?.startsWith('data:image/gif')).length, 2);
        assert.equal(saved[K.slides].filter(s => saved[PREFIX + 'slide:' + s.id]?.startsWith('https:')).length, 2);
        assert.ok(saved[K.slides].every(s => !('source' in s)), 'metadata does not duplicate uploaded bytes');
        await setNumber(page, '#slideshow-interval', 18);
        await setNumber(page, '#slideshow-list [data-slide-id]:first-child [data-slide-duration]', 7);
        const first = saved[K.slides][0].id;
        await page.locator(`#slideshow-list [data-slide-id="${first}"] [data-slide-action="down"]`).click();
        await settle(page);
        assert.equal((await data(page))[K.slides][1].id, first);
        assert.equal((await data(page))[K.slides][1].seconds, 7);
        await page.reload();
        await settle(page, 150);
        await openBackground(page);
        assert.equal(await page.locator('#slideshow-list [data-slide-id]').count(), 4);
        assert.equal(await page.locator('#slideshow-interval').inputValue(), '18');
        assert.equal((await data(page))[K.slides][1].seconds, 7);
        await page.screenshot({ path: path.join(ARTIFACTS, 'slideshow-desktop.png'), fullPage: true });
        await page.locator('#slideshow-list').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(ARTIFACTS, 'slideshow-playlist-desktop.png'), fullPage: true });
        await page.locator('#body').evaluate(el => { el.scrollTop = 0; });
        await page.setViewportSize({ width: 390, height: 844 });
        await settle(page);
        const rect = await page.locator('#panel').boundingBox();
        assert.ok(rect.x >= 0 && rect.x + rect.width <= 391, 'panel fits a narrow viewport');
        assert.equal(await page.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
        await page.screenshot({ path: path.join(ARTIFACTS, 'slideshow-mobile.png'), fullPage: true });
        await page.locator('#slideshow-list').scrollIntoViewIfNeeded();
        assert.equal(await page.locator('#slideshow-list').evaluate(el => [...el.children].every(row => row.scrollWidth <= row.clientWidth + 1)), true, 'playlist controls fit a narrow viewport');
        await page.screenshot({ path: path.join(ARTIFACTS, 'slideshow-playlist-mobile.png'), fullPage: true });
        const remove = (await data(page))[K.slides][0].id;
        await page.locator(`[data-slide-id="${remove}"] [data-slide-action="remove"]`).click();
        await settle(page);
        saved = await data(page);
        assert.equal(saved[K.slides].length, 3);
        assert.ok(!saved[K.slides].some(s => s.id === remove));
        assert.ok(!saved[PREFIX + 'slide:' + remove], 'removed asset payload is released');
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Each GIF honors its duration, loops in order, and ticks without storage writes or subtree repaint', async browser => {
    const { page, context, errors } = await makePage(browser, seedPlaylist({ interval: 3, seconds: [1, 2, null] }));
    try {
        await eventually(page, async () => (await source(page)).includes('slide-0.gif'), 'first slide should display');
        await page.evaluate(() => {
            window.__descendantMutations = [];
            new MutationObserver(m => window.__descendantMutations.push(...m.map(r => [r.target.tagName, r.attributeName]))).observe(document.querySelector('main'), { attributes: true, subtree: true, attributeFilter: ['style', 'data-udb-paint'] });
        });
        const writes = await page.evaluate(() => window.__gm.writes.length);
        await settle(page, 850);
        await eventually(page, async () => (await source(page)).includes('slide-1.gif'), '1 second override should advance');
        await settle(page, 1200);
        assert.match(await source(page), /slide-1\.gif/, 'second override stays displayed for 2 seconds');
        await settle(page, 850);
        await eventually(page, async () => (await source(page)).includes('slide-2.gif'), 'second override should advance');
        await settle(page, 1800);
        assert.match(await source(page), /slide-2\.gif/, 'blank override uses default 3 seconds');
        await settle(page, 1300);
        await eventually(page, async () => (await source(page)).includes('slide-0.gif'), 'playlist should wrap to first slide');
        assert.equal(await page.evaluate(() => window.__gm.writes.length), writes, 'timer ticks do not write storage');
        assert.deepEqual(await page.evaluate(() => window.__descendantMutations), [], 'timer ticks do not repaint unrelated themed elements');
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Default and per-GIF seconds are constrained to 1–120, and pause/manual controls work', async browser => {
    const { page, context, errors } = await makePage(browser, seedPlaylist({ interval: 120 }));
    try {
        await openBackground(page);
        assert.equal(await page.locator('#slideshow-interval').getAttribute('min'), '1');
        assert.equal(await page.locator('#slideshow-interval').getAttribute('max'), '120');
        await setNumber(page, '#slideshow-interval', 999);
        let seconds = (await data(page))[K.settings].background.interval;
        assert.ok(seconds >= 1 && seconds <= 120);
        await setNumber(page, '#slideshow-interval', -4);
        seconds = (await data(page))[K.settings].background.interval;
        assert.ok(seconds >= 1 && seconds <= 120);
        await setNumber(page, '[data-slide-id="fixture-0"] [data-slide-duration]', 999);
        seconds = (await data(page))[K.slides][0].seconds;
        assert.ok(seconds === null || (seconds >= 1 && seconds <= 120));
        await setNumber(page, '[data-slide-id="fixture-0"] [data-slide-duration]', '');
        assert.equal((await data(page))[K.slides][0].seconds, null);
        await setNumber(page, '#slideshow-interval', 120);
        await page.locator('#slideshow-toggle').click();
        await settle(page);
        assert.equal((await data(page))[K.settings].background.playing, false);
        const paused = await source(page);
        await settle(page, 121000);
        assert.equal(await source(page), paused, 'pause retains the current GIF');
        await page.locator('#slideshow-next').click();
        await settle(page);
        assert.notEqual(await source(page), paused, 'next advances while paused');
        await page.locator('#slideshow-prev').click();
        await settle(page);
        assert.equal(await source(page), paused, 'previous returns while paused');
        await page.locator('#slideshow-toggle').click();
        await settle(page);
        assert.equal((await data(page))[K.settings].background.playing, true);
        const resumed = await source(page);
        await settle(page, 119000);
        assert.equal(await source(page), resumed, '120 second interval does not advance early');
        await settle(page, 1200);
        assert.notEqual(await source(page), resumed, '120 second interval advances');
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Hidden tabs, site pause, disabled backgrounds, print, and BFCache stop timers safely', async browser => {
    const { page, context, errors } = await makePage(browser, seedPlaylist());
    try {
        await openBackground(page);
        await page.evaluate(() => { window.__testHidden = true; document.dispatchEvent(new Event('visibilitychange')); });
        const hidden = await source(page);
        await settle(page, 4000);
        assert.equal(await source(page), hidden);
        await page.evaluate(() => { window.__testHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
        await settle(page, 1200);
        assert.notEqual(await source(page), hidden);
        await setCheck(page, '#site-pause', true);
        assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-udb-active')), false);
        const paused = await source(page);
        await settle(page, 3000);
        assert.equal(await source(page), paused);
        await setCheck(page, '#site-pause', false);
        await setCheck(page, '#background-enabled', false);
        await settle(page, 3000);
        assert.doesNotMatch(await source(page), /slide-/);
        await setCheck(page, '#background-enabled', true);
        await setCheck(page, '#enabled', false);
        await settle(page, 3000);
        assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-udb-active')), false);
        await setCheck(page, '#enabled', true);
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
        const printing = await source(page);
        await settle(page, 3000);
        assert.equal(await source(page), printing);
        await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
        await settle(page, 1200);
        assert.match(await source(page), /slide-/);
        await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
        const cached = await source(page);
        await settle(page, 3000);
        assert.equal(await source(page), cached);
        await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
        await settle(page, 1200);
        assert.notEqual(await source(page), cached);
        await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })));
        const destroyed = await source(page);
        await settle(page, 4000);
        assert.equal(await source(page), destroyed);
        assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-udb-active')), false);
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Remote settings and playlist changes synchronize without overwriting stored assets', async browser => {
    const { page, context, errors } = await makePage(browser, seedPlaylist({ playing: false }));
    try {
        await openBackground(page);
        const stored = await data(page);
        await page.evaluate(({ key, value }) => window.__gm.remote(key, value), { key: K.settings, value: { ...stored[K.settings], background: { ...stored[K.settings].background, interval: 77 } } });
        await settle(page);
        assert.equal(await page.locator('#slideshow-interval').inputValue(), '77');
        await page.evaluate(({ key, value }) => window.__gm.remote(key, value), { key: K.slides, value: [...stored[K.slides]].reverse() });
        await settle(page);
        assert.equal(await page.locator('#slideshow-list [data-slide-id]').first().getAttribute('data-slide-id'), 'fixture-2');
        assert.equal((await data(page))[PREFIX + 'slide:fixture-0'], stored[PREFIX + 'slide:fixture-0']);
        await page.evaluate(({ key }) => window.__gm.remote(key, []), { key: K.slides });
        await settle(page, 3000);
        assert.equal(await page.locator('#slideshow-list [data-slide-id]').count(), 0);
        assert.doesNotMatch(await source(page), /slide-/);
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Invalid media and storage failures are visible and preserve the existing playlist', async browser => {
    const { page, context, errors } = await makePage(browser, seedPlaylist({ playing: false }));
    try {
        await openBackground(page);
        await page.locator('#slideshow-urls').fill('javascript:alert(1)\nhttp://assets.example/slide-0.gif\nhttps://user:secret@assets.example/slide-0.gif');
        await page.locator('#slideshow-add-urls').click();
        await settle(page);
        assert.equal((await data(page))[K.slides].length, 3);
        assert.ok((await page.locator('#status').textContent()).length > 0);
        await page.locator('#slideshow-urls').fill('https://assets.example/not-image.gif');
        await page.locator('#slideshow-add-urls').click();
        await settle(page, 500);
        await eventually(page, async () => !(await page.locator('#slideshow-add-urls').isDisabled()), 'invalid media validation should finish');
        assert.equal((await data(page))[K.slides].length, 3);
        const before = (await data(page))[K.slides];
        await page.evaluate(({ key }) => window.__gm.failures.add(key), { key: K.slides });
        await page.locator('[data-slide-id="fixture-0"] [data-slide-action="remove"]').click();
        await settle(page);
        assert.deepEqual((await data(page))[K.slides], before);
        assert.ok((await data(page))[PREFIX + 'slide:fixture-0'], 'failed removal keeps asset');
        assert.match(await page.locator('#status').textContent(), /could not|storage|save|full/i);
        await page.evaluate(() => { window.__gm.failures.clear(); window.__gm.failures.add('*'); });
        await page.locator('#slideshow-files').setInputFiles({ name: 'Cannot save.gif', mimeType: 'image/gif', buffer: Buffer.from(GIFS[2], 'base64') });
        await settle(page, 300);
        await eventually(page, async () => !(await page.locator('#slideshow-add-urls').isDisabled()), 'failed import should finish');
        assert.deepEqual((await data(page))[K.slides], before);
        assert.match(await page.locator('#status').textContent(), /could not|storage|save|full|fail/i);
        await noRuntimeErrors(errors);
    } finally { await context.close(); }
});

check('Playlist has no arbitrary item cap and a single GIF remains stable', async browser => {
    const many = await makePage(browser, seedPlaylist({ count: 125, playing: false }));
    try {
        await openBackground(many.page);
        assert.equal((await data(many.page))[K.slides].length, 125);
        assert.equal(await many.page.locator('#slideshow-list [data-slide-id]').count(), 125);
        assert.ok(await many.page.locator('#slideshow-preview').count());
        const imageCount = await many.page.locator('#background-slideshow img[src]').count();
        assert.ok(imageCount <= 1, 'only the current preview decodes while the list is open');
        await noRuntimeErrors(many.errors);
    } finally { await many.context.close(); }
    const one = await makePage(browser, seedPlaylist({ count: 1 }));
    try {
        const first = await source(one.page);
        const writes = await one.page.evaluate(() => window.__gm.writes.length);
        await settle(one.page, 10000);
        assert.equal(await source(one.page), first);
        assert.equal(await one.page.evaluate(() => window.__gm.writes.length), writes);
        await noRuntimeErrors(one.errors);
    } finally { await one.context.close(); }
});

(async () => {
    fs.mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), headless: true, args: ['--no-sandbox'] });
    const results = [];
    try {
        for (const { name, run } of checks.filter(c => !process.env.SLIDESHOW_TEST_FILTER || c.name.includes(process.env.SLIDESHOW_TEST_FILTER))) {
            const started = Date.now();
            try {
                await run(browser);
                results.push({ name, status: 'passed', milliseconds: Date.now() - started });
                console.log('PASS ' + name);
            } catch (error) {
                results.push({ name, status: 'failed', error: error.stack || String(error), milliseconds: Date.now() - started });
                console.error('FAIL ' + name + '\n' + (error.stack || error));
            }
        }
    } finally { await browser.close(); }
    fs.writeFileSync(path.join(ARTIFACTS, 'results.json'), JSON.stringify({ results, limitations: 'Actual Chromium with synchronous mocked Tampermonkey storage and simulated cross-tab/lifecycle events; not an installed extension or every website.' }, null, 2) + '\n');
    const passed = results.filter(r => r.status === 'passed').length;
    console.log(`${passed}/${results.length} browser scenarios passed. Artifacts: ${ARTIFACTS}`);
    if (passed !== results.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
