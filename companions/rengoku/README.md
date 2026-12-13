# Rengoku — Bottom Patrol

**Version 2.2.0** adds a built-in update checker to the patrol manual. The flame crest shows an arrow when a newer release is available.

[Watch the nine-second flame showcase](docs/flame-showcase.mp4)

[Install or update in Tampermonkey](https://raw.githubusercontent.com/slllky/universal-userscripts/main/companions/rengoku/Rengoku-Bottom-Patrol.user.js) · [Download the offline preview](Patrol-Preview.html) · [View the sprite sheets](https://github.com/slllky/tampermonkey-art/tree/main/review/rengoku)

![Rengoku in motion](docs/patrol-motion.gif)

Open the install link, choose **Update** if you have Bottom Patrol already, and reload a regular HTTP or HTTPS page. An existing hidden patrol stays hidden until you turn **Show patrol** back on. The flame crest remains available.

## Updates

Open the **flame crest → Updates** to compare your installed version with the one on GitHub. Select **Check for updates** to check immediately. Tampermonkey’s **Rengoku: check for updates** menu command opens the same chapter and starts a check.

- **Daily update checks** are on by default. The focused tab checks once every 24 hours under normal use and shares its result with your other tabs. Turn the switch off to use manual checks only. Tampermonkey’s own update settings remain independent.
- An arrow on the crest and a dot on **Updates** signal a newer version. Choose **Review and install** and confirm the update in Tampermonkey. Reload the page afterward.
- The checker requests the small [version file](Rengoku-Bottom-Patrol.meta.js) from `raw.githubusercontent.com` using an anonymous request. This is why the script now requests `GM_xmlhttpRequest` and access to that host. It sends no page content or patrol settings and never runs code from the response.
- If the request fails, the last known version stays visible. You can retry manually or open the published script. The offline preview skips update requests.

## Spotlight tutorial

The 13-step guide opens once on a focused page with the patrol enabled. If you saw the guide in 2.1.0, replay it to see the new Updates step. It avoids open page dialogs, focused controls and fullscreen. Use **Continue** and **Back** or the right and left arrow keys. Choose **Skip tutorial** or press **Esc** to leave. Your patrol pauses in this tab while the guide is open. It restores the manual’s previous chapter and scroll position on exit.

Replay from the flame crest → **Tutorial** or Tampermonkey’s **Rengoku: guided tutorial** command. The offline preview remembers first use separately.

## Flame attacks

Choose **Dojo → Flame attacks**, select an attack and press **Perform**. **Watch all five** plays the entire set in nine seconds at normal pace. The manual closes to give you a clear view.

| Attack | What to look for |
|---|---|
| Sunwheel | A circle of fire sweeps around the sprite. |
| Blazing Comet | A bright point leads a long, streaming wake. |
| Phoenix Rise | Two fans of flame open like wings. |
| Wildfire Cascade | Five plumes erupt in sequence along the ground. |
| Ember Wolf | A wolf-shaped crest lunges forward and sheds sparks. |

These effects use local Canvas drawing over the original sprite sheets. For the full display, choose **Patrol → Flame effects → Full**. **Subtle** simplifies the fire. **Off** or **Gentle** motion disables the flame showcase. If your device requests reduced motion, **Follow device** honors that setting.

## Controls

| Where | What you can do |
|---|---|
| Lower-left flame crest → **Patrol** | Set size, pace, height above the bottom, encounter frequency, flame effects, motion, and cursor interactions. The crest sits above the Ooo Crew launcher. |
| **Dojo → Encounter** | Pick a demon or let the patrol surprise you. Choose **Manual only** under Patrol to summon all encounters yourself. |
| **Dojo → Practice** | Try nine individual movements and three chained drills including Crescent vault, Cinder reversal and Blazing relay. |
| On the page | Move your cursor near Rengoku to draw a swipe, click him for an action, or right-click him to summon a demon. Turn off interactions for click-through browsing. |

The cast includes Pink Demon, Lantern Eye, Furnace Brute, Dusk Stalker, Silk Moth, Temple Bell, Foxfire, and Basalt Oni. Watch the moth rise before a dive, the fox retreat before its double feint, and the bell rock back before its pulse.

The focused tab runs the patrol. It saves your settings across websites and passes its current encounter to the next focused tab. Gentle motion follows your device preference by default. It keeps encounters manual and uses held poses. All sprites ship inside the userscript. Tampermonkey can check the repository for later releases through its normal update controls.

## Build and verification

From this folder, run `node build.cjs` to rebuild the userscript and offline preview from the bundled art and source. Run `npm ci` and `npm test` for the development checks. See [asset credits](assets/README.md).

Version 2.2.0 passed syntax validation and 26 automated tests covering the checker, all eight encounters, flame rendering, motion preferences, legacy settings and tab handoffs. Playwright checks in Chromium and Firefox exercised the packaged script with simulated Tampermonkey commands, storage and update responses, and the standalone preview. They covered the 13 tutorial steps, both Dojo buttons, a simulated new release, the badge and install link, daily opt-out, manual checks and recovery after an outage. A live Tampermonkey extension was not tested.

With Playwright and its browsers available, run `node tests/tutorial.cjs` and `node tests/tutorial.cjs --firefox`. You can set `CHROMIUM_PATH` for a local Chromium installation.

[Browser companions](../README.md) · [Userscript collection](../../README.md)
