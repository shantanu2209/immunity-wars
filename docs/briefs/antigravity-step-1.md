# Brief for Antigravity: the overhaul, and step 1

**DRAFT, ON HOLD, 26 December 2026.** Shantanu ruled that nothing is built until Codex has made its
own independent review of the game; the plan and this brief are then adjusted. Not to be handed over
before he says so.

**The goal:** a game that stands beside the best strategy games on phones. You reviewed it and
planned the overhaul; that plan is the background to this work, and this brief says which part is
being built now. **You choose how each thing looks and works.** What is written below is the problem
to solve and how we will know it is solved. Where it suggests a way, a better one is welcome.

## The whole overhaul

| Step | What | |
|---|---|---|
| **1** | **The play screen: easier to read, fewer taps, and showing what comes next** | **This brief** |
| 2 | A first minute that is played, not read. The seven chapters stay under Learn | Next brief |
| 3 | The seven cells redrawn so that each looks like what it does | Outlines first, for Shantanu to pick |
| 4 | Movement, effects, sound, touch, and a win worth seeing | |
| 5 | A portrait board, tried beside the round one | |
| 6 | A daily game, a collection of diseases beaten, real outbreaks | |

Build only step 1 now, and build it knowing the rest is coming. If you see a better order, say so.
Ideas put off or turned down are in [`LATER.md`](../LATER.md), with why. Any of them can be reopened
with a good reason.

## Rules, and how to question them

The project's rules are in [`CLAUDE.md`](../../CLAUDE.md) and in the checks. **Do not break one. But
do question one that stands in the way of a better game.** That covers all of them: the kit's
colours, the 44 px control, one screen tall, pictures and not a canvas, sounds made in code, even a
rule of the game. When you meet one:

1. Stop on that point, and go on with the rest of the piece if you can.
2. Report it on the pull request: the rule, what it prevents, what you would do instead, what
   players gain, and what it costs.
3. If showing is clearer than telling, build it on a separate branch marked as a trial, with
   pictures of both. A trial is never merged as it is.

Shantanu decides, with Claude's view beside yours. If he agrees, the rule and its check are changed
first, and then the work goes in.

The rules that matter most, so that you need not hunt for them:

- **The biology is right.** A scientist could defend everything the game shows.
- **Nothing about a player is collected.** Players are children. No accounts, trackers or ids.
- **Rules of the game live in `packages/engine` only,** and today's game plays as it does now.
- **Paid content never reaches the public build,** and neither does the report tool.
- **Words go through the catalogue in all 20 languages,** with no dashes in player text.
- **Nothing is bought,** and anything not made here has its licence recorded.
- **Everyone can use it:** controls of 44 px or more, readable contrast, text to 200%, less motion
  when the phone asks, a screen reader's names kept.

## How we work

- Work in your own clone, not in the folder Claude works in.
- One branch and one pull request for each piece. The order below is a suggestion; two pieces may
  go in one pull request if they belong together.
- **You write; Claude reviews, merges and deploys.** Do not merge, deploy, or touch the server, Play
  Console or keys.
- A test that fails is a finding. Fix the cause or report it; do not loosen the test to pass.
- A new check comes with a change that makes it fail, so that it is known to work.
- Each pull request says what changed and why, shows before and after pictures at phone size, gives
  the result of `pnpm verify` and `pnpm guide:walk --build`, says what was not checked, and names
  the tool that wrote the code. Claude runs the longer checks.

## Step 1: the problems to solve

**A. Your cells are too small, and too far away.** In the bloodstream they are about 10 px across,
and picking one can take a trip through the Cells view, while about a quarter of the screen under
the board is empty.
*Solved when* any of the seven can be picked in one tap from the board at rest, and told apart at a
glance. *A suggestion:* a row of the seven, large, above the bottom buttons.

**B. Simple things take too many taps.** Making an antibody and coating a bacterium takes 6.
*Solved when* it takes 2 or 3, and a player can start from the germ as easily as from the cell. The
cost and any die roll are shown before the player commits. *A suggestion:* tap a germ to see what
beats it now, with the whole cost, "Make antibody and coat, 2 AP". The engine still judges every
action, one after another; if one is refused, it stops and says so.

**C. The player cannot see what is coming.** The spread is a surprise, though much of it is certain.
*Solved when* a player can tell, before ending the turn, what will move where, what might happen
and how likely it is, and which organ is in danger. What the engine will do must come from the
engine: a new read-only question on its `./internal` entry point is allowed, with a test that plays
many spreads and finds every certainty true and every chance about right.

**D. A mistaken move cannot be taken back.** Undo exists and is hidden (`UNDO_SHOWN` in `Frame.tsx`)
because it felt erratic: it stops being available after some actions without saying so.
*Solved when* a player always knows whether a move can be taken back, and why not. It covers moves
only. Tests cover several moves, a hop, a recall, a resident's move, a move after each action that
ends undoing, a game resumed in mid-turn, and a game together after someone else has acted.

**E. We cannot send each other a problem.** On test builds only, never in the public or Android
build. *Solved when* a tester can type what went wrong and save one file with the note, the last 20
actions, the state now and at the turn's start, the open screen, the build, the language and the
screen's size; and a developer can open that file and stand in the same game. The first version was
`captureSolo` in `tools/legacy/ImmunityWars-SinglePlayer.html`. A test holds it out of the public
builds.

**F. Small faults.** A toxin released by a bacterium shows a "?" in the library (`LibraryScreen.tsx`,
`buildIndex` gives it its parent's kind). Learn to play and How to play share an icon. Settings' gear
looks like a sun. Anything else of this size that you find is yours to fix: list it.

**G. The larger library, made ready for everyone.** The library's 261 new diseases are free to read
and will go public. Today their cards read as if they could be met in the standard game, and some
name organs it does not have.
*Solved when* a reader can tell which diseases today's game deals and which are for reading, without
being put off either, and finding one among 368 is easy.

## What Claude does with each pull request

Reads all of it; runs every check; breaks the new code on purpose to see its tests fail; and plays
it by touch, as a player would. Taste is not a reason to refuse a change: a fault, a broken rule or
something players would trip over is. Then it goes to UAT, where Shantanu plays it and decides.
