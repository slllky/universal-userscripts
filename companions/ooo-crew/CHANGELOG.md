# Changes

## 1.3.1

- Run Ooo Crew only on the focused webpage across tabs and windows. Hide the other launchers, release inactive drawing buffers and stop sound immediately.
- Resume the current tutorial step on return. Preserve manual pause, party preferences, postcards and site snoozes.
- Wait for focus before decoding sprites or starting automatic update checks.

## 1.3.0

- Add a ten-step spotlight tutorial for the launcher and all four field guide chapters. It runs once, with replay available from the guide footer and the Tampermonkey menu.
- Pause the crew during the walkthrough and restore the previous chapter, scroll position and focus on exit. Keep preferences, pause state and postcards intact.
- Start a newly selected chapter at the top so its controls stay visible.
- Fix the offline preview build so it preserves both selector helpers and includes the same walkthrough.

## 1.2.0

- Invite the Earl of Lemongrab, inspect the snack with Banana Guard, and earn the Inspection day postcard.
- Play two additional animated actions for each of the 17 returning companions from their crew cards.
- Check for updates in Your world or receive a daily version notice. Native Tampermonkey updates use the same release metadata.

## 1.1.0

- Remove the neighboring floor-shadow fragment from LSP’s walking cycle.
- Replace Finn, LSP, and Candy Kingdom JPEG derivatives with the original lossless PNGs; preserve Finn’s white hat and lime backpack.
- Fit actual sprite/rotation/stretch bounds to the viewport and align canvas dimensions with scrollbar-adjusted page dimensions.
- Add Fionna, Cake, Bat Bug, Wildberry Princess, Slime Princess, Hot Dog Princess, Muscle Princess, and Turtle Princess.
- Add Cake’s shortcut and After-dark rehearsal, new party presets, Turtle Princess’s book prop, and rotating group-scene guests.
- Preserve the existing script identity, settings, and postcards.
- 56 automated test/subtest entries pass; live Tampermonkey checks remain unverified.
