# Pokémon · Tampermonkey Edition

Version **8.1.2**

Gen 1–9 + Allova; Food, staged status effects, Unbound forms, Mega/Z/Max/Tera, NPC battles and room-code multiplayer.

## Installation

Already playing? Export your save and update the existing entry as described under [Updating and saves](#updating-and-saves).

For a new installation, open [Pokemon-Tampermonkey-Edition.user.js](Pokemon-Tampermonkey-Edition.user.js), select Raw in GitHub, and confirm installation in Tampermonkey. Alternatively paste the full file into a new userscript and save. Disable older duplicate installations.

## Sprite recovery

The game tries animated [PokéAPI sprites](https://pokeapi.github.io/sprites/) first when the matching form and viewing angle are available. [Pokémon Database](https://pokemondb.net/sprites) supplies backup animations and stills. The loader also checks Showdown for matching forms and back views. [Trainer portraits](https://play.pokemonshowdown.com/sprites/trainers/) come from Showdown. [Allova](https://armageddonallova.win/database/pokemon) keeps its own artwork and animation player.

If a page blocks an image, the script can retry through Tampermonkey. Approve image access to `raw.githubusercontent.com`, `img.pokemondb.net`, `play.pokemonshowdown.com` and `armageddonallova.win` when prompted. These retries use anonymous requests and a temporary in-memory cache. The multiplayer setting stays separate.

Pages that reject both data and blob images can show a still frame on a canvas. Battle effects use their own layer and respect reduced motion. If all sources fail, select **Retry art** after connectivity returns. The game needs network access to fetch uncached art.

## Interface tutorial

Version 8.1.1 adds a first-use spotlight walkthrough of the launcher, navigation, settings, online connection controls, save backup/import, Rules tab, and minimize control. Replay from the Tutorial button in the header or Tampermonkey menu. The guide does not change gameplay or saved progress.

## Scope and permissions

Runs on ordinary HTTP and HTTPS pages where your browser permits userscripts. Browser settings pages and some restricted pages are not supported.

Requested userscript grants: `GM_getValue`, `GM_setValue`, `GM_xmlhttpRequest`, `GM_listValues`, `GM_deleteValue`, `GM_registerMenuCommand`.

## Credits

Original author metadata, namespaces, credits and bundled license notices are retained. Inclusion does not grant additional rights to third-party characters or artwork. The form identifiers and animation coverage use the [PokéAPI Sprite Finder index](https://pokeapi.github.io/sprites/data/sprite_index.json) from December 4, 2026.

## Updating and saves

Export a save and, if applicable, your private online recovery key before updating. Replace the code inside your existing Tampermonkey entry to retain its storage. The migration copies earlier storage to the new universal prefix and keeps the original keys intact; it does not transfer active rooms. If you install a separate entry or use another device, import your exported save. The script cannot access another userscript entry's private storage.

## Online service

Online connections start off. The Online tab explains the destination and allows opt-in. Settings can turn connections off again outside active battles. No old endpoint fallback remains. The universal service must support the `universal-8-allova-v3` ruleset and universal simulator identifiers. The endpoint returned HTTP 503 during verification; server-backed features require server deployment/configuration before use. Existing recovery keys are preserved locally but their acceptance at the new service is not verified.

## Verification

Version 8.1.2 passed the JavaScript syntax check and [Chromium sprite tests](tests/sprites.cjs). The tests run the userscript with simulated Tampermonkey APIs, disposable storage and local image fixtures. They cover normal image loading, restricted pages, shiny and back variants, trainer portraits, form changes, stale requests, cache reuse, manual retry and move effects. They check candidate URLs for the bundled species and trainer lists without downloading every image.

For a separate browser check, a test adapter fetched live images for Eevee, shiny Baxcalibur, Brock, Verdirun and Mega Charizard X. The actual extension on individual websites and the multiplayer service were not tested.

Run the regression suite with Node.js, Playwright and its Chromium browser installed. From this directory run `node tests/sprites.cjs`. Set `CHROMIUM_PATH` to use a specific Chromium executable.

## Browse the collection

[Category index](../README.md) · [All userscripts](../../README.md)
