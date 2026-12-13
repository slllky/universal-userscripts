# Pokémon · Tampermonkey Edition

Version **8.1.4**

Gen 1–9 + Allova; Food, staged status effects, Unbound forms, Mega/Z/Max/Tera, NPC battles and room-code multiplayer.

## Installation

Already playing? Export your save and update the existing entry as described under [Updating and saves](#updating-and-saves).

For a new installation, open [Pokemon-Tampermonkey-Edition.user.js](Pokemon-Tampermonkey-Edition.user.js), select Raw in GitHub, and confirm installation in Tampermonkey. Alternatively paste the full file into a new userscript and save. Disable older duplicate installations.

## Allova Dex

Open **Allova Dex** to browse all 173 species and 79 Unbound forms. Search by Dex number, name, type, ability or move. Expand a card for base stats, ability descriptions, moves and Unbound details. The script includes the catalog and 758 regular front poses from the [Allova database](https://armageddonallova.win/database/pokemon). Browsing, searching and animations work without a network connection, a player key or multiplayer access. **Full entry online** opens the external database if you choose to visit it.

## Allova animations

The battle, collection and Dex use the Allova database’s [entrance engine](https://armageddonallova.win/database/visuals/entrance-engine.js), [pose catalog](https://armageddonallova.win/database/visuals/catalog.js), [shiny reveal](https://armageddonallova.win/database/visuals/shiny-reveal.js) and [Prism renderer](https://armageddonallova.win/database/visuals/prism-renderer.js). The script bundles these modules. It uses the [database clock](https://armageddonallova.win/database/visuals/pokemon-visual.js) to repeat each entrance after a two-second pause. Prism reflections continue between entrances. Reduced motion shows a resting pose. Offscreen cards stop playing.

Regular front poses are bundled as compact WebP images up to 128 pixels per side. Back views, shiny art and Prism poses need an internet connection on first use in a page session. Allow Tampermonkey image access to `armageddonallova.win` if prompted. Multiplayer can stay off. A missing pose falls back to an available drawing. If an entire set fails, the game tries the original still artwork.

## Sprite recovery

The game tries animated [PokéAPI sprites](https://pokeapi.github.io/sprites/) first when the matching form and viewing angle are available. [Pokémon Database](https://pokemondb.net/sprites) supplies backup animations and stills. The loader also checks Showdown for matching forms and back views. [Trainer portraits](https://play.pokemonshowdown.com/sprites/trainers/) come from Showdown. [Allova](https://armageddonallova.win/database/pokemon) keeps its own artwork and animation player.

If a page blocks an image, the script can retry through Tampermonkey. Approve image access to `raw.githubusercontent.com`, `img.pokemondb.net`, `play.pokemonshowdown.com` and `armageddonallova.win` when prompted. These retries use anonymous requests and a temporary in-memory cache. The multiplayer setting stays separate.

Pages that reject both data and blob images can show a still frame on a canvas. Battle effects use their own layer and respect reduced motion. If all sources fail, select **Retry art** after connectivity returns. The game needs network access for uncached external artwork.

## Interface tutorial

Version 8.1.1 adds a first-use spotlight walkthrough of the launcher, navigation, settings, online connection controls, save backup/import, Rules tab, and minimize control. Replay from the Tutorial button in the header or Tampermonkey menu. The guide does not change gameplay or saved progress.

## Scope and permissions

Runs on ordinary HTTP and HTTPS pages where your browser permits userscripts. Browser settings pages and some restricted pages are not supported.

Requested userscript grants: `GM_getValue`, `GM_setValue`, `GM_xmlhttpRequest`, `GM_listValues`, `GM_deleteValue`, `GM_registerMenuCommand`.

## Credits

Original author metadata, namespaces, credits and bundled license notices are retained. Inclusion does not grant additional rights to third-party characters or artwork. The form identifiers and animation coverage use the [PokéAPI Sprite Finder index](https://pokeapi.github.io/sprites/data/sprite_index.json) from December 4, 2026.

## Updating and saves

Export a save and, if applicable, your private online recovery key before updating. Replace the code inside your existing Tampermonkey entry to retain its storage. The migration copies earlier storage to the new universal prefix and keeps the original keys intact; it does not transfer active rooms. If you install a separate entry or use another device, import your exported save. The script cannot access another userscript entry's private storage.

## Multiplayer

Open **Online** and select **Enable multiplayer** to opt in to the [published service](https://fclm-pokemon-multiplayer.slllky.chatgpt.site). Allow access to that host in Tampermonkey if prompted. The service address changed in 8.1.3 so players who had enabled the old address must opt in again. Existing saved keys are retained. Use **Connect player** to create a new identity, or **Restore an existing player** if you already have a recovery key.

The client uses the service's `fclm-8-allova-v3` room ruleset. In 8.1.2 the custom hostname was awaiting validation and the client requested a different ruleset. This version uses the published address directly. The script still works on ordinary HTTP and HTTPS pages.

## Verification

Version 8.1.4 passed JavaScript syntax checks and the [Dex](tests/dex.cjs) and [sprite](tests/sprites.cjs) Chromium suites. The offline test blocks network traffic and checks each of the 252 animations, all 758 bundled poses, search and connection controls. The sprite test checks pose references across 1,008 views, Prism playback and reduced motion. It also covers direct loading, restricted pages, animation fallbacks, trainer portraits, form changes, stale requests, cache reuse, manual retry and move effects.

In 8.1.3 the published service returned a successful health response with the matching room ruleset. A separate integration check used two Chromium clients, the service source and a temporary local database to register players, join a room, resolve a battle turn and complete a trade. The checks used simulated Tampermonkey APIs. They did not create live accounts or test a live match.

With Node.js, Playwright and its Chromium browser installed, run `node tests/dex.cjs` and `node tests/sprites.cjs` from this directory. Set `CHROMIUM_PATH` to use a specific Chromium executable.

## Browse the collection

[Category index](../README.md) · [All userscripts](../../README.md)
