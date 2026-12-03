# Universal Dark Mode & Custom Background

[← All userscripts](../../README.md) · [Visual Effects](../README.md)

**Version:** 1.1.0 · **Author:** slllky

[Install the userscript](https://raw.githubusercontent.com/slllky/universal-userscripts/main/effects/universal-dark-mode-background/Universal-Dark-Mode-and-Custom-Background.user.js) · [Download the ZIP](https://github.com/slllky/universal-userscripts/raw/refs/heads/main/effects/universal-dark-mode-background/Universal-Dark-Mode-and-Custom-Background.zip)

A customizable dark palette and image/GIF background in one movable menu. Choose one background or build a looping slideshow from links and uploaded files. Settings are shared between websites, with a separate pause switch for each hostname.

## Features

- Five built-in dark themes, custom saved themes, eleven color controls, and a page color picker.
- Dark palette, tint existing site colors, or original site colors.
- Custom fonts, base font size, and optional smooth theme transitions.
- PNG, JPG, animated GIF, WebP, and AVIF uploads up to 10 MB, or a direct HTTPS image URL.
- **Background → Slideshow** with multiple uploads, multiple HTTPS links, or a mixture of both. There is no fixed limit on the number of slides; available browser storage and memory still apply.
- A **1–120 second** default display duration and an optional duration for each slide. GIFs keep animating while displayed, and the playlist loops after the last slide.
- Play/pause, previous/next, shuffle, and controls to reorder or remove individual slides.
- Fill, fit, or tile layout; adjustable dark overlay and content-panel opacity.
- A draggable moon button, Tampermonkey menu commands, and **Alt + Shift + U** to open settings.
- Universal HTTP and HTTPS matching, dynamic-page updates, and print restoration.

## Installation

1. Open the install link above and accept Tampermonkey’s installation dialog.
2. If the dialog does not appear, download the source or ZIP, extract the userscript if needed, and paste its complete contents into a new Tampermonkey script.
3. Disable previous separate dark-mode/background scripts before enabling this combined version, then reload your pages.
4. Click the moon button near the lower-left corner and open **Background**. Choose **Single image** or **Slideshow**.

The defaults are **Dark palette**, **25% dark overlay**, and **85% content-panel opacity**. Lower opacity reveals more of the image. Updating the existing Tampermonkey entry from 1.0.0 preserves its single background, theme, and saved settings. The script name, namespace, and existing storage keys are unchanged.

## Set up a GIF slideshow

1. Open the moon menu, then **Background → Slideshow**.
2. Select multiple GIFs with the file chooser, or paste direct HTTPS image links, one per line, and add them. You can add more later and mix links with uploads in the same playlist.
3. Set the default time to any whole number from **1 to 120 seconds**. The initial default is **15 seconds**.
4. To give a particular GIF a different duration, enter its seconds in that slide's row. Leave the override empty to use the default.
5. Move slides up or down, remove unwanted entries, or turn on shuffle. Use the playback buttons to pause the slideshow or move to the previous/next slide.

For example, set the default to **20 seconds**, then give one GIF a **60 second** override. That GIF animates for 60 seconds; slides without an override use 20 seconds. This changes how long each GIF stays on screen, not its animation speed. The GIF's own encoding controls whether its animation loops.

Single-image and slideshow selections are saved separately, so switching back to **Single image** restores your previous background. Layout, dark overlay, and content-panel opacity apply to both modes. Pausing the slideshow holds the current background while its GIF animation continues.

Uploaded files are limited to **10 MB each**. A direct link must point to a loadable image, not the GIF site's sharing page. If a host blocks embedding or a website blocks remote images, download the GIF and use the upload chooser. Import errors are reported in the menu.

The playlist and uploaded files persist in Tampermonkey storage. Other tabs receive settings and playlist changes; each tab runs its own playback position. Slideshow scheduling stops while the page is hidden, printing, or appearance/background is disabled or paused for the website.

## Permissions and data

Uses `GM_getValue`, `GM_setValue`, `GM_addValueChangeListener`, and `GM_registerMenuCommand`. Settings and uploaded images remain in the userscript’s browser storage. Direct image URLs load from the address you provide. There are no external code dependencies or network-request grants.

The source and existing ZIP download are updated together. The source has a stable, unversioned installation filename; the ZIP contains the current versioned userscript. Use Git history for earlier versions.

## Compatibility

Runs on standard HTTP/HTTPS pages where the userscript manager permits execution. Browser-protected pages, iframe contents, closed components, and canvas-rendered interfaces can retain their original appearance. Website-specific styles or content security policies can also limit a background or theme.

Use **Pause on this website** to restore that site’s original appearance, or **Options → Refresh page styling** after a major page-layout change.

## Verification

See [TESTING.md](TESTING.md) for the checks performed for this release and how to rerun the browser regression tests. Browser checks use real Chromium rendering with simulated Tampermonkey storage APIs. Actual userscript-manager installation, cross-browser behavior, and compatibility with every website require testing in those environments.

The exact source SHA-256 is recorded in the repository [manifest](../../manifest.json).
