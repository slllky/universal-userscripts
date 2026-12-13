# Rengoku — Bottom Patrol

**Version 2.1.0** adds a 12-step spotlight tutorial and five original flame animations. Each of the eight opponents now has a different sequence of effects across its four hits.

[Watch the nine-second flame showcase](docs/flame-showcase.mp4)

[Install or update in Tampermonkey](https://raw.githubusercontent.com/slllky/universal-userscripts/main/companions/rengoku/Rengoku-Bottom-Patrol.user.js) · [Download the offline preview](Patrol-Preview.html) · [View the sprite sheets](https://github.com/slllky/tampermonkey-art/tree/main/review/rengoku)

![Rengoku in motion](docs/patrol-motion.gif)

Open the install link, choose **Update** if you have Bottom Patrol already, and reload a regular HTTP or HTTPS page. An existing hidden patrol stays hidden until you turn **Show patrol** back on. The flame crest remains available.

## Spotlight tutorial

The guide opens once after installing or updating, on a focused page with the patrol enabled. It avoids open page dialogs, focused controls and fullscreen. Use **Continue** and **Back** or the right and left arrow keys. Choose **Skip tutorial** or press **Esc** to leave. Your patrol pauses in this tab while the guide is open. It restores the manual’s previous chapter and scroll position on exit.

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

Version 2.1.0 passed syntax validation and 20 automated tests, including all eight encounters, flame rendering, motion preferences, legacy settings and tab handoffs. Playwright checks in Chromium and Firefox exercised the packaged script with simulated Tampermonkey commands and storage, and the standalone preview. They covered desktop and small screens, replay, focus, pause and resume, and both new Dojo buttons. A live Tampermonkey extension was not tested.

With Playwright and its browsers available, run `node tests/tutorial.cjs` and `node tests/tutorial.cjs --firefox`. You can set `CHROMIUM_PATH` for a local Chromium installation.

[Browser companions](../README.md) · [Userscript collection](../../README.md)
