# Kept for later

Two lists, so that nothing is lost: ideas put off, and ideas turned down with the reason. From the
review of 26 December 2026 of Antigravity's overhaul plan ([`LOOK_PLAN.md`](LOOK_PLAN.md) §89).
Coming back to one is Shantanu's word.

## Put off

| Idea | Why not now | What is ready for it |
|---|---|---|
| **Paid packs:** the core game free, outbreak campaigns and the full body paid for once; no ads, energy timers, loot boxes or children's accounts | Few players yet: getting people to stay comes first. What is paid and how is not ruled | Packs marked free or locked, and the unlock layer (§52). On UAT: the full body, the newborn and the weakened body (§83), Nipah (§86 to §88) |
| Board looks (themes) sold as an extra | The one look comes first | Nothing |
| A classroom edition | Its own piece of work | The school class on the test builds (§50) |
| More outbreaks: cholera 1854, polio, smallpox | They wait for his check of Nipah | The scenario machinery (§86) |
| A daily game, the same for everyone that day | Step 6 of the order; a mode of its own | Games on fixed dice (`startScenario`) |
| A short game of about five turns | Step 6; a new mode, so its rules need a ruling | Scenarios may set a last turn |
| A collection of diseases beaten, kept on the device | Step 6 | `packages/app/src/badges.ts` keeps badges the same way |
| A picture of a win to share | After the win screen is redrawn | Nothing |
| A QR code in the lobby, and a "help here" mark on the board | After the play screen's own changes | Nothing |
| A body figure made in Blender, in place of the drawn outline | After the cells | The Clay pipeline |
| A new app icon in the game's own clay | After the cells, with new store pictures | `pnpm art:icon` |
| Bots filling empty seats in a room | After the bots exist | The room gives unheld seats to the captain (§85) |

## Turned down, and what would change that

| Idea | Why | Look again if |
|---|---|---|
| Leave the largest board picture (`board@5x.webp`) out of what a phone stores | A phone of the S25's density draws exactly that picture, so with no network the board would be missing | The board is drawn from another picture |
| Rewrite how the lesson's highlight follows the screen | No slowdown was measured, and what it would be replaced with does not see a moving piece | The lesson is measured dropping frames |
| A deep cobalt NK Cell | 1.5 to 2.5 against the base's dark well, where the gate asks 3 | The well's colour changes |
| A first battle where the Monocyte swallows an uncoated bacterium | The rules, and the biology they teach, coat it first. A free virus works as the rules stand | Never as drawn |
| A graphics library (PixiJS) over the board | The board was ruled to be pictures on the page (§12) | A wanted effect cannot hold 60 frames a second without it, measured on the S25 |
| Recorded sound files | Sounds are made in code, by ruling, at no cost | The improved sounds still fall short by ear; then with a licence recorded in [`ASSETS.md`](ASSETS.md) |
| Unity, Godot or React Native | The gap is art, motion and clarity, not technology | The S25 measurement inside the app fails |
| Making the round board bigger as it is | It already fills the phone's width | It is redrawn in another shape (step 5) |
