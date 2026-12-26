# Brief for Antigravity: step 1, the play screen

**DRAFT, 26 December 2026. Not started: it waits for Shantanu's word.**

Antigravity writes the code. Claude reviews and approves each pull request, merges it and deploys.
Read `CLAUDE.md` first: its hard rules bind this work.

## How to work

- Work in a clone of your own, never in Claude's folder. One branch and one pull request for each
  piece below, in this order. Start a piece when the one before it is merged.
- **Never merge, deploy, push to `main`, or touch the server, Play Console or any key.** Never
  weaken, skip or re-baseline a test to make it pass: say in the pull request that it fails, and why.
- No rule of the game changes. If a piece seems to need one, stop and say so.
- Every new check comes with a change that makes it fail (`tools/ci/selftest.ts`).
- Words go through the catalogue in all 20 languages, with no dashes in player text.
- Controls are 44 px or more; contrast is held by the kit's test; colours come from the kit only.
- The pull request says what changed, shows before and after pictures at 360 by 641 and 360 by 697,
  gives the output of `pnpm verify`, `pnpm guide:walk --build`, `pnpm sr:walk --build` and the
  Gate 1 audit, and names what was not checked. The commit says which tool wrote the code.

## The pieces

1. **The public build keeps today's library, and small faults.** The 261 diseases outside today's
   deck (`DECK_MORE`) show in the library on UAT only, behind one named switch, and the public build
   does not download their text. Measured: a production build of `a83aed5` lists 368 diseases where
   the live app lists 107, and stores 15.7 MB on a phone where the live app stores 9.7. Also: a
   derived toxin's picture is a "?" (`LibraryScreen.tsx`, `buildIndex` hands it its parent's kind);
   How to play and Learn to play share an icon; Settings' gear reads as a sun.
   *Done when:* a test builds the public app and finds 107 library entries and no
   full-body picture or text in what a phone stores, and UAT still lists 368.
2. **The report tool, on test builds only.** In the menu: *Report a problem*. It takes a typed note
   and saves, as one file, the note, the last 20 actions with whether each was accepted, the whole
   game state now, the state at the turn's start, the screen open, the build, the language and the
   screen's size. The original is `captureSolo` in `tools/legacy/ImmunityWars-SinglePlayer.html`.
   *Done when:* a saved report can be opened again as a playable game on a developer's page, and a
   test shows the public and Android builds contain none of it.
3. **The cell row.** The seven cells always in reach above the bottom buttons, 44 px or more, with a
   spent cell's return and the one in hand marked. It replaces the Cells tile. Residents stay
   reachable. *Done when:* any cell is taken in hand in one tap from the board at rest, and the page
   is still one screen tall at 360 by 641.
4. **Undo, for moves only.** `UNDO_SHOWN` in `Frame.tsx`. The rule under it does not change. When it
   is not available the button says why. *Done when:* tests cover a move, several moves, a hop, a
   recall, a resident's move, a move after each kind of action that ends undoing, a game resumed
   in the middle of a turn, and a game together where someone else has acted; and Claude has played it.
5. **Tap the germ first.** Tapping a pathogen lists what can be done to it now, and what would take
   more than one action, with the whole cost: "Make antibody and coat, 2 AP". Only actions the
   engine already accepts, sent one after another; if one is refused, it stops and says so. A die is
   never hidden: the list says when an action rolls one. *Done when:* a new game's first bacterium is
   coated in 2 taps, and each offered sequence is held to the engine by a test.
6. **The forecast.** During the player's turn, show what the spread will do: certain steps as
   arrows, rolled ones as a chance. It is one read-only question on the engine's `./internal` entry
   point; the engine's behaviour and its 67 public names do not change. *Done when:* a test plays
   many seeded spreads and finds every certain step came true and each chance is within its expected
   range.

## How Claude reviews each piece

Reads the whole change; runs the checks again; breaks it on purpose to see the new tests fail;
plays it as a player would, by touch on the real screens. Findings go on the pull request, and
nothing merges until each is answered. Then it is deployed to UAT, and Shantanu plays it there.
