# Slideshow verification

Release: **1.1.0**

Verified on **2026-12-03**: all **8 browser scenarios passed** in headless Chromium **158.0.8127.0**, with no uncaught browser errors. JavaScript syntax and whitespace checks also passed. Desktop (1280 × 900) and narrow (390 × 844) screenshots were visually inspected; the menu and its scrolling controls remained readable without horizontal clipping.

The browser suite executes the complete userscript in Chromium against ordinary HTML with real GIF decoding. HTTPS image requests use deterministic animated GIF fixtures. Tampermonkey's storage and change-listener APIs are simulated; the test harness exposes the otherwise closed settings shadow root only within its test page.

## Run the checks

JavaScript syntax:

```sh
node --check effects/universal-dark-mode-background/Universal-Dark-Mode-and-Custom-Background.user.js
```

With Node.js, Playwright, and a Playwright-installed Chromium available:

```sh
node effects/universal-dark-mode-background/tests/slideshow.browser.cjs
```

Optional environment variables:

- `CHROMIUM_PATH`: path to an existing Chromium executable.
- `CODEX_PRIMARY_RUNTIME_NODE_MODULES`: an alternate location containing Playwright; ordinary local dependency resolution is also supported.
- `SLIDESHOW_TEST_ARTIFACTS`: output directory for `results.json` and desktop/narrow-viewport screenshots. Defaults to `slideshow-test-artifacts` in the working directory.
- `SLIDESHOW_TEST_FILTER`: run only scenarios whose names contain this string, useful when investigating a particular failure.

## Behavior covered

- Upgrading 1.0.0 settings without changing the saved single background, color mode, opacity, or image layout.
- Adding several HTTPS links and several uploaded GIFs to the same playlist, reordering entries, saving timing, and reloading the page.
- Default and per-slide timing from 1 to 120 seconds, plus invalid input handling.
- Automatic advance and loop, pause/play, manual navigation, shuffle, and deletion.
- No storage writes from timer ticks and no full page styling pass during ordinary image transitions.
- Website pause, appearance/background switches, hidden pages, printing, and page lifecycle cleanup.
- Simulated remote settings/playlist changes, invalid image links, and storage failures.
- An existing 125-item playlist with no count truncation, one current preview, and stable single-item playback.
- Menu rendering on desktop and a narrow viewport.

## Limits of this verification

These checks do not install the Tampermonkey extension or verify real cross-tab extension event delivery. They also do not establish compatibility with every website, browser engine, content security policy, or unusually large GIF collection. Uploaded GIFs remain subject to the existing 10 MB per-file limit and available browser storage. Native GIF playback follows the file's encoded animation and loop settings.

The production userscript retains its original name, namespace, HTTP/HTTPS page scope, and storage permissions. Slideshow image bytes are stored separately from the playlist metadata. The source checksum is in [manifest.json](../../manifest.json).
