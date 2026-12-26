# The new bots: where they stand, 27 December 2026

Research code, handed to its own thread unfinished: it does not pass `pnpm lint` (83 errors, mostly
`any`), has no tests, and is **not to be merged as it is**. Nothing in `packages/` was changed for it.

## What was asked (Shantanu, 26 December 2026)

- Bots made on **the game as it stands today**, their results kept as the baseline that every later
  change to the game is played against ([`docs/LOOK_PLAN.md`](../../docs/LOOK_PLAN.md) §89, §90).
- **Four levels:** 1 for a beginner, 2 for a fair player, 3 to win about 70% on Hard, 4 the strongest.
- *"If always winning on hard looks unlikely we still need a reason for it. In some cases it may be
  unavoidable but winning or losing should not really depend on chance. If you play perfectly you
  should ideally be able to win every time (ideally)."*
- So: a reason for every Hard loss (a mistake, bad luck, or a deal nobody could win), then options with
  what each does to the difficulty. **No rule changes until he decides.** Never put a question to him
  without a recommendation.

## The files

| File | What it does |
|---|---|
| `bot.ts` | The player. It finds legal actions only by asking the engine, tries plans on copies, scores them |
| `play.ts`, `run.ts` | Plays fixed deals: one deal number gives every bot the same deck and arrivals |
| `eval.sh` | Plays a level on a range of deals, four processes, and prints the count |
| `tune.mjs` | Practice: varies the weights, keeps what wins more |
| `solve.ts`, `seer.ts` | Plays a deal knowing every card and roll: can this deal be won at all? |
| `why.ts` | Goes back through a lost game to the last turn it could still be won |
| `blame.ts`, `odds.ts` | How often a game would still be won, turn by turn: what choosing cost, what luck cost |
| `build.mjs`, `build-try.mjs` | Bundles a script; the second changes one rule in memory for a trial |
| `one.ts`, `trace.ts` | Prints one game; counts what hurts which organ |
| `results/` | Weights, the levels as run, and the raw results, one game a line |

```
node tools/bots/build.mjs <outdir> run.ts seer.ts why.ts blame.ts
bash tools/bots/eval.sh <outdir> <level.json> hard 9000 100 <results.txt>
node <outdir>/seer.mjs hard 9112,9141 <width> <per> <seconds> "$(cat <level.json>)"
node <outdir>/why.mjs hard <deals> "$(cat <level.json>)" "$(cat <judge.json>)" <width> <per> <seconds> <games>
node tools/bots/tune.mjs <outdir> hard <rounds> <games> '<level json with w>' <weights.json>
```

A level is `samples` (futures imagined), `beam` and `keep` (how widely it searches), `deep` and `look`
(plans studied further, and turns ahead), `slip` (looseness of choice), `idle` (chance of wasting a
turn) and `w`, the weights.

## The four levels, not yet frozen

Deals 7000 to 7199, the same for each; `results/ev_B*.txt`, their levels beside them.

| | Easy | Normal | Hard | s a game on Hard |
|---|---|---|---|---|
| Level 1 | 137 of 200 | 14 | 0 | 0.3 |
| Level 2 | 200 | 142 | 29 | 1.5 |
| Level 3 | 200 | 200 | 103: **short of the 70% asked** | 8 |
| Level 4 | 48 of 48 | 48 of 48 | 30 of 48 (deals 9100 to 9147) | 87 |

A rate from 48 games is good to about 14 points either way; from 200, about 7.

**Practice.** `results/w4.json` and `w5.json` are earlier weights; `tune4.json` is after the whole of the
40-round practice on Hard. Its own scores swing from 33% to 58% by round and show no clear rise at the
end, so whether it helped is not known. **A test is running:** 100 new Hard deals (9000 to 9099) with
`tune4.json` and with `w5.json`, Level 4 settings.

## Why Hard is lost, so far

**Early, and from few games.** None of it is a finding to act on yet.

- **46 of 48 Hard deals (9101 to 9148) could be won** by a player that knows every card and roll
  (`seer.ts`). The other two were not found winnable, which is not proof. Knowing the cards is much more
  than perfect play, so this does not show that a perfect player would win 46.
- **12 lost games gone back through** (`why.ts`): 5 were nearly lost by the last turn they could be won,
  and only knowing the cards would have saved them; 3 were still open and the winning move looked no
  better at the time; 2 had a better move to be seen; 2 were not resolved. The first five may hold
  earlier mistakes. The table for this was not kept as a file: run it again.
- **Losses gather round turns that bring three infections early.**
- `blame.ts` has been run on one game only (`results/blame1.txt`).

**Rule trials,** 96 Hard deals (9201 to 9296), a middling bot. The differences are within what chance
gives (about 10 games):

| Trial | Won |
|---|---|
| Today's rules | 48 |
| Never three infections on turns 1 to 5 | 52 |
| A worm starts one step out, as on Normal | 52 |
| The die's six faces dealt evenly over every six turns | 53 |
| That, and the worm | 55 |
| *About 20% more infections (a trial that went wrong: files `tbag`, `tbag+worm`)* | 16, 18 |

The last row is the clearest thing here: how many infections come matters far more than when.

## Next

1. Read the running test; choose the Level 4 weights.
2. Bring Level 3 to about 70% on Hard, or say why it cannot be.
3. Freeze the four levels and the baseline with the engine they were played on, with a test that the same
   deal gives the same game and a control that fires. The rules are 4.3.0; the engine at `b4dc726` plays
   the standard game as it did at `a83aed5`, where these were run (its one change is hidden germs, which
   the standard game does not have).
4. A reason for every Hard loss, on enough games, then the options.

A win rate is always *"under bot level N, at N games"*: never "the win rate".
