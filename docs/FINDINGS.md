# Engine findings — `tools/legacy/v2_engine.js`

Behaviours found in the original engine while planning the Task B port.

**Nothing here is fixed by the port.** A bug-for-bug port is what makes the equivalence
proof meaningful: if the port "improves" something, a state diff against the legacy engine
stops being evidence and becomes noise. Each finding records what was verified, how, and
what happens to it.

Deliberate departures from legacy behaviour live in [`DEVIATIONS.md`](DEVIATIONS.md), not here.

| # | Finding | Severity | Disposition |
|---|---|---|---|
| 1 | The reference bot has fallen far behind the game | **Phase 3 decision input** | Capability audit below; build a competent bot in Phase 3 — see §1.4 |
| 2 | Training 79 / Normal 51 / Hard 19 are obsolete | **Reporting** | Marked obsolete here and in `CLAUDE.md` |
| 3 | `stats.arrivals` / `stats.gotThrough` go `NaN` | Medium | **FIXED** after equivalence — [`DEVIATIONS.md`](DEVIATIONS.md) #3 |
| 4 | Antigenic variation is unreachable | **Design** | Port dead; conversation with Kartik |
| 5 | Resident macrophages cannot act from their start position | **Design** | Report only |
| 6 | No standalone balance-sim harness exists | **Reporting** | Caveat must reach the grant write-up |
| 7 | `SPAWN` is a dead knob | Low | Port as-is |
| 8 | Seven `FLAGS` entries are never read | Low | Port as-is |
| 9 | `spec_test.js` is broken | Low | Leave broken |
| 10 | Stale assertion label in `feedback_0723_test.js` | Low | Fix the label only when porting |
| 11 | Assorted dead code | Low | Port as-is |
| 12 | Four bot-needed internals are unexported | Low | Rig reimplements them |
| 13 | Pathogen X exists only via two lookup misses | **B7 risk** | **FIXED** at Task C4 — [`DEVIATIONS.md`](DEVIATIONS.md) #5 |
| 14 | The three worm safeguards all hold | **Verified** | No action; one bypass documented |
| 15 | The Heart has the shortest branch on the board | **Design** | Report only |
| 16 | `forceInject*` bypasses the worm caps AND the accounting | Low (dev-only) | Report only |
| 17 | Brain `branch:3` restored one turn of Eosinophil slack | **Method** | Why the B5 scenarios exist |
| 18 | Degranulate costs half the Brain to use | **Design** | Report only |
| 19 | The lytic-cycle array spread is defensive, not load-bearing | Low | Comment at the site |
| 20 | `returnAP` does not validate its pid, and writes NaN | **Server-facing** | **FIXED** — [`DEVIATIONS.md`](DEVIATIONS.md) #4 |
| 21 | `tag`'s novel-antigen guard can never fire | Low | Port as-is; found by coverage |
| **22** | **PATTERN: guards against states the content makes impossible** | **Design + Task C** | Schema work should watch for it |
| **23** | **`Diphtheria toxin` is content the engine can never produce — #22 in mirror** | **Task C** | Report only; C4's reachability report must find it unaided |
| **24** | **VARIANT OF THE PATTERN: a measuring instrument wrong where nobody was looking** | **Method** | **FIXED** at C1; the lesson is the finding |
| **25** | **An arm ASSUMED dead and excluded turned out to be live — exclusion lists decay both ways** | **Method** | Rule A re-test proposed; decision for Shantanu |
| **26** | **`rulesVersion` is documented on every state and message, and is on neither** | **Phase 3** | Recorded, not fixed — the protocol becomes real in Phase 3 |
| **27** | **Antibodies EXCEED the per-family cap in legal play — the brief's invariant is false** | **Task D** | Invariant rewritten before it was written; measurement below |
| **28** | **C5b AGAIN: checks that ran the port's machinery whatever engine produced the state** | **Method** | **FIXED** at Task D; found by a control that would not fire |
| **29** | **`g.free` — the Helper T-Cell free-action pool is never granted — THIRD instance of the #4 pattern** | **Design** | Report only; design question for Kartik |
| **30** | **#24 AGAIN: the coverage gate filed a NON-multiplayer arm into Phase 3, via a whole-FILE blanket rule** | **Method** | **FIXED** at Task E1 on Shantanu's call; churn reported |
| **31** | **`endCommand` returns a BURST of full states — the brief's size measurement is one frame of it** | **Task E / Phase 3** | `PHASE1_BRIEF.md` §5 corrected; both numbers reported |
| **32** | **A control that fires is not enough — measure how STRONGLY, against WHAT** | **Method** | Rule added to `tests/property/README.md` beside the four-kinds table |
| **33** | **Linearly-spaced seeds are not independent samples — the harness's own bands were wrong** | **Method** | **FIXED** at E2; found by the reproducibility check that exists for it |
| **34** | **The Task E metric-panel design in this file does not work as proposed, measured three ways** | **Task E** | **CORRECTED** at E2; the panel now detects an Action Point, and #17's blind spot is narrower than stated |
| **35** | **A measured `sd(arm)` can sit BELOW the floor sampling theory allows — the 8-arm bands did, at 0.72×** | **Task F0** | **FIXED** at F0; the floor is now checked on every calibration |
| **36** | **The port and legacy agree to four decimal places on aggregate metrics** | **Verified** | Corroboration nobody was looking for; report only |
| **37** | **An inventory can be wrong by OMISSION, not only by overclaim** | **Method / Task F1** | **FIXED** at F1; the manifest asserts both directions |
| **38** | **Two instruments, each correct, that together produced a permanently-red dashboard row** | **Method / Task F** | **FIXED**; nightly tiers declared, result writing moved into a tested script |
| **39** | **Task B proved the 67-export contract; that contract is NOT the surface `v2_ui.html` uses** | **Task G** | Five names supplied by the shim from `packages/content`; no engine change |
| **40** | **The engine is NOT deterministic given `(state, action)` — global `Math.random`, no injection point** | **Phase 3 input** | Recorded; seam 1's interface must not assume replayability |
| **41** | **A boundary rule that matches on RESOLVED paths cannot see the violation someone would actually write** | **P2.1** | **FIXED** at P2.1; second rule added, both spellings controlled |

---

## 0. Ground truth: the game is not broken

**Measured human play, reported by Shantanu and Kartik, 4 August 2026:**

| Difficulty | Human win rate |
|---|---|
| Normal | **essentially every game** |
| Hard | **roughly 7 in 10** |

This is authoritative and it settles the question. Everything below is read against it.

---

## 1. The reference bot has fallen far behind the game it is meant to measure

`simulate()`'s inlined bot, on the current engine:

| Difficulty | Bot win rate | Human win rate | Bot avg loss turn |
|---|---|---|---|
| Training | 54.3% | — | 14.3 |
| Normal | **0.2%** | ~100% | 11.0 |
| Hard | **0.0%** | ~70% | 8.8 |

**A ~100% vs 0.2% gap on Normal is not a difficulty signal. It is a bot-capability signal.**
The bot is not playing a harder game than the humans; it is playing a much smaller subset of
the same game.

### 1.1 Action-space coverage

Over 600 recorded games (200 seeds × 3 difficulties), against the engine's full 27-action
space:

| Emitted | Never emitted |
|---|---|
| `draw` · `beginCommand` · `endCommand` · `move` · `produce` · `clonalSelection` · `vaccinate` · `neutralise` · `strike` · `degranulate` · `tag` · `engulf` · `memoryKill` · `snipe` · `nkkill` | **`net` · `resengulf` · `resmove` · `antivenom` · `orderAntivenom` · `hop` · `recall` · `undo`** · `activate`\* · `allocateAP`\* · `returnAP`\* · `confirmAllocation`\* |

\* `activate` always returns an error by design; the three allocation actions are multiplayer
only. The other **8 are real gaps.**

### 1.2 Two of those gaps are structural, not heuristic

Verified over 5,404 turn-ends and 37,828 organ-turns:

| Observation | Count |
|---|---|
| `move` actions issued for the Neutrophil | **0** (of 3,989 moves — only macrophage, tcell, eosinophil, nk) |
| Turns with the Neutrophil outside the hub | **0 / 5,404** |
| Turns where ≥2 NET targets existed | **0 / 5,404** |
| Organ-turns where a resident had anything eatable | **0 / 37,828** |

**The Neutrophil never acts at all.** The bot never moves it, and `netTargets()` returns empty
whenever the Neutrophil is at the hub — so the NET can never become available. The gap is
self-sealing: no move → no targets → no NET → no reason to move.

**All seven resident macrophages are inert, and this one is a property of the game rather than
of the bot.** Residents start at `step:0`, meaning at the organ itself. `residentEatable()`
requires an invader at the resident's own step. But an invader that reaches branch step 0 is
processed as an *arrival* inside the same `resolveSpread` — it damages the organ and is
removed — so nothing eligible is ever observable at step 0 during a command phase. The three
things that *do* persist at step 0 (a lodged worm, liver-stage malaria, a kala-azar parasite
inside the macrophage) are all ineligible types. **A resident must be moved off step 0 with
`resmove` before it can ever eat anything.** See finding #5.

So of the game's 14 seats (7 cells + 7 residents), the bot meaningfully plays **six**.

**Corroborated independently at B6.** Porting `simulate()` exposed a second consequence: the
bot's NET check counts `invadersWith(neutrophil)` rather than `netTargets`, which are different
predicates — but replacing one with the other diverges on **zero games**, because the guard
`n.zone !== 'hub'` short-circuits first and the count is never evaluated. Static confirmation
from the source: the bot issues `move` for the helper only, and reaches `goTo()` for `tcell`,
`nk`, `eosinophil` and `macrophage` — the Neutrophil appears in exactly one line of the whole
bot, the NET attempt itself. The seat is not merely underused; it is unreachable.

### 1.3 Mechanics the bot cannot respond to

| Mechanic | What the bot does |
|---|---|
| **Organ integrity** | Nothing. Threats are sorted by `distToOrgan` only; `organs[o].hp` is never read. A 3/3 Lungs is defended exactly like a 1/2 Brain. |
| **Resident macrophages** | Never repositions them, so they never act (§1.2). |
| **Crisis events** | Never reads `g.banner` or `g.warning`. The warning explicitly names next turn's bad event; the bot cannot prepare. |
| **Malaria staging** | Snipes liver-stage only if convenient; never prioritises killing it before `embed` expires and it bursts into 3 blood-stage parasites. |
| **Convalescence** | Never clears a branch to let a damaged organ regain integrity; `org.clear` is never read. |
| **Memory / vaccine** | Dribbles 1 AP per turn into whatever it has seen, without checking it can reach `VACCINE_COST` before the game ends. Completes 10.4 vaccines on Training but only **1.3 on Hard**. |
| **Venom** | Cannot kill it. Venom is immune to antibodies, NETs, engulfing and sniping — antivenom is the only answer, and the bot never uses it. Venom appeared in **202 / 600 games**; antivenom was used **0** times, leaving on average 2.0 / 1.0 / 0.0 vials unspent. |
| **Toxin emission** | Never prioritises tagging a `TOXIN_MAKERS` bacterium to freeze the countdown. |
| **AP budgeting** | Greedy in fixed priority order. On Training it cannot even spend what it has — **26.6 AP left unspent per game** — while on Normal (0.14) and Hard (0.00) it is starved. |
| **Targeting quality** | `neutralise` is rejected more often than it succeeds: **1,414 failures vs 934 successes.** |

### 1.4 What this is a decision input for

A competent bot is **dual-use**, which is what makes it worth building rather than merely
nice to have:

1. It is the only way `simulate()` can measure anything meaningful about *difficulty*.
2. Online play needs AI to fill seats when a player drops — a real Phase 3 requirement, and
   with 14 seats a dropped player is likely rather than exceptional.

**This is a Phase 3 decision, not a Task B one.** Nothing here is tuned or changed during the
port. Recorded so the decision is made on measurements rather than impressions.

> ⚠️ **Corrected 18 Aug 2026, at the Phase 2 brief review.** This said **Phase 2**, in both
> places above. The correction is measured, not editorial.
>
> The bot is **inlined in `packages/engine/src/simulate.ts`** (that is finding #6), and
> `simulate()` is compared **byte-identically** by the B6 corpus check
> (`tests/equivalence/src/simulate.test.ts`). So building a competent bot is an **engine change
> that necessarily breaks the corpus** — and `docs/PHASE2_BRIEF.md`'s definition of done
> requires "the engine is unchanged". Both could not stand.
>
> The ruling is that the bot moves to **Phase 3**, where the seat-filling AI makes it the same
> piece of work: re-baselining this project's primary oracle **during a renderer rewrite** is the
> worst available timing, because that oracle is the only thing saying the rewrite did not change
> the rules. The 9 bot-conditional coverage arms move with it
> ([`COVERAGE_DEFERRED.md`](COVERAGE_DEFERRED.md)). Record: `PHASE2_BRIEF.md` v1.1 §6, item A.

---

## 2. Training 79 / Normal 51 / Hard 19 are obsolete — and not for the reason previously recorded

Those figures date from **6 July 2026**. They predate organs, resident macrophages, crisis
events, rare events, malaria staging, worms, toxins, antivenom, Pathogen X, memory and
vaccines, lymphatic hops, hard-mode division, and production caps.

**They are a baseline for a substantially simpler game, not a pre-brain-fix baseline.** The
earlier framing in `docs/PHASE1_BRIEF.md` §4 and in `CLAUDE.md` — that they described "a
pre-27-July game" — understated it: the brain branch change is a minor part of the difference.

They must not be used as targets, as a sanity check, or as a comparison point. `CLAUDE.md` is
updated to match.

### The brain `branch:3 → 4` experiment — measured the average, did NOT measure the tail

Run as a scratch experiment on a mutated in-memory copy (never committed, never written to
`tools/legacy`), 10 batches × 100 games per difficulty, identical seeds in both arms.

**Result on the aggregate: no metric moved beyond 2 standard deviations, at any difficulty.**
Win rate, loss turn, organ hits, kills, invaders left, organs damaged, antibodies made — every
delta was inside the noise band. It does shift *which* organ fails first (the Brain's share of
first failures drops 28% → 20% on Training, 20% → 16% on Hard), but another organ simply fails
instead, so timing and outcome are unchanged.

**This must NOT be recorded as "no effect, closed."** The measurement did not test what the
change was for.

**What the change was actually for.** Shantanu shortened the lane because of the two-worms-at-
the-Brain case on Hard: 4 AP is not much with which to coat two worms and get the Eosinophil
into position before the organ falls.

**B5 measured it, and the precise claim is narrower than "unwinnable".** The state is survivable
at `branch:4` on an otherwise quiet board; what `branch:3` restores is **one turn of Eosinophil
slack**, which is what lets you survive it while anything else is also demanding AP. See #17.

**Aggregate metrics are structurally incapable of detecting that.** A scenario that occurs in
~2% of games and always loses moves a mean by ~2% of one metric — far inside the noise bands
measured above. The experiment answered "does this change the average?" (no) when the question
was "does this remove a dead end?" (unmeasured).

**One measurement that does bear on the rationale.** The Eosinophil's travel cost from the
bloodstream hub to organ tissue (step 0), on Hard, where the budget is 4 AP per turn:

| | Travel | Full kill sequence for one lodged worm |
|---|---|---|
| `branch:3` | **4 AP** | 4 travel + 1 produce + 1 coat + 2 degranulate = **8 AP** (2.00 turns) |
| `branch:4` | **5 AP** | 5 travel + 1 produce + 1 coat + 2 degranulate = **9 AP** (2.25 turns) |

At `branch:4` the travel *alone* (5 AP) exceeds a full turn's budget on Hard, so the Eosinophil
cannot reach the Brain in one turn no matter what else is sacrificed. At `branch:3` it costs
exactly one turn's AP. That is a threshold effect, not a gradual one, and it is invisible to
every metric in the panel above.

**The correct record: no effect on the average; the tail case the change targeted was not
measured.** Whether a reachable line of play now exists is added as a B5 scripted scenario
(`docs/TASK_B_PLAN.md` §1.4c).

Two further notes worth keeping:

- The equivalence rig **does** detect `branch:3 → 4` immediately, as a per-action state
  divergence. **Per-action equivalence is far more sensitive than aggregate balance metrics** —
  which is exactly why Task B gates on the former, and why the metric panel is layered behind
  it rather than instead of it.
- The bot plays 6 of 14 seats, so its insensitivity to a rule change is weak evidence about
  human play in either direction.

---

## Task E metrics — what a build gate can actually be built on

A win rate pinned at 0.0% cannot fall. As a build gate it is incapable of failing usefully,
and it would give false confidence. Measured across 20 batches × 100 games per difficulty:

| Metric | Training mean (sd/mean) | Normal | Hard | Verdict |
|---|---|---|---|---|
| `winRate` | 0.543 (10.2%) | 0.002 (200%) | 0.000 (—) | **Unusable** on Normal/Hard |
| `avgTurnsSurvived` | 15.73 (2.5%) | 11.05 (3.6%) | 8.83 (2.9%) | **Best gate** — tight everywhere |
| `avgLossTurn` | 14.33 (4.7%) | 11.02 (3.6%) | 8.83 (2.9%) | **Strong** |
| `trunkKillPct` | 0.886 (1.3%) | 0.956 (1.4%) | 0.949 (1.6%) | **Tightest of all** |
| `avgAntibodiesMade` | 20.46 (3.2%) | 19.61 (2.7%) | 15.11 (2.7%) | **Strong** |
| `avgKilled` | 15.80 (3.7%) | 8.69 (7.7%) | 7.30 (7.2%) | Good |
| `avgOrgansDamaged` | 0.97 (12.3%) | 2.07 (4.4%) | 2.27 (4.0%) | Good on Normal/Hard |
| `avgOrganHits` | 3.65 (10.2%) | 8.92 (6.1%) | 17.73 (7.1%) | Usable |
| `avgPresentations` | 9.17 (5.8%) | 4.52 (7.5%) | 3.82 (6.0%) | Usable |
| `avgInvadersLeft` | 4.63 (14.7%) | 19.18 (6.0%) | 52.90 (5.3%) | Noisy on Training |

**Recommendation.** Gate on a panel of four — `avgTurnsSurvived`, `trunkKillPct`,
`avgAntibodiesMade`, `avgOrgansDamaged` — at ±3 sd of a 100-game batch, requiring **two or
more** to breach before failing the build. One metric drifting is noise; two moving together
is a real engine change. Keep `winRate` as a *reported* number, never as a gate.

> ⚠️ **The four metrics were right. The band and the rule were not — see [#34](#34-the-metric-panel-design-proposed-in-this-file-does-not-work-measured-three-ways),
> corrected at E2.** Implemented exactly as written above, this gate detected neither an Action
> Point removed from every turn nor the Brain losing half its integrity. Three corrections, each
> forced by measurement: the band is ±3 sd of the **arm mean**, not of one batch; its width is
> **measured from K independent arms**, not derived as sd/√batches, which understates it by up to
> 1.5×; and the failure rule gained a second arm, **any one metric past ±6σ**, because on Normal
> the AP change moves one metric by 14σ and none other. The table above is still the reason these
> four were chosen; it is not the specification of the gate.

**Frame these as detecting ENGINE CHANGE, not as measuring difficulty.** The bot cannot
measure difficulty — finding #1 is the proof — and the metric names should not imply
otherwise. What this panel answers is "did the rules change under us?", which is a genuinely
useful question and the one CI can act on.

Sensitivity is honest about its limits: this panel did **not** detect `brain branch:3 → 4`.
A metric panel is a coarse net, and it is layered *behind* the per-action equivalence corpus,
not instead of it.

---

## 3. `stats.arrivals` and `stats.gotThrough` accumulate `NaN`

`tally()` (`v2_engine.js:1470`) returns the raw invader type for anything that is not a
bacterium — `worm`, `toxin`, `venom`, `fungus`, `malaria`, `parasite`. But both counters are
initialised (`:616`) with only four keys:

```js
arrivals:{virus:0,hidden:0,bacteriaTagged:0,bacteriaUntagged:0}
```

So `g.stats.arrivals["toxin"]++` evaluates `undefined + 1` → `NaN`, and it stays `NaN`.

Reproduced on Hard, turn 3: `arrivals.toxin === NaN`.

**Impact is narrower than it first looks.** `viewState()` does not expose `stats`, so play is
unaffected. Critically, **`simulate()` does not read `arrivals` or `gotThrough` either** —
verified both textually (no reference to either name in the `simulate` function body) and
empirically (no `NaN` in any field of `simulate()`'s output across 3 × 150 games). Its
outputs derive from `killedTrunk`, `killedBranch`, `organHits`, `failures`, `won` and `lost`,
all of which are plain counters.

**So Task E's win-rate figure is not measuring garbage.** Any *future* statistic broken down
by pathogen type would be.

**Disposition:** port bug-for-bug through B5. Fix afterwards as an isolated commit with the
corpus re-run showing exactly which states changed. This is also the lookup that
`noUncheckedIndexedAccess` will flag at B7, where `!` is banned by convention — the
bug-preserving spelling gets decided there, in the open, rather than guessed now.

---

## 4. The antigenic-variation mechanic can never fire

`DECK_MASTER` has exactly one card with `variant:true`:

```js
{dz:"Sleeping sickness",type:"parasite",lane:"bite",variant:true}
```

The coat-changing roll lives in the `neutralise` action at `:1092`. But `neutralise` rejects
anything that is not a virus, toxin, or blood/sporozoite-stage malaria at the `ok2` check on
`:1082` — two lines earlier. `parasite` never gets past it. Verified:

```
canNeutralise   = false
neutralise      = {"ok":false,"error":"Antibodies cannot neutralise that."}
```

So the d6 coat-change, the antibody loss, and the in-game explanation of *why sleeping
sickness has no vaccine* are all unreachable in play.

**This is the highest-value finding in the file.** It is not a coding defect — it is a piece
of Kartik's designed, scientifically-motivated content that silently does not reach the
table. Antigenic variation is a real and important immunological idea and the game currently
teaches it only in text that never appears.

**Disposition:** port the dead branch exactly as it is. Whether the mechanic should be made
reachable — and if so, how, without breaking the "worms and parasites must be coated, then
struck" rule that gives EUK pathogens their identity — is a design conversation with Kartik,
not a port decision.

**CLOSED 30 September 2026 by queue Q1** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.1), Kartik's option (a):
antibodies may attempt a trypanosome. The coat change now happens in real play, in the port and the
original as ruled alike, and still never in the untouched original (`reachability.test.ts`);
`queue-rules.test.ts` holds the two together on 20 seeds and both halves of the roll. Control
`queue-q1-antigenic-variation-reachable`. **The printed rules have not followed** (#105): their
Neutralise names a virus, a toxin and malaria, and no trypanosome.

---

## 5. A resident macrophage can never act from its starting position

Established while auditing the bot (§1.2), but it is a property of the GAME, not of the bot.

Every resident starts at `step:0` — "at the organ itself" (`v2_engine.js:625`).
`residentEatable()` (`:1259`) requires an invader on the resident's own step. But an invader
that reaches branch step 0 is handled as an *arrival* within the same `resolveSpread`: it
damages the organ and is filtered out of `g.invaders` (`:1519`-`:1522`). So during a command
phase nothing eligible is ever standing on step 0.

The three things that *do* persist at step 0 are all ineligible for `residentEatable`:

| Persists at step 0 | Why it cannot be eaten |
|---|---|
| A lodged worm | Type `worm` — not in the eligible set (virus / tagged bacteria / blood- or sporozoite-stage malaria) |
| Liver-stage malaria | Stage `liver`, not `blood` or `sporozoite` |
| Kala-azar inside the macrophage | Type `parasite`, and `r.infectedBy` disables the resident outright |

Measured: **0 eatable targets across 37,828 organ-turns.**

A resident must first be repositioned with `resmove` (1 AP) onto a branch step where invaders
are actually marching. That is a legal and presumably intended line of play — Shantanu and
Kartik win regularly, so human players are evidently doing it — but the default position is
strictly inert.

### It is a gap in the PHYSICAL game too, not only the app

Checked against `docs/Immunity_Wars_Rulebook_v3_1.docx`, `Immunity_Wars_Quick_Reference_v3.docx`
and `Immunity_Wars_Study_Packet_v3_1.docx`.

Every rule involved is stated correctly and individually. It is the *combination* that is never
drawn out, and three separate surfaces imply the opposite:

| Source | Text | Problem |
|---|---|---|
| Rulebook, setup | "Place one resident macrophage token in each of the seven **organ boxes**." | Starts it on the one space where it can never act |
| Rulebook, action table | Engulf — free, once per turn — "Destroy one virus or coated bacterium **on its space**." | True, but on the starting space the set of eligible targets is permanently empty |
| Rulebook, strategy tips | "…tells you how many turns you have and which resident macrophage is **already in position**." | The opposite of true. It is not in position; it is on the one space that cannot work |
| Study packet | "They are the local police force, **already in position before anything arrives**." | Reinforces the same wrong mental model, in the teaching material |
| App tooltip (`v2_ui.html`) | "Patrols the {Organ} only; never leaves. **Eats one virus or tagged bacterium here each turn.**" | States as fact something that never happens from the default position |

The app does eventually tell you — but only *after* a failed tap: *"Nothing here this resident
can engulf. Move it onto a virus or a tagged bacterium in its own organ."* A player learns this
by bouncing off it, and a player at a table with the printed board never learns it at all.

**Nowhere in any of the five surfaces is it stated that the resident must be moved off the
organ box before its free engulf can ever do anything.**

**Disposition: report only, and it is a design conversation, not a bug fix.** Several shapes it
could take — the resident could start on branch step 1; Patrol could be free for the first step;
or the rulebook could simply say it. That is Kartik's call. The port reproduces the current
behaviour exactly.

**CLOSED 30 September 2026 by queue Q6** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.6), Kartik's ruling 1
(below, with the rulings of 5 September): the resident still starts in its organ box and must step
forward to meet anything, and a new action, **Recall** (`resrecall`), brings it straight back from
any step of its branch for one Action Point, undoable like a move. The screens offer it as "Recall
to the organ" wherever the engine accepts it. It is the rule the printed game already had: the
rulebook and the quick reference both state Recall at 1 AP, so the app now agrees with the table
rather than lagging it (#105). Nothing can be eaten from the organ box still, which is the
intended miss, and the measurement above remains true of the reference bot, which never moves a
resident.

---

## 6. There is no standalone balance-sim harness

`docs/PHASE1_BRIEF.md` §2 describes `tools/balance-sim/` as "existing simulation harness,
promoted to a test". **The directory is empty.** There is no separate harness: the simulator
is `simulate()` inside `v2_engine.js:1616`, and its decision-making bot is inlined in the
same function body.

Two consequences.

**Task E inherits less than the brief assumes.** The harness has to be built, and the bot
has to be either reproduced outside the engine or driven through `simulate()` itself.

**The measured number is bot-conditional, and must always be reported that way.** There is no
"the win rate" for this game. There is only *the win rate achieved by a specific automated
player*. Finding #1 shows how much that distinction matters — the same engine reads 0% or
some higher number depending entirely on how well the bot plays.

**Required wording, for Task E and for anything downstream of it including the grant
write-up:**

> Win rate under the reference bot, vN, at N games per difficulty.

Never "the win rate of the game". A reader who takes a bot-conditional figure as a
statement about human play will draw a false conclusion, and that is exactly the kind of
overclaim to funders that `CLAUDE.md` forbids.

---

## 7. `SPAWN` is a dead knob

`let SPAWN=1` (`:241`) is assigned by `setKnobs` (`:372`) and **never read**. `spawnCount()`
consults only `SPAWN_MODE`. `setKnobs({spawn:3})` therefore does nothing at all.

(`setKnobs`'s `heal` branch is a separate matter — see [`DEVIATIONS.md`](DEVIATIONS.md) #1.)

---

## 8. Seven `FLAGS` entries are never read

Declared in `FLAGS` (`:373`) and merged into `g.flags`, but never consulted anywhere in the
engine:

`organs` · `residents` · `primeResident` · `heartOrgan` · `fungus` · `worms` · `eosinophil`

They are still exposed through `viewState().flags`, so a UI could offer a toggle that
silently does nothing. Behaviour-neutral today. Worth pruning in Phase 2, once the UI that
would read them exists.

---

## 9. `spec_test.js` cannot run

It reads `__dirname + "/spectator.html"`. That file was moved to `tools/legacy/stale/` when
the pre-brain-fix builds were quarantined, so the path no longer resolves.

**Leave it broken and do not repoint it.** If it were repointed at
`stale/spectator.html` it would assert against a `branch:4` build — rules that no longer
exist. It is unusable as a port oracle either way, because it tests DOM rendering with the
engine faked out. Noted in the README of `tools/legacy/stale/`. (*That folder was removed on
2 October 2026, by ruling: `LOOK_PLAN.md` §18. The suite still cannot run.*)

---

## 10. Stale assertion label in `feedback_0723_test.js`

```js
ck("1 brain = 4 marches", G.branchLen("brain")===3 && G.branchLen("lungs")===3);
```

The **assertion is correct** for the current rules. The **label is wrong** — a leftover from
before the brain fix, and it reads as a direct contradiction of what it checks.

`tools/legacy` is read-only, so this is not edited in place. When this assertion is ported
in Task B it gets a correct name and a comment recording that the original label, not the
assertion, was the stale part. Anyone who "fixes" the assertion to match its label will
reintroduce `branch:4`.

---

## 11. Assorted dead code

- **`PAIR`** (`:53`) — superseded by `LYMPH_GROUP` / `lymphPartners`. Unreferenced.
- **`fireRare(g,key,extra)`** (`:300`) — the `extra` parameter is never used.
- **`abTotal`, `hasAb`, `capFor`, `g.antibodies`** — Tier-A leftovers from before per-family
  antibody pools. `g.antibodies` never leaves `0`, but `viewState()` still ships it and
  `capFor()` still computes a cap for it.
- **`apOwnerOf`** (`:844`) — defined and never called, in legacy or the port.

**Confirmed dead in LEGACY too, by measurement rather than by reading.** `abTotal`, `hasAb` and
`apOwnerOf` are three of the five functions the entire test suite never executes, and grepping
`tools/legacy/v2_engine.js` finds **exactly one reference to each — the definition**. None of
the three is in `module.exports`, so they are not merely unused by the port: they are
unreachable from anywhere, and have been for as long as the file has existed.

They are excluded from the coverage denominator under rule B, with that grep as the
demonstration — see [`COVERAGE_EXCLUSIONS.md`](COVERAGE_EXCLUSIONS.md).
- **Duplicated exports** — `macrophageEatable`, `snipeTargets` and `rateForFam` each appear
  twice in `module.exports` (`:1767`). 70 entries, 67 unique. Harmless in JS; the port
  exports each once.

---

## 12. Four engine internals the bot needs are not exported

Not a defect, but it shapes the test rig. `simulate()`'s bot uses `samePlace`, `placeDist`,
`apNow` and `canAct`, none of which are in `module.exports`. A harness-side bot must
reimplement them.

This is fine, because **the harness bot is a sequence generator, not a behaviour oracle** —
its job is to produce long legal action sequences, and the recorded sequence is what gets
replayed. Fidelity to `simulate()`'s own bot matters only for the `simulate()` equivalence
check at B6, and there both engines run their *own* internal bot, so no reproduction is
needed.

---

## 13. Pathogen X works by falling through two lookup misses

Found at the B1 checkpoint, by a consistency check that failed for the right reason.

`Pathogen X` is the only card in `DECK_MASTER` with **no `TROPISM` entry and no `FAMILY`
entry**. Both absences are load-bearing:

| Lookup | Result | Effect |
|---|---|---|
| `TROPISM["Pathogen X"]` | `undefined` | `rollOrgan` hits `if (list === "any" \|\| !list) list = g.organList.slice()` and the novel pathogen becomes a **generalist that can target any organ in play** |
| `FAMILY["Pathogen X"]` | `undefined` | Unreachable in practice — `famOf` short-circuits on `iv.novel` and returns the `X` pool before it consults `FAMILY` at all |

The tropism behaviour is almost certainly intended: a germ the body has never met should be
able to go anywhere. But it is **implicit**, achieved by omission rather than by writing
`"Pathogen X": "any"`, and nothing in the source says so.

**Why this matters more than it looks.** `noUncheckedIndexedAccess` (B7) will flag both of
these lookups, and the obvious "fix" — treating a missing tropism as an error, or defaulting
it to a single organ — would silently change what Pathogen X does. The `FAMILY` miss is worse:
it is currently unreachable, so a wrong fix there would pass every test until some future
change dropped the `novel` flag, at which point the novel pathogen would quietly become an
ordinary `EXB` bacterium.

**Disposition:** port as-is, and both misses are now pinned by tests in
`tests/equivalence/src/data.test.ts` so B7 has to make the decision deliberately rather than
by accident.

---

### What B7 actually did about it: NOTHING, and that is the finding

`noUncheckedIndexedAccess` was enabled at B7 expecting it to force this decision into the open.
**It did not flag this lookup at all.** The reason is worth stating plainly, because it is a
limit of the tool rather than an oversight:

```ts
return iv.novel ? 'X' : (FAMILY[iv.disease] ?? 'EXB');
```

That `?? 'EXB'` is **mandatory** — legacy has `|| "EXB"` and a bug-for-bug port must reproduce
it. So the fallback that makes the port *correct* is the same fallback that makes the compiler
*silent*. Deleting it does produce an error —

```
TS2322: Type 'FamilyKey | undefined' is not assignable to type 'AbPoolKey'
```

— which is the only way to see the lookup at all, and doing so would break equivalence.

**The danger here is not an unhandled miss. It is a HANDLED miss whose handling is wrong for
exactly one card.** No type system will ever say so, because from the compiler's point of view
`?? 'EXB'` is a complete and correct answer. It is only wrong because Pathogen X is not a
bacterium.

### The consequence, pinned by test

`tests/equivalence/src/pathogen-x.test.ts` demonstrates what is actually at stake, rather than
asserting the lookup shape:

| | `famOf` | Player holding 3 EXB antibodies, no clone found |
|---|---|---|
| `novel: true` | `X` | **Blocked** — *"This antigen is BRAND NEW… Run CLONAL SELECTION"* |
| flag lost | `EXB` | **Destroyed outright.** Clonal selection never happens |

Pathogen X exists to teach clonal selection: a germ your body has never met, against which no
antibody you own fits, so you must spend AP searching millions of receptors before you can make
anything. Lose the `novel` flag anywhere along the path — `makeInvader`, the draw, the
co-infection event, a future content loader, a JSON round-trip that drops a `false`-y field —
and an EXB antibody you happened to be holding for an unrelated bacterium simply kills it. The
card still appears; the lesson silently does not.

**Every existing test would still pass.** That is why the consequence is pinned rather than the
mechanism.

**Disposition: unchanged, and deliberately so.** The fix is one line in `content` — add
`"Pathogen X": "EXB"`… which would be *wrong*, or a dedicated sentinel, which is a design
decision about what a novel antigen's class even means. It is Task C's problem, where the
tables move behind a Zod loader and the schema can require every `DECK_MASTER.dz` to have a
`FAMILY` entry or an explicit, documented exemption.

**CLOSED 30 September 2026 by queue Q3** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.3), Kartik's ruling of
5 September: Pathogen X is a generalist ON PURPOSE, declared as `"Pathogen X": "any"` in `TROPISM`
rather than reached through a lookup miss. It changes no play: `rollOrgan` picks the same organ in
the original, the original as ruled and the port on 120 seeds (`pathogen-x.test.ts`; control
`queue-q3-no-play-change`). The other lookup miss, `FAMILY`'s, was DEVIATIONS #5.

---

## 14. The three worm safeguards — all verified, all holding

Shantanu asked for these to be verified rather than assumed, on the grounds that this project
has already found one silently disabled guard. All three hold.

| Safeguard | Verdict | Enforced by | Evidence |
|---|---|---|---|
| Never more than one worm spawns in a turn | **HOLDS** | `WORM_MAX_PER_TURN = 1` and `g.wormsThisTurn`, checked in `wormAllowed()` and applied by `respectWormCap()` | max observed 1, across 1,200 games (573 of which contained a worm) |
| Worms do not multiply inside the body | **HOLDS** | Type gates on every duplication path | 0 worm ids unaccounted for by a spawn, across 1,200 games |
| Never more than two worms in a whole game | **HOLDS** | `WORM_MAX_PER_GAME = 2` and `g.wormsSpawned` | max observed 2, same 1,200 games |

**Why "worms do not multiply" holds, structurally.** There are exactly three places the engine
duplicates an existing invader, and a worm can reach none of them:

| Duplication path | Gate | Can a worm reach it? |
|---|---|---|
| Bacterial division | `iv.type === "bacteria"` | No — type gate |
| Lytic burst | operates on `type === "hidden"` | No — type gate |
| Hard-mode lymphatic spread | `iv.zone === "route"` | **No** — `makeInvader` always places a worm at `zone:"branch"`, at every difficulty. Measured: a worm was observed on a route **0 times** in 900 games |

The third is the only one not protected by an explicit type check, so it is the one worth
recording: worms are safe from it by placement, not by intent. If a future change ever let a
worm start or travel on a route, hard-mode lymphatic spread would clone it and the safeguard
would fail silently. Worth a scripted scenario at B5.

**Every spawn path is guarded.** The infection draw, the reinfection draw, and the
`coInfection` crisis event all route through `respectWormCap()` before `makeInvader()`, and all
call `noteWorm()` afterwards. The rare events that inject invaders directly (`tbReactivation`,
`postFluPneumonia`, `shingles`, `malariaRelapse`) create bacteria, hidden viruses and malaria —
never worms.

**One bypass, by design, with a wrinkle.** `forceInjectType()` and `forceInjectCard()` ignore
the caps deliberately — they are the testing tool, and `docs/FINDINGS.md` treats that as
intended. The wrinkle is that they also **do not increment `wormsSpawned`**, so a forced worm is
invisible to the accounting: after forcing three worms, a fourth can still arrive naturally.
Harmless for a test tool, but it means "worms in play" and "worms spawned" can disagree, and
anything that ever reads `wormsSpawned` as a count of worms present would be wrong.

---

## 15. The Heart has the shortest branch on the board, and fails first most often

| Organ | Branch length | Integrity | Share of first organ failures (bot, 400 games/difficulty) |
|---|---|---|---|
| **Heart** | **2** | 3 | **25% Normal · 34% Hard** — the most common on both |
| Brain | 3 | **2** | 18% Normal · 20% Hard |
| Every other organ | 3 | 3 | 7–18% |

The Heart is the only organ with a 2-step branch. Every other organ, including the Brain, is 3.
That means an invader turning down the Heart branch reaches tissue **one full turn sooner** than
anywhere else, and a defending cell needs one less AP to get there but has one less turn to
decide to.

This is consistent and large: the Heart is the most common first-failure organ at every
difficulty the bot plays, ahead of the Brain, which has the lowest integrity on the board.

**This is a design question for Kartik, not a defect.** Is the Heart intended to be the most
fragile organ in play? There is a defensible reading either way — endocarditis and rheumatic
fever are genuinely fast and genuinely devastating, and the Heart being close to the
bloodstream is anatomically honest. But the rulebook's own strategy section warns players about
the *Brain* ("Watch the Brain. It has only 2 integrity") and says nothing about the Heart,
which suggests the Heart's fragility may not be deliberate.

**Report only. Nothing changed.** Note the interaction with finding #2: the Brain's branch was
shortened from 4 to 3 to open up counterplay, and the Heart has been at 2 throughout.

---

## 16. `forceInject*` bypasses the worm caps, and also the accounting

`forceInjectType()` and `forceInjectCard()` deliberately ignore `respectWormCap()` — they are
the director's testing tool, the bypass is intended, stated in the source comment, and covered
by an existing legacy test ("Force still injects a worm past the cap").

The part that is **not** intended, and is documented nowhere, is that they also never call
`noteWorm()`. So a forced worm does not increment `g.wormsSpawned` or `g.wormsThisTurn`.

Two consequences:

- **Forced worms are invisible to the cap.** Force three worms into a game and a fourth can
  still arrive naturally, because the counter still reads 0. The bypass is therefore wider than
  "ignores the cap once" — it leaves the cap mis-calibrated for the rest of that game.
- **`wormsSpawned` is not a count of worms.** Anything reading it as one is wrong in any game
  where the director tool was used. Nothing does today.

**Why record a dev-only path at all.** It is exactly the shape that makes a future measurement
quietly wrong: a Task E run or a playtest capture taken from a session where someone forced a
worm would carry worm statistics that disagree with the board, with nothing flagging it. The
cost of knowing is one paragraph; the cost of not knowing is an unexplained number months later.

**Disposition: report only.** Ported as-is. If it is ever fixed the fix is one `noteWorm(g)`
call in each function — but that changes behaviour, so not during Task B.

---

## 17. The brain lane change restored one turn of slack — and no aggregate metric could see it

The clearest evidence yet for why the B5 scripted scenarios exist alongside the statistical
corpus, so it is recorded as its own finding rather than left buried inside #2.

**The measurement.** Eosinophil travel from the bloodstream hub to organ tissue (branch step 0),
on Hard, where the entire turn budget is **4 AP**:

| | Travel | Produce | Coat | Degranulate | Total | Turns at 4 AP |
|---|---|---|---|---|---|---|
| `branch:3` | **4 AP** | 1 | 1 | 2 | **8 AP** | 2.00 |
| `branch:4` | **5 AP** | 1 | 1 | 2 | **9 AP** | 2.25 |

**What the change actually did — corrected at B5, and the smaller claim is the true one.**

> `branch:3` restored **one turn of Eosinophil slack**. It did NOT convert an unwinnable state
> into a winnable one.

This is stated precisely because Kartik may be asked it by a judge, and the accurate version is
the defensible one. Earlier drafts of this file said the change "removes an unwinnable state".
That was too strong, and B5 measured the difference.

**Why the correction.** The B5 reachability scenario builds the state directly — two Tapeworms
lodged at the Brain on Hard — and finds a **line of play that saves the Brain at full integrity**
(`tests/equivalence/src/reachability.test.ts`, "ANSWER: a line EXISTS at branch:3"). The line
turns on a fact that is easy to miss: both worms lodge at branch step 0, so they occupy the SAME
space, and one Eosinophil positioned there can strike both without moving again.

Run the same arithmetic at `branch:4` and the state is *still* survivable on an otherwise quiet
board — it just costs a turn more, because travel becomes 5 AP against a 4 AP budget and cannot
be done in one turn no matter what else is sacrificed.

**So what `branch:3` buys is surviving that state WHILE SOMETHING ELSE IS ALSO HAPPENING** — which
is the real game, and is exactly the margin an isolated scenario cannot measure and an aggregate
metric cannot see either.

| | Eosinophil travel, hub → Brain tissue | Turns at Hard's 4 AP |
|---|---|---|
| `branch:3` | **4 AP** | 1 — the whole budget, but it fits |
| `branch:4` | **5 AP** | 2 — cannot be done in one turn at any skill level |

**What the statistics said about the same change: nothing.** 10 batches × 100 games per
difficulty, identical seeds in both arms, ten metrics — **no metric moved beyond 2 standard
deviations at any difficulty.** Not win rate, not loss turn, not organ hits, not organs damaged.

**Why the metrics could not have seen it.** The scenario is rare — only Tapeworm has Brain
tropism among the seven worm cards, and the caps allow at most two worms per game — and the
quantity that changed is a *margin*, not an outcome. A shift in how much slack a rare state
leaves you moves a mean by far less than its own frequency, which is already inside the noise
band of every metric measured. **A metric panel averages over exactly the tail it needs to
detect.**

### The methodological point

| Layer | Detects | Blind to |
|---|---|---|
| Per-action equivalence corpus | Any state divergence, immediately — it catches `branch:3 -> 4` on the first affected action | Anything about *design*; it only says the two engines agree |
| Metric panel (Task E) | Broad shifts in how games go — the average game getting harder or easier | Rare binary outcomes; threshold effects; anything below the noise band |
| **Scripted scenarios (B5)** | **Reachability. Whether a specific bad state has a way out** | Anything nobody thought to script |

None of the three subsumes the others, and this finding is the concrete case: the equivalence
rig detects the change, the metric panel cannot, and only a scripted scenario can answer the
question that motivated it.

**Consequence for reporting.** When Task E's metric panel comes back green, the correct
statement is "no broad shift detected" — never "the change was safe". Those two differ by
exactly this finding.

---

## 18. Degranulate costs half the Brain to use, so it may never be worth using there

Found while building the B5 reachability proof for #17.

`degranulate` deals 3 damage — enough to kill a 3-HP worm outright — and then:

> the granule blast also burned the **{Organ}** — integrity −1

**The Brain has 2 integrity, the lowest on the board.** So degranulating to save the Brain
immediately costs half the Brain. Against two lodged worms it is close to self-defeating: you
spend one of your two points of Brain integrity to remove one of the two threats to it.

The measured alternative is strictly better there. An Eosinophil *strike* is 2 damage for 1 AP
and does **no** organ damage, so two strikes (2 AP) kill a 3-HP worm without touching the organ,
versus degranulate's 3 damage for 2 AP plus 1 integrity. Degranulate's only advantage — killing
in a single action — is worth less than a point of Brain.

### This is not a bug, and the biology is right

Eosinophil degranulation genuinely damages host tissue. That is why parasitic infections cause
chronic inflammation and scarring, and the rulebook already teaches it:

> Eosinophil granules are indiscriminate poison. Killing a parasite inside tissue damages that
> tissue — which is why degranulating should feel like a decision rather than a free hit.

The mechanic is doing exactly what it was designed to do. The question is narrower.

### The design question for Kartik

**Given the Brain has only 2 integrity, is degranulate ever the right play there — and is that
intended?** Three readings, all defensible:

1. *Intended and good.* The Brain is meant to be the organ where your most powerful tool is
   unavailable. That is a strong, memorable lesson about immune privilege.
2. *Intended but invisible.* Players may never work out that strike-twice beats degranulate at
   the Brain, in which case the lesson is not being taught, only enforced.
3. *Unintended.* The organ-damage rule was written for 3-integrity organs and the Brain's 2 was
   set separately, so the interaction may simply never have been considered together.

**Report only. Nothing changed.** Related: #15 (the Heart's 2-step branch) is the same shape —
two individually sound numbers interacting in a way that may not have been designed.

---

## 19. The lytic-cycle array spread is defensive, not load-bearing

A negative control that correctly found nothing, recorded because "we tried to break it and
could not" is a result rather than a non-event.

`resolveSpread` snapshots the invader list before the lytic cycle:

```js
const pre = [...g.invaders];
```

Replacing that with a plain alias (`const pre = g.invaders`) diverged on **zero games** across
the full corpus. The reason is that the only mutation to `g.invaders` between the two uses of
`pre` is a **reassignment** —

```js
g.invaders = g.invaders.filter(x => !burst.has(x.id));
```

— which detaches the alias anyway, so `pre` keeps pointing at the pre-burst array either way.

**It becomes load-bearing the moment anything in that phase mutates the array in place**
(`splice`, or `push` without a preceding reassignment). The copy therefore stays, and the
reasoning is a comment at the site in `packages/engine/src/spread.ts` rather than folklore.

This is the same shape as #14: a property that currently holds for a reason nobody wrote down.
The difference is that this one is cheap to keep true, so it is kept rather than pinned.

---

## 20. `returnAP` does not validate its pid, and can write NaN into the AP budget

**Found by the compiler at B7**, not by any test — which is the entire argument for enabling
`noUncheckedIndexedAccess`.

`allocateAP` validates its target:

```js
if(!g.players || !g.players.includes(to)) return err("Unknown player.");
```

`returnAP` has no equivalent check. An unknown or stale pid therefore reaches the arithmetic
with no entry in `g.apBudget`, and the guard lets it through whenever `amount` is 0:

```js
if((g.apBudget[from]||0) < amt) return err("You don't have that much AP to return.");
//  (undefined || 0) < 0   is   false   -> falls through
g.apBudget[from] -= amt;   // undefined - 0  ->  NaN
```

Verified against legacy:

```
returnAP{pid:'ghost', amount:0}  ->  {ok:true}
apBudget after                   ->  {P1:4, P2:0, ghost:NaN}
```

### Why this is not purely theoretical

`apBudget` is exposed through `viewState()`, so the NaN reaches every client and renders. And
pids in multiplayer come from the **relay**, not from trusted local code — a reconnecting player
with a regenerated pid, or a stale client retrying a `returnAP` after the turn moved on, is
exactly how an unrecognised pid arrives.

The damage is contained rather than catastrophic: `apAvail()` reads
`g.apBudget[pid] ? ... : 0`, and NaN is falsy, so it yields 0 rather than propagating. The
visible symptom would be a garbage AP value in the UI for a player nobody recognises.

### It shipped, people played it, and no test found it — the compiler did

This bug is in `tools/legacy/v2_engine.js`, which is the engine inside every build that has been
played: `immunity-wars-v2.html`, `public/index.html`, the LAN server. It has been reachable in
multiplayer the whole time.

Fourteen legacy test suites did not catch it. Neither did the equivalence corpus, and the corpus
*could not have* — it is single-player and never issues `returnAP`. It was found by
`noUncheckedIndexedAccess` pointing at `g.apBudget[from] -= amt` and asking what happens when
that lookup misses.

That is the entire argument for the flag, made concrete: it does not find bugs by running the
code, so it is not limited to the paths the tests happen to reach.

**Disposition: FIXED** — [`DEVIATIONS.md`](DEVIATIONS.md) #4. Originally deferred to Phase 3;
Shantanu called it as reachable-in-shipped-code and therefore worth fixing now, with confined-
change evidence. Zod validation at the network boundary (`docs/PHASE1_BRIEF.md` §6, seam 7)
remains the better long-term home for the check, and this fix does not remove the need for it.

---

## 21. The `tag` action's novel-antigen guard can never fire

Found by the B-gate coverage measurement, in the same family as #4 (antigenic variation) and
#13 (Pathogen X's missing FAMILY entry): defensive code for a case the deck cannot produce.

`tag` refuses an uncoated pathogen when the player has not yet found the novel clone:

```js
if(f==="X" && !g.cloneFound) return err("Brand-new antigen — no antibody fits it yet. Run CLONAL SELECTION first.");
```

But `f === 'X'` requires `iv.novel`, and `tag` only accepts `bacteria`, `worm` or `parasite`
two lines earlier. **The only card in `DECK_MASTER` carrying `novel` is Pathogen X, which is a
`virus`** — so a novel invader can never reach this line at all.

The equivalent guard in `neutralise` *is* live, because `neutralise` accepts viruses.

**Disposition: port as-is.** It costs nothing, it is correct if a novel bacterium is ever added,
and removing it would be a behaviour change. Recorded because it is the third instance of the
same pattern, and the pattern is worth naming: **the engine carries defensive branches for
pathogen shapes the content tables do not contain.** Task C's Zod schema is where content and
code can finally be checked against each other.

---

## 22. PATTERN — the engine guards against states the content design makes impossible

Three separate findings turned out to be one thing, and naming it is more useful than the three
of them separately.

| # | Guard | Why it can never fire |
|---|---|---|
| **4** | `neutralise`'s antigenic-variation roll | The only `variant:true` card is Sleeping sickness, a **parasite** — and `neutralise` rejects parasites two lines earlier |
| **13** | `famOf`'s `FAMILY` lookup for Pathogen X | Pathogen X is absent from `FAMILY`, but `famOf` short-circuits on `iv.novel` first, so the fallback is never consulted for it |
| **21** | `tag`'s brand-new-antigen refusal | `f === 'X'` needs `iv.novel`, but `tag` only accepts bacteria / worm / parasite and the only novel card is a **virus** |

And the coverage measurement found three more of exactly the same shape:

| Guard | Why it can never fire |
|---|---|
| `neutralise`'s malaria-in-liver refusal | The `ok2` type gate rejects liver-stage malaria first |
| `neutralise`'s `inMac` refusal | Only Kala-azar sets `inMac`, and it is a parasite, rejected by `ok2` first |
| `draw`'s `if (c.novel)` | `newGame` filters novel cards out of the deck entirely; the novel pathogen is injected on its own turn |

**Six guards, one cause.** In every case the code defends against a combination of `type` and
some flag that the **content tables cannot produce**. The rule is written correctly and
generally; the deck simply contains no card that satisfies it.

### Why this is not obviously wrong

Each guard is correct *as a rule*. If a novel bacterium were added tomorrow, `tag`'s refusal
would start firing and would be right to. Defensive breadth in a rules engine is not a defect,
and deleting these would make the engine more fragile to content changes, not less.

### Why it should still be known

Three consequences, in increasing order of importance:

1. **Coverage cannot reach 100%,** and never will while the pattern persists. This is roughly
   half the reason the original ≥95%-of-all-arms gate was unreachable
   ([`TASK_B_CLOSEOUT.md`](TASK_B_CLOSEOUT.md) §4).
2. **A guard that never fires is never tested,** so nobody knows whether it is right. #13 is the
   proof: its handling is *wrong* for the one card it concerns, and no test could have said so
   because the path is unreachable.
3. **The content tables and the code disagree about what is possible, and nothing checks.** The
   engine believes a novel bacterium could exist. `DECK_MASTER` says otherwise. Neither
   statement is written down; both are inferred.

### What Task C should do about it

Task C moves the tables to `packages/content/` behind a Zod loader, which is the first point
where content and code can be checked against each other rather than assumed compatible. Two
things worth building into that schema:

- **Require every `DECK_MASTER.dz` to have a `FAMILY` entry, or an explicit documented
  exemption.** That is #13's real fix — enforcement at the boundary rather than a fallback that
  guesses `EXB`.
- **Emit the reachable `(type, flag)` combinations the deck actually contains,** so a guard
  against an impossible combination is visible at build time instead of being discovered by a
  coverage run months later.

**Report only. Nothing changed.** Whether any of these guards should become reachable — a novel
bacterium, a virus with antigenic variation — is a design conversation with Kartik, and a
genuinely interesting one: each unreachable guard is a piece of immunology the engine already
models but the deck never asks it to demonstrate.

**#23 is this same finding pointing the other way.** See below.

---

## 23. `Diphtheria toxin` is content the engine can never produce

Found at the Task C planning stage, while measuring whether the `?? 'EXB'` fallback in `famOf`
would become unreachable once a schema required every `DECK_MASTER.dz` to have a `FAMILY` entry.
It would not — and the measurement turned up this instead.

`'Diphtheria toxin'` carries a full pair of content entries:

```js
FAMILY["Diphtheria toxin"]  = "TOX"
TROPISM["Diphtheria toxin"] = ["heart"]
```

**Nothing can create it.** It appears in `tools/legacy/v2_engine.js` exactly **twice** — those two
table entries, and nowhere else. There is no card, no rare event, and no emission path:

| Could it arrive? | No, because |
|---|---|
| Drawn as a card | Not in `DECK_MASTER`. The deck's Diphtheria card is `{dz:"Diphtheria", type:"toxin"}` — the disease *is* the toxin |
| Emitted by a toxin-maker | `TOXIN_MAKERS` has three entries: Tetanus → *Tetanus toxin*, Cholera → *Cholera toxin*, Gas gangrene → *Clostridial toxin*. Diphtheria is not among them, and could not be: it is already type `toxin`, and only `bacteria` emit |
| Injected by a rare event | The four injecting rare events create bacteria, hidden viruses and malaria. None creates a toxin |

So the row is inert. Nothing reads it, nothing writes it, and no game can contain it.

**CLOSED 2 October 2026 by queue Q15** (`docs/DEVIATIONS.md` #15): Shantanu ruled that Diphtheria
is a bacterium that releases this toxin, as Tetanus, Cholera and Gas gangrene release theirs, and
it does. What follows is the record as it stood until then.

**Ruled 8 September 2026 (Kartik, at the library), and now READ by something.** The record is
kept, and the disease library shows it under the toxins with the exact label "readable, but
nothing in the game releases it": it has a full record and is readable; what it lacks is a
producer, the way Tetanus, Cholera and Gas gangrene each have a bacterium that releases their
toxin. Worded as readable but never produced, not as unfinished. The pack's `DERIVED` table
carries it as the one entry with no parent (`via: 'none'`), and `derived.test.ts` requires it
to be the only such entry, so a second orphan cannot appear quietly. **The design question
underneath it is recorded separately, as Kartik's and not the library's**
([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), "What is NOT queued"): should a bacterium
release it, and which. Diphtheria is real and serious enough that the answer may be yes, but it
is a deck decision and engine-adjacent.

### Why record a dead table row at all

Because it is **[#22](#22-pattern--the-engine-guards-against-states-the-content-design-makes-impossible)
in mirror image, and the root cause is the same one.**

| | Direction | Example |
|---|---|---|
| **#22** | The **engine** defends against states the **content** cannot produce | `tag` refuses a novel bacterium; no novel bacterium exists |
| **#23** | The **content** declares a pathogen the **engine** cannot produce | `Diphtheria toxin` has a family and a tropism; nothing mints it |

**One cause: nothing checks the two directions against each other.** The engine's beliefs about
what content is possible, and the content's beliefs about what the engine will ask for, are both
inferred and neither is written down. #22 said so about the first direction. This is the second,
and it was found the same way — by a consistency check run for a different reason.

### The measurement that surfaced it

```
FAMILY has 106 entries; DECK_MASTER has 97 cards.
10 FAMILY entries have no deck card.
```

Nine of the ten are legitimate — the engine mints them at runtime: `Tetanus toxin`,
`Cholera toxin`, `Clostridial toxin` (from `TOXIN_MAKERS`), `Malaria (blood)` (a bursting
liver stage), and `Shingles`, `Dengue (ADE)`, `Malaria (relapse)`,
`Tuberculosis (reactivated)`, `Pneumococcal pneumonia` (from rare events).

`Diphtheria toxin` is the tenth, and the only one with no producer.

**This is also why the `?? 'EXB'` fallback in `famOf` is NOT an instance of #22 and is being
kept.** A schema over `DECK_MASTER` cannot make that fallback dead, because nine of the disease
names the engine actually handles are not cards at all — and legacy's `EXB` answer for a wholly
unknown disease is pinned by `tests/equivalence/src/data.test.ts`. It is documented behaviour
for an unknown input, not a guard against an impossible one.

### Disposition

**Report only. Nothing changed.** Whether the row should be deleted, or Diphtheria should emit
a separate toxin the way Tetanus and Cholera do, is a design question for Kartik — and the
second reading is the interesting one, because diphtheria toxin genuinely *is* a separate
secreted protein and is what the antitoxin treats, which is exactly the lesson the TOX class
teaches elsewhere.

**Task C acceptance criterion:** C4's `(type, flag)` reachability report must name
`Diphtheria toxin` **without being told about it**. It is a known-answer test for the generator.
If the generator misses it, the generator is wrong and the rest of its output cannot be trusted.

---

## 24. A MEASURING INSTRUMENT that was wrong in a region nobody was looking at

Found at C1, by auditing a classifier after it drifted — not by anything failing.

This is a **distinct variant of [#22](#22-pattern--the-engine-guards-against-states-the-content-design-makes-impossible)**,
and the difference is what makes it worth its own entry.

| | What is wrong | Why nobody noticed |
|---|---|---|
| **#22** | A **guard in the product** that can never fire | The path is unreachable, so no test can exercise it |
| **#24** | A **rule in the measuring instrument** that is wrong | The inputs it is wrong about never arrive at the output |

#22 is untested code. **#24 is an untested *test*** — and that is harder, because nothing
prompts you to check an instrument that is reporting plausible numbers.

### What it was

`coverage-gate.ts` sorts uncovered arms into the lists each phase inherits.
`docs/COVERAGE_DEFERRED.md`'s Phase 3 section **is the multiplayer to-do Phase 3 starts from**.
The classifier ended with:

```ts
(a.short === 'actions.ts' && a.line >= 82 && a.line <= 165)
```

Line numbers. At C1 an import merge shifted `if (g.phase !== 'command')` from 165 to 169 and it
silently left the multiplayer bucket. That drift is what prompted the audit.

### What the audit found — the actual finding

Old and new rules compared on **all 1,526 arms**, not just the ones that reach the output:

```
uncovered arms      170
old -> multiplayer   15
new -> multiplayer   15      NO disagreement on any UNCOVERED arm
disagreements        13      EVERY ONE a COVERED arm
```

**The published list was never wrong. The rule that produced it was wrong about 13 arms the
entire time**, and would have misfiled every one of them the moment it became uncovered:

- `case 'draw':`
- `if (a.action === 'undo') return undo(g)`
- `if (g.phase === 'command' && UNDOABLE.has(a.action)) pushUndo(g)`
- `if (g.phase !== 'infection' || !g.drawn) return err('Draw first.')`

None is remotely multiplayer. They qualified for one reason: they sat between lines 82 and 165.
**Coverage was hiding the defect.** Being covered kept them out of the deferred list, so the
wrong classification never surfaced — the instrument was broken in exactly the region its output
never reached.

### Why this is the hard case

A wrong answer nobody can see is indistinguishable from a right answer until the conditions
change. Here the condition is *"one of those 13 arms stops being covered"* — which is an ordinary
thing to happen, and at that moment Phase 3 would silently inherit a to-do item that is not
theirs, with the gate still green and still self-policing about everything else.

The three defences this project already uses would each have missed it:

| Defence | Why it misses this |
|---|---|
| The equivalence corpus | Measures the engine. This is a defect in the *rig* |
| The gate's own self-policing | Checks that exclusions are still dead, not that classifications are right |
| A green test run | The classifier has no test; its output is a generated document |

### Disposition

**FIXED at C1.** The classifier keys on lexical containment in a `g.multiplayer` block, derived
from the AST on every run, plus a case-insensitive vocabulary test. It cannot drift with line
numbers because it no longer reads them.

**The transferable lesson, which is why this is recorded rather than just fixed:**

> When an instrument is found to be wrong, do not only fix the case that exposed it — **audit
> the region its output never reaches.** A rule that is wrong about inputs nobody currently
> looks at is wrong; it is merely not yet visible. Compare old and new over the FULL input set,
> not over the outputs that happened to differ.

Related: [#14](#14-the-three-worm-safeguards--all-verified-all-holding), where the worm safeguard
holds by *placement* rather than by intent — a property true for a reason nobody wrote down. The
classifier was the same shape: correct output for a reason that had nothing to do with the rule.

---

## 25. An arm assumed dead turned out to be live — exclusion lists decay in BOTH directions

Found at C4, by accident, which is the part worth keeping.

Every other instance in this file runs one way: **a guard that never fires**. #4, #13, #21 and the
three more in #22 are all code defending against a state the content cannot produce. This one runs
the other way — **a guard everyone assumed never fires, that does.**

### What happened

`coverage-gate.ts`'s rule A excludes an uncovered arm whose source line contains `??` or
`|| <literal>`, on the class argument that `noUncheckedIndexedAccess` forces a miss handler where
the surrounding guard has already established presence. At C4 the count fell:

```
excluded (rule A)   96 -> 95        exclusions total  112 -> 111 of 120
uncovered coverable  61 -> 60       construct.ts        8 -> 7
```

The arm that left is `construct.ts:306`, inside `forceInjectCard`:

```ts
const card = (g.deck || []).find((c) => c.dz === dz) ?? DECK_MASTER.find((c) => c.dz === dz);
```

**It is reachable, and by a narrow path nobody had tested.** `newGame` filters novel cards out of
the live deck entirely, so force-injecting `Pathogen X` misses `g.deck` and takes the fallback —
which is exactly what the rewritten `pathogen-x.test.ts` does to build a novel pathogen in play.
The arm had sat on the exclusion list not because it was dead but because **no test had ever
force-injected a card that `newGame` removes.**

### CORRECTION to commit `8c73717`

That commit's message says the arm was `famOf`'s `?? 'EXB'`, made measurable by splitting the
ternary. **That is wrong.** It was asserted from the arm counts without reading the diff.
`famOf`'s fallback was already covered before C4 — by `data.test.ts`'s unknown-disease case — and
the line-number change to `primitives.ts` in that diff is only my new comment shifting `organsFor`
from line 89 to 116. The real arm is the `construct.ts` one above. Recorded here rather than by
rewriting history, on the same rule [`DEVIATIONS.md`](DEVIATIONS.md) uses.

### Why this matters more than one arm

**Rule A is the weakest evidence in the gate, and it is weak in a specific way.** Its own header
says so — "CLASS ARGUMENT, not per-arm proof" — but the practical consequence had not been drawn:

| | Rule A | Rule B |
|---|---|---|
| Evidence | One argument covering a *class* of arms | A demonstration per arm, executable in `demonstrate-dead-arms.ts` |
| Self-policing | **None.** An arm is excluded because it is uncovered *today* | The gate FAILS if a demonstrated-dead arm becomes covered |
| Failure mode | An arm silently sits on the list because nobody wrote the test that reaches it | Caught on the next run |

Rule B's self-policing check exists precisely because "provably dead" can be wrong. Rule A has no
equivalent, and rule A is where 95 of the 111 exclusions live.

**The list is not a snapshot of dead code. It is a snapshot of code no current test reaches** —
and those are different claims. Rule A's wording invites reading it as the first when it only
supports the second.

### The proposal, for Shantanu to decide

Full re-testing is not mechanisable: proving an arm reachable means constructing an input, which
is the same work as writing the test. But **the churn is free to report**, because the previous
list is already committed:

> Before overwriting `COVERAGE_EXCLUSIONS.md`, the gate reads the existing file and prints every
> arm that WAS excluded and is now COVERED — "the class argument was wrong for these" — instead of
> letting the list silently shrink inside a generated-file diff nobody reads.

That converts this accident into a standing signal, costs one file read, and mirrors rule B's
self-policing at the only point where rule A can be cheaply falsified. It would have reported this
arm by name at C4 rather than leaving it to be noticed.

It does **not** solve the general problem — an arm nobody has yet reached still looks dead — and
saying so is the point: it makes the list honest about being a coverage snapshot rather than a
proof of death.

**Disposition: report only; the churn check is a decision, not a change made unilaterally.** The
gate is a measuring instrument, and [#24](#24-a-measuring-instrument-that-was-wrong-in-a-region-nobody-was-looking-at)
is what happens when one is changed without care.

---

## 26. `rulesVersion` is documented on every state and message, and is on neither

Found at Task D planning, by grepping to confirm a rule before relying on it.

[`CLAUDE.md`](../CLAUDE.md) states, under Conventions:

> Every game state and network message carries `rulesVersion`.

**Neither carries it.** `rulesVersion` appears in `packages/content` and nowhere else:

| Where it is | Where the claim says it is |
|---|---|
| `packages/content/src/rules/pack.json` — the pack stamp | `GameState` — **no such field** |
| `packages/content/src/schema.ts:318` — validated as a string | `packages/protocol` — **20 lines total, a scaffold** |
| `packages/content/src/load.ts:110` — re-exported as `RULES_VERSION` | |

`load.ts:110`'s own comment reads *"Every state and network message carries rulesVersion (BRIEF
§3, seam 7)"* — sitting directly above the one place that does carry it, describing two places
that do not.

**This is the ninth documented-but-unenforced claim in this project**, and the same shape as the
`engine`-imports-`content`-types-only rule corrected at C1: a sentence that reads as a
description of the code and is actually a description of an intention.

### Why it is recorded and not fixed

The claim becomes true and testable at the point where a state or a message can genuinely
disagree with the engine reading it — a saved game reloaded by a newer build, or a relay message
crossing between two clients on different versions. `packages/protocol` is a 20-line scaffold and
`packages/server` is empty; Phase 3 is where both become real. Stamping a field now would be a
constant compared against a constant, which is exactly the pattern #22 names and which
[`PHASE1_BRIEF.md`](PHASE1_BRIEF.md) §6 already declined once, deliberately, for the pack version
check.

**Disposition: report only, Shantanu's call, 12 Aug 2026.** Phase 3 owns it, alongside seam 7's
deferred pack check — they are the same decision arriving at the same moment. What must not
happen is the sentence staying in `CLAUDE.md` as though it described the code.

---

## 27. Antibodies exceed the per-family cap in ordinary legal play

[`PHASE1_BRIEF.md`](PHASE1_BRIEF.md) §7 lists, among the property-suite invariants:

> Antibodies never exceed the per-family cap

**Measured before writing it, and it is false.** 400 seeds × 3 difficulties, reference bot,
30 turns, checking all seven pools after every action against `capFam` at that moment:

```
games            1200
states checked   113,344
pool checks      793,408
over-cap states  12,803
games affected   288 / 1200        (training 89, normal 99, hard 100 of 400 each)
worst excess     3 over cap        e.g. ICB 5/2 on Training
cause            liver damage 12,803   capTurns 0   unexplained 0
over the UNDAMAGED cap for the difficulty: 0
```

The cause tally covers **all 12,803** over-cap states, not the retained samples — classifying
from the subset that reaches the report is [#24](#24-a-measuring-instrument-that-was-wrong-in-a-region-nobody-was-looking-at)'s
exact error.

### Why it happens, and why it is not a bug

`capFam` is **dynamic** (`queries.ts:208`). It returns 5 / 4 / 3 by difficulty, then clamps to 2
if the liver is damaged, and to 2 during `fx.capTurns`. Nothing reduces an existing store when
the liver takes damage. So a player who legally produced 5 ICB antibodies on Training, and whose
liver is then damaged by an arriving pathogen, holds 5 against a cap of 2 — without having done
anything the engine would refuse.

**The biology is right, and this is the part worth keeping.** A damaged liver cannot *synthesise*
antibody at the same rate; it does not destroy antibody already circulating. The engine models
exactly that:

| Mechanism | Effect on existing stores | Why |
|---|---|---|
| Liver damage → `capFam` clamps to 2 | **Left alone** | Reduced synthesis capacity. Circulating antibody persists |
| `antibodyShortage` crisis → `capTurns = 3` | **Clamped to 2** (`construct.ts:119`) | A shortage consumes what you have; that is what a shortage is |

Two different clamps because they are two different events. That distinction is defensible and
Kartik should know it is there — it is the kind of thing a judge asks about.

### The two invariants that ARE true, and replace the brief's one

Measured across the same 793,408 pool checks, **zero violations of either**:

1. **`ab[f]` never exceeds the difficulty's undamaged cap** — `AB_CAP_FAM_BY_DIFF[difficulty]`.
   The standing ceiling. Falsifiable by an affinity-maturation overshoot (`rateForFam` can exceed
   the rate ceiling on Training), by `passiveAntibodies` topping up past it, or by a future
   difficulty whose cap is read from the wrong table.
2. **`produce` never raises `ab[f]` above `capFam(g, f)` as measured at the moment of the write.**
   This is the real "cap is respected" claim — checked at the write rather than over the state,
   which is what makes it survive the cap moving underneath a legal store.

The brief's wording conflated the two, and asserting it as written would have gone red on 24% of
games. **Recorded because the near miss is the finding:** an invariant that looks obviously true,
is stated in the spec, and is false — caught only because the plan required measuring it before
writing it rather than writing it and weakening it when it went red.


---

## 28. The C5b shape again — a check that ran the wrong engine's machinery

Found at Task D, by a negative control that **would not fire**. Not by anything failing.

Three of the eight property invariants are about an engine's own machinery rather than about the
contents of a state: `undo-round-trip` (does `pushUndo` then `undo` restore?), `viewstate-round-trip`
(does the projection survive JSON?), and `production-respects-cap` (does `produce` clamp?).

All three called the **ported engine's** functions, from a module-level import:

```ts
const port = portNs as unknown as { pushUndo: ...; viewState: ...; capFam: ... };
// ...
port.pushUndo(g);
port.undo(g);
```

The runner, meanwhile, can be pointed at a different engine — that is how the wrong-engine negative
controls work. So when a deliberately-broken engine produced the states, **the invariant checked
them with a correct implementation** and reported nothing. A control designed to prove the check
could fail instead proved it could not.

### Why this is the same failure as C5b, not merely similar

| | Task C5b | This |
|---|---|---|
| The test | imported its own generator | imported its own engine |
| The import | regenerated the oracle before the check read it | supplied a *correct* implementation to judge a *broken* one |
| Visible at the import site? | No — `import { thing } from './generator.js'` looks inert | No — `port.pushUndo(g)` looks like exactly what it should be |
| Result | 19 green tests that could not fail | 3 invariants that could not fail against the case they existed for |

**One root cause: a module-level import silently substituted for the thing under test.** In both
cases the substitution is invisible where it happens and only shows up when something is
deliberately broken and the check stays quiet.

### The fix, and the line it draws

Invariants now receive a `Ctx` carrying **the engine that produced this state**. But not everything
moved: board geometry is still read from `@immunity-wars/content`, deliberately.

> An invariant that asks the engine under test for its own expected value is checking the engine
> against itself, and cannot fail.

That is the distinction the fix has to get right, and it is not "use the injected engine
everywhere". `pushUndo` is the engine's *behaviour* and must come from the engine under test.
`branchLen` is the *expected value* and must not.

**Disposition: FIXED at Task D.** The transferable part is that the C5b question — *what did an
import quietly substitute for the thing I meant to test?* — is now worth asking of every checker in
this repository, not only of generators with top-level side effects.

---

## 29. `g.free` — the Helper T-Cell's free actions — is never granted by anything

Found at Task E1, by the field-population census: a sweep of every `viewState` key asking which
generator ever puts a value in it. `free` was one of two that neither did.

The engine names the mechanic in its own comment (`v2_engine.js:612`):

```js
free:{},               // free actions granted by the Helper T-Cell this turn
```

**Nothing ever grants one.** There are exactly three writes to `g.free` in the engine, and none of
them is a grant:

| Where | What it does |
|---|---|
| `v2_engine.js:612` / `construct.ts:392` | initialises it to `{}` |
| `v2_engine.js:1591` / `spread.ts:812` | resets it to `{}` at the turn boundary |
| `v2_engine.js:857` / `ap.ts:41` | **decrements** `g.free[ck]` — inside the branch that requires it to already be `> 0` |

There is no `g.free[x] = n` anywhere. So `hasFree()` is permanently false, `spend()`'s free branch
is permanently dead, and `canAct()`'s second clause never changes an answer.

**Measured, not only read.** `free` was empty in **all 57,723 states** sampled at E1 — the
reference bot across 600 games, plus the property suite's generator, which reaches the 8 actions
the bot never emits. The reading and the measurement agree.

### This is the THIRD instance of the #4 pattern, and that is how it should be classified

Not "dead code". The pattern named at [#4](#4-the-antigenic-variation-mechanic-can-never-fire) is
**designed immunology that the code models and the game never demonstrates** — and #4 is the
finding this file calls its highest-value one.

| # | The mechanic | Why it never reaches the table |
|---|---|---|
| **4** | Antigenic variation — why sleeping sickness has no vaccine | The only `variant:true` card is a parasite, and `neutralise` rejects parasites two lines earlier |
| **23** | `Diphtheria toxin` as a separate secreted protein | Full `FAMILY` and `TROPISM` entries; nothing mints it |
| **29** | **Contact-dependent help — the Helper T-Cell granting a free action** | The pool is initialised, reset and decremented. Nothing ever grants |

Distinct from [#22](#22-pattern--the-engine-guards-against-states-the-content-design-makes-impossible),
whose six guards defend against states the content cannot produce. Those are *defensive breadth*
and are arguably correct as written. These three are *teaching content that does not run*.

### Note for Kartik

**The biology is right and the plumbing is incomplete** — which is the good version of this
problem, because the design work is already done.

Contact-dependent help is most of what CD4⁺ T-cells actually do. They are called helpers because
they license other cells rather than kill anything themselves:

- **Licensing a macrophage** to destroy what it has already eaten. A macrophage can engulf
  *Mycobacterium tuberculosis* and still fail to kill it; it takes a helper's signal (IFN-γ) to
  finish the job. That is why TB reactivates when CD4⁺ counts fall.
- **Giving a B-cell permission to class-switch** — to stop making the first, rough antibody and
  start making the right one for the job.

Both are "you may now act", which is exactly what a **free action** is in game terms. The engine
already has the slot, wired through `spend`, `hasFree`, `canAct`, the undo snapshot and
`viewState`. Nothing grants one.

The Helper is not inert — `helperLicensed()` is live and gates antibody production, so one half of
contact-dependent help is modelled. What is missing is the *free action* half the comment names.

**Disposition: report only, nothing changed. Design question for Kartik**, and an unusually
tractable one: whether the Helper should grant a free action, to which cell, and at what range.
Related: [#8](#8-seven-flags-entries-are-never-read) and [#11](#11-assorted-dead-code) —
`g.antibodies`, the other field the census found empty, is already recorded there.

**Added 30 September 2026 (#99): if the answer is ever yes, the points check must change with it.**
It asks whether the cell an action *names* holds a free action, and several actions charge a
different cell, so a free action on one cell would pay for another cell's action and never be spent.

**Ruled 5 September 2026 (Kartik), and not recorded here until 30 September:** the slot is REMOVED,
and free actions are not being added (*"the rebalancing is not worth it"*), queued as Q2 in
[`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md) with every one of the Helper's effects enumerated
and none using it. *Corrected 30 September 2026, writing the Phase 3 closeout:* the note above treated
this as an open question, because this entry never said it had been answered. It stands only if that
ruling is ever reversed; #99 ends when Q2 lands, with the slot.

**CLOSED 30 September 2026 by queue Q2** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.2): the slot, `hasFree`,
`spend`'s free branch and the `free` view key are gone, and the undo snapshots lost the field with
them. The check Kartik made it conditional on held: none of the Helper's effects used it (the
enumeration in [`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), Q2), and the corpus holds every
one to the original. A save from before the queue carries forward, the field dropped on load.
Control `queue-q2-no-free-actions`. #99 closed with it.

---

## 30. #24 again — the coverage gate files a NON-multiplayer arm into Phase 3, by a whole-FILE rule

Found while checking whether [#29](#29-gfree--the-helper-t-cells-free-actions--is-never-granted-by-anything)
was already known. It is, sort of, and that is the problem.

`ap.ts:40` — the dead free-action branch — **is** on the gate's uncovered list. It is filed under
`docs/COVERAGE_DEFERRED.md`'s **Phase 3 — multiplayer** section, whose header reads:

> The equivalence corpus is single-player by scope, so the allocation phase and the per-player AP
> plumbing are barely exercised. **Phase 3 builds the new relay and must cover these.**

**Phase 3 cannot cover it.** The arm is uncovered because nothing grants a free action at any
player count, and no relay changes that. Phase 3 inherits a task it has no way to discharge, and
the one arm in that file recording a dead *game mechanic* is disguised as routine plumbing.

### The cause, and why this is #24 rather than merely similar

`coverage-gate.ts`:

```ts
const isMultiplayer = (a: Arm): boolean =>
  a.short === 'ap.ts' ||                 // <- this
  MP_VOCAB.test(a.text) ||
  regionsFor(a.file).some((r) => a.line >= r.from && a.line <= r.to);
```

justified by the comment directly above it:

> `ap.ts` is multiplayer wholesale — it is the per-player AP budget and nothing else.

**That sentence is false.** `ap.ts` also holds `spend()` and `hasFree()`, which are the Helper
T-Cell's free-action pool and have nothing to do with multiplayer.

Verified that the blanket clause is the *only* thing filing this arm: its source text contains no
`MP_VOCAB` term, and the AST scan matches `if (g.multiplayer)` blocks — the guard here is
`if (!g.multiplayer)`, which it correctly does not match. Delete the file clause and the arm moves
to the honest-remaining-gap bucket, where it belongs.

| | [#24](#24-a-measuring-instrument-that-was-wrong-in-a-region-nobody-was-looking-at) | This |
|---|---|---|
| The wrong rule | `a.short === 'actions.ts' && a.line >= 82 && a.line <= 165` | `a.short === 'ap.ts'` |
| Classifies by | position within a file | **which file it is in** |
| Status | Fixed at C1 | **not fixed** |

**C1's audit could not have caught it.** That audit compared the old and new rules across all
1,526 arms — but *both* rules contained the `a.short === 'ap.ts'` clause, so it sat in the shared
part of the comparison. #24's transferable lesson was to audit the region an instrument's output
never reaches; the blind spot this time is the region where two versions of the rule **agree**. A
diff cannot see a defect both sides share — the same thing the equivalence corpus is blind to, one
level up.

### Disposition — **FIXED**, on Shantanu's call, 12 Aug 2026

Reported first rather than fixed unilaterally, because #24 closes with "the gate is a measuring
instrument, and #24 is what happens when one is changed without care". Shantanu's ruling: leaving
it means Phase 3 inherits a list saying a dead mechanic is their job, which is worse. Fixed in its
own commit, with the churn reported.

**What the file rule was hiding: exactly one arm.** The lists were regenerated from a clean
coverage run before and after, and the whole diff is:

```
Phase 3 — multiplayer      9 -> 8 arms      ap.ts:40 leaves
Uncategorised, still open 42 -> 43 arms     ap.ts:40 arrives
```

`ap.ts:29` and `ap.ts:53` stayed in Phase 3, correctly. That was worth checking rather than
assuming: **deleting the file rule alone would have misfiled `ap.ts:29` the other way.** V8
attributes the else-arm of `if (!g.multiplayer) { …; return }` to the guard's closing brace, and
that arm genuinely is the multiplayer path — but its source text is `}`, which matches no
vocabulary and sits inside no `if (g.multiplayer)` block. Removing one positional rule by relying
on another would have been no improvement.

So the fix is two changes, not one:

| | |
|---|---|
| **Removed** | `a.short === 'ap.ts'` — classification by which file an arm is in |
| **Added** | AST clause: an arm after a **terminating** `if (!g.multiplayer) { … return }`, within the same function, is multiplayer. Everything past such a guard is reachable only when `g.multiplayer` is true |

**Demonstrated, not asserted.** With the new clause disabled, `ap.ts:29` drops out of Phase 3 into
Uncategorised — so the clause is load-bearing rather than decorative.

### Still open, and it is #24's original gap

**The classifier has no test.** #24 said so — "the classifier has no test; its output is a
generated document" — and that is still true after this fix. Both #24 and #30 were found by
someone reading the rule for an unrelated reason, which is not a mechanism. A unit test over
`multiplayerRegions` with known inputs would catch a third recurrence; extracting it from a script
that reads coverage and writes docs on import is a refactor of an instrument, and that is a
deliberate act too. **Flagged, not built.**

---

## 31. `endCommand` returns a BURST of full states, not one

Found at Task E planning, reading `resolveSpread` to establish what a relay would actually send.

`PHASE1_BRIEF.md` §5 asked for `JSON.stringify(viewState(g)).length` on one mid-game state, to
decide whether a Phase 3 relay can broadcast full state or must send deltas. **That measures one
frame of a burst.**

`resolveSpread` has **20 `snap()` sites**, each pushing a frame that carries a complete
`viewState(g)`, and `applyAction` returns the array (`actions.ts:170`):

```ts
return { ok: true, frames: resolveSpread(g) };
```

The frames are not redundant — they are the spread animated step by step, which is how a UI shows
the player what happened during the infection phase. So the realistic per-turn broadcast is
`frames.length × stateSize`.

**Measured at E1**, reference bot v1, 200 seeds × 3 difficulties, 7,071 bursts:

| | frames/burst (mean · p90 · max) | burst gzip (p50 · p99 · max) |
|---|---|---|
| Training | 3.9 · 5 · 8 | 2.2 · 3.5 · 4.0 KiB |
| Normal | 5.1 · 7 · 9 | 2.7 · 4.4 · 5.2 KiB |
| Hard | 5.7 · 8 · 10 | 3.0 · **20.1** · **25.6** KiB |

**The tail lives in the burst, not in the state.** A single Hard state is 2.0 KiB gzipped at the
median and 3.4 KiB at its largest; a Hard *burst* reaches 25.6 KiB. Sizing a protocol from the
single-state figure understates the worst case by roughly 8×.

**Disposition:** nothing changed — this is a measurement, and the frames are behaviour the port
preserves exactly. `PHASE1_BRIEF.md` §5 is corrected to specify both numbers. Whether Phase 3
forwards every frame, or sends one state plus a replayable dice log, is a protocol decision this
now informs rather than guesses.

---

## 32. A control that fires is not enough — measure how strongly, against what

Found at Task E0a, and recorded because it strengthens the rule this project relies on most.

The standing rule was *"a check that has never failed is not known to work."* E0a's first negative
control satisfied it: the bot-fidelity comparison was made to fail against a deliberately mutated
bot, and it failed. **It failed on 1 game in 150.** Nothing in the green pass said so.

Changing the question from *can it fire* to *how strongly, against what* produced a table instead
of a boolean, at 50 seeds × 3 difficulties:

```
  0/150  (  0.0%)  unmutated legacy                         <- baseline
144/150  ( 96.0%)  threats sorted FURTHEST-first
 50/150  ( 33.3%)  memoryKill step removed
 44/150  ( 29.3%)  NK step removed
  1/150  (  0.7%)  vaccinate 2 AP instead of 1              <- the sensitivity FLOOR
  0/150  (  0.0%)  NET check: invadersWith -> netTargets    <- DEMONSTRATED BLIND SPOT
```

The table says what no pass/fail could: the comparator is strong against changes to *what the bot
does* and weak against changes to *how much AP it spends*, because it compares outcomes rather than
behaviour. **That is what forced E0a's published claim down to the smaller true one** — agreement
on outcomes across 3,000 games, not identity of the two procedures.

> **A mutation caught in 1 game of 150 is a lucky pass wearing a working control's clothes.
> Report the sensitivity floor alongside any claim the control supports.**

It composes with Task D's rule rather than replacing it. The four-kinds rule stops you writing a
control that **cannot** fire; this one stops you trusting a control that **barely** does. From the
outside both failures look identical: a green test and a claim nobody has falsified.

**Disposition:** rule added to `tests/property/README.md` beside the four-kinds table, where the
negative-control rule lives, and cross-referenced from `tests/balance/README.md`, which holds the
table and the blind-spot row.

---

## 33. Linearly-spaced seeds are not independent samples

Found at E2, by the two-arm reproducibility check in `metrics-run.ts` — a check written for exactly
this and firing the first time it ran at full size.

The balance harness seeded game `i` with `0x51de + i * 7919`. `installRng` uses **mulberry32,
whose entire state is the seed**, so seeds drawn from an arithmetic sequence produce correlated
streams. Games that look like independent samples are not.

**Measured**, Normal, 20 × 100 games, one arm against a disjoint second arm:

| seed schedule | sd/batch (`avgTurnsSurvived`) | worst \|arm B − arm A\| |
|---|---|---|
| `0x51de + i * 7919` | 0.4105 | **4.3 sd — outside the band** |
| `splitmix32(i)` | 0.2499 | 1.7 sd |

**Two harms, pointing opposite ways.** The batch spread was *inflated* by 64%, so bands built from
it looked reassuringly wide — while two disjoint seed blocks disagreed by more than three standard
errors, so the bands did not reproduce and could not have been gated on. A gate built on them
would have failed builds on seeds.

### What it does and does not touch

| | Affected? | Why |
|---|---|---|
| E0a bot fidelity | **No** | PAIRED — both arms on identical seeds, so the correlation is on both sides and cancels. Re-run on the new schedule: still 3,000/3,000 identical |
| Every negative control | **No** | Same reason: base engine and mutant run the same seeds |
| E1 state size | **No, measured** | Re-run on the new schedule; censoring 51.9/31.8/19.4% vs 51.9/32.4/19.2%, largest state 57.1 vs 57.0 KiB, churn 44.7/46.4/48.8% vs 45.3/46.2/48.6%. Nothing moved |
| **E2 bands** | **Yes** | Unpaired by construction — the whole point is comparing a fresh run against a stored band |

**Disposition: FIXED at E2.** `seedAt` is splitmix32; provenance records the schedule by name, so
a future run cannot silently use a different one and compare against these bands.

**The transferable part:** *"deterministic and reproducible" is not the same as "independent".* The
old schedule was both deterministic and reproducible, and every figure derived from it was exactly
repeatable — and the band it produced was still wrong. Nothing about a green, reproducible run
would ever have said so. It took a check that deliberately compared two independent samples.

---

## 34. The metric-panel design proposed in this file does not work, measured three ways

The recommendation in [§ "Task E metrics"](#task-e-metrics--what-a-build-gate-can-actually-be-built-on)
was written from variance data, before anything was built on it. Implemented at E2 and then made
to face known engine changes, all three of its parts turned out to need correcting. Recorded in
full because the panel is what CI will gate on, and because two of the corrections were found only
by a control aimed at a change whose answer was already known.

### 34.1 "±3 sd of a 100-game batch" detects nothing

| arms of 20 × 100 = 2,000 games | ±3 sd of one batch | calibrated band |
|---|---|---|
| AP −1 per turn, Normal | 0 of 4 | 1 of 4 |
| AP −1 per turn, Hard | 1 of 4 | 2 of 4 |
| brain integrity 2 → 1, Normal | 0 of 4 | 3 of 4 |
| brain integrity 2 → 1, Hard | 0 of 4 | 3 of 4 |

The sd across batches measures how much **one** batch of 100 games bounces. CI does not run one
batch; it runs the suite. Judging a 2,000-game aggregate by a one-batch band throws away the √20
the aggregate earned. **A gate that cannot notice a 20% cut to the game's central resource is a
gate incapable of failing usefully** — the same objection §1 raises against win rate, which is
what this panel exists to replace.

### 34.2 The band's width must be MEASURED, not derived

`sd(batch)/√batches` assumes batches are independent samples of the arm mean. Checked against 8
independent arms of 2,000 games:

| metric, Normal | true sd(arm) | derived sd/√20 | ratio |
|---|---|---|---|
| `avgTurnsSurvived` | 0.0952 | 0.0632 | **1.51×** |
| `trunkKillPct` | 0.0015 | 0.0013 | 1.16× |
| `avgAntibodiesMade` | 0.1028 | 0.1120 | 0.92× |
| `avgOrgansDamaged` | 0.0232 | 0.0218 | 1.07× |

A band 1.5× too narrow fails builds on seeds. The panel now calibrates from K independent arms and
the shipped bands carry `arms` in their provenance; a run of fewer than three arms is rejected as
not a null distribution at all.

### 34.3 "Two or more breach" misses a change that moves one metric very loudly

With a calibrated null, removing an Action Point per turn on Normal moves **one** metric — by
**14σ**. Under 2-of-4 alone, that build passes. So the rule gained a second arm:

> **FAIL when two or more metrics are past ±3σ, OR when any one is past ±6σ.**

| change | breaches @3σ | loudest | verdict |
|---|---|---|---|
| AP −1, Normal | 1 | 14.1σ | **FAIL** (6σ arm) |
| AP −1, Hard | 2 | 38.0σ | **FAIL** |
| brain integrity 2 → 1, Normal | 3 | 4.8σ | **FAIL** |
| brain integrity 2 → 1, Hard | 3 | 5.8σ | **FAIL** |
| brain `branch:3 → 4` | 1 | 3.2σ | pass — the blind spot |

3σ on a single metric is ~0.3% per metric per run, which is a coin-flip CI gate; 6σ is not.

### 34.4 ⚠️ And #17's blind spot is narrower than #17 states

[#17](#17-the-brain-lane-change-restored-one-turn-of-slack--and-no-aggregate-metric-could-see-it)
says of brain `branch:3 → 4`: *"no metric moved beyond 2 standard deviations at any difficulty."*
That was measured at 10 × 100 = 1,000 games against a null estimated from batch spread.

**At 2,000 games with a calibrated null, `avgTurnsSurvived` moves +3.2σ on both Normal and Hard.**

What survives is the **gate-level** claim, and only that: the panel does not FAIL, because one
metric under 6σ is not a failure. "No metric moved" is no longer the right sentence.

This is why `metrics-control.test.ts` asserts `failed === false` and not `breaches.length === 0`.
The stronger assertion would have gone red at the shipped sample size, and the temptation would
then have been to shrink the sample until the test passed — fitting the measurement to the claim.

**The honest statement, for anything downstream including the grant write-up:** the panel does not
fail on `branch:3 → 4`, and it is not blind to it either. It is a coarse net that this change slips
through, which is exactly what #17 says a metric panel is for and against.

**Disposition: CORRECTED at E2.** The § "Task E metrics" recommendation carries a pointer here.
Nothing about the engine changed; what changed is the instrument built on top of it.

---

## 35. A measured `sd(arm)` can sit below the floor sampling theory allows — the 8-arm bands did, at 0.72×

**Found at Task F0**, while checking whether recalibrating from 8 arms to 24 had made the metric
panel safe to gate a merge on. It had not, and more arms was never going to be the fix.

### 35.1 The floor

An arm mean is the mean of `batches × gamesPerBatch` per-game values at **equal** batch sizes, so
it is exactly the mean of `perArm` games. If those games are independent then

> **sd(arm) = sd(one game) / √perArm**, exactly.

That is the variance of a mean. It is not an approximation, not an assumption about normality, and
not a quantity a larger calibration can move. Arm means cannot be more stable than that.

> **So a measured `sd(arm)` below this floor is PROOF the calibration under-sampled.** Not
> evidence — proof. It asserts that a mean of N independent draws varies less than N independent
> draws allow.

### 35.2 What the shipped bands were doing

Measured on legacy at the shipped arm shape (20 × 100), floors from 3,000–4,000 fresh games on a
disjoint seed block:

| | 8-arm band | ratio to floor | 24-arm band | ratio to floor | floor |
|---|---|---|---|---|---|
| normal `avgTurnsSurvived` | 0.0496 | **0.72×** | 0.0643 | 0.93× | 0.0689 |
| normal `avgAntibodiesMade` | 0.0775 | **0.74×** | 0.0924 | 0.88× | 0.1050 |
| hard `avgTurnsSurvived` | 0.0379 | **0.74×** | 0.0420 | 0.82× | 0.0511 |
| hard `avgOrgansDamaged` | 0.0169 | **0.67×** | 0.0198 | 0.78× | 0.0253 |

Seven of nine floorable bands sat below their floor at 24 arms; all four sampled above sat well
below it at 8.

**This is the whole explanation of the false-positive risk** recorded at
[`TASK_E_CLOSEOUT.md`](TASK_E_CLOSEOUT.md) §10.4. An unchanged Normal engine came back at 2.6σ and
2.7σ not because of an unlucky arm but because the divisor was ~28% too small. Every σ the panel
printed was inflated by 1/ratio.

### 35.3 Why 8 → 24 arms moved the problem instead of fixing it

More arms sharpens the *estimate* of a spread; it cannot reveal spread the sample never contained.
Going to 24 arms moved Normal from 0.72× to ~0.90× of the floor — a real improvement — and the
near-miss relocated to **Training**, whose `avgAntibodiesMade` came out at 0.83×. Across 51 unseen
arm-checks on an unchanged engine, three single-metric 3σ breaches appeared in 204 draws (1.47%
against the 0.27% normal theory predicts). Under floored bands two of the three fall below 3σ.

### 35.4 Why `trunkKillPct` is excluded, and why that matters

The √N argument holds for a metric that is the **mean of a per-game value** and for nothing else.
`trunkKillPct` is `sum(trunk) / sum(trunk + branch)` over the batch — a ratio of two sums, not a
sample mean — so it has no such floor and keeps its measured sd.

Giving it one would have been easy, would have looked more consistent, and would have been a
number that looks rigorous and is not. That is the failure mode this document is mostly a list of.

### 35.5 What applying the floor costs

Measured at the shipped arm shape, on both difficulties, against the E2 controls: **nothing.**

| control | measured bands | floored bands |
|---|---|---|
| AP −1, Normal *(must FAIL)* | 2 breaches / 17.9σ / FAIL | 2 / 13.2σ / **FAIL** |
| brain 2→1, Normal *(must FAIL)* | 3 / 13.0σ / FAIL | 3 / 9.3σ / **FAIL** |
| brain 3→4, Normal *(must PASS)* | 1 breach / 3.3σ / pass | **0** / 2.4σ / pass |
| AP −1, Hard *(must FAIL)* | 4 / 37.0σ / FAIL | 2 / 31.7σ / **FAIL** |
| brain 2→1, Hard *(must FAIL)* | 3 / 9.1σ / FAIL | 3 / 6.8σ / **FAIL** |
| brain 3→4, Hard *(must PASS)* | 1 / 3.6σ / pass | **0** / 2.7σ / pass |

The demonstrated blind spot becomes *more* robustly blind, which is the correct direction for a
case pinned as *should not fail*.

**This table had to be measured at the shipped scale.** The same comparison at the E2 controls' own
4 arms × 400 games says AP −1 flips FAIL → pass, and on that basis the fix would have been
abandoned. See `tests/property/README.md`, the scale rule.

### 35.6 Why no instrument here could have caught this

Every check the panel had compared the band against **another measurement of the same kind** — more
arms, a held-out arm, a different seed block. All of those share the sampling defect, and
[#30's rule](#30-24-again--the-coverage-gate-files-a-non-multiplayer-arm-into-phase-3-by-a-whole-file-rule)
applies exactly: *a diff cannot see a defect both sides share.* The floor is the first check here
that comes from a different direction — closed-form theory rather than a second sample.

### 35.7 What it changed on the shipped bands

8 of 12 bands were widened. Re-probing with 24 unseen arms (48,000 games) of the unchanged engine:

| | before flooring | after flooring |
|---|---|---|
| arms that would have failed | 0 / 24 | **0 / 24** |
| single-metric 3σ breaches | 2 | **0** |
| worst excursion (training) | 3.24σ | **2.65σ** |

**The rule-level verdict did not change, and that is the honest headline.** The gate was not
failing builds before; what changed is the margin. A gate whose worst unchanged-engine arm sits at
3.24σ against a 3σ line is one unlucky seed block away from a red build for no reason. At 2.65σ it
is not. The floor bought headroom, not a fixed failure.

**Disposition: FIXED at F0.** `bandOf` takes `max(sdMeasured, sdFloor)`; both numbers and the
floor's provenance are recorded in `bands.json`; `metrics-run.ts` prints the ratio every run as a
standing sanity check; `src/floor.test.ts` pins both directions, including that the per-game value
behind each floor is the one `metricsOfBatch` averages — without which a metric redefined in one
place and not the other would compute the floor from a different quantity than the band it widens.
Technique written up in `tests/balance/README.md`.

---

## 36. The port and legacy agree to four decimal places on aggregate metrics — corroboration nobody was looking for

**Found at Task F0, incidentally, and recorded because of how it was found.**

While measuring whether floor-widening costs detection, the comparison needed a legacy-run baseline
at the shipped arm shape, so it calibrated 8 arms × 20 × 100 on `loadLegacy()` from seed index 0 —
the same arm shape, arm count and seed block the original 8-arm bands used, except those were
calibrated on the **ported** engine.

The two agree to every digit either instrument printed — four decimal places. That is the
precision of the comparison, not a claim of bit-identity:

| metric | 8-arm bands (port) | F0's 8 arms (legacy) |
|---|---|---|
| normal `avgTurnsSurvived` | 0.0496 | 0.0496 |
| normal `avgAntibodiesMade` | 0.0775 | 0.0775 |
| normal `avgOrgansDamaged` | 0.0259 | 0.0259 |
| hard `avgTurnsSurvived` | 0.0379 | 0.0379 |

**Why this is worth keeping.** Task B's equivalence claim rests on the corpus: 6,000 recorded games
diffed state-for-state. That is a purpose-built instrument, and a purpose-built instrument is
exactly the kind that can be wrong in a way its own author cannot see — this document records
several. Here the agreement fell out of an instrument built for something else entirely, at a
different level of abstraction (aggregate statistics over 16,000 games, not per-action state), with
nobody checking for it and nothing riding on the answer.

**Corroboration nobody was seeking is the strongest kind**, because no design decision was made in
order to produce it. If the equivalence claim is ever questioned — by a reviewer, a funder, or a
future contributor who does not trust the corpus — this is independent support that does not route
through `rig.ts`, `normalise()`, or any of the machinery Task B built to make the claim.

**It does not replace the corpus.** Aggregate agreement over four statistics is far weaker than
state-for-state agreement, and two engines could in principle agree on these means while differing
somewhere the means average over. The claim here is narrow: a second, unrelated instrument had a
chance to disagree and did not.

**Disposition: NOT AN ISSUE.** Recorded as supporting evidence.

---

## 37. An inventory can be wrong by OMISSION, not only by overclaim — and only asserting both directions catches it

**Found at Task F1**, building the suite manifest against
[`PHASE1_BRIEF.md`](PHASE1_BRIEF.md) §7's seven-row table.

Every previous instance of this pattern in this document is documentation claiming **more** than
exists: a CI rule nobody wrote (#9 at C1), a balance harness that was never built (#6, corrected at
Task E), `rulesVersion` on states and messages that carry neither (#26), a coverage-gate exclusion
that was not dead (#25). The response each time was the same — make it true or make it accurate.

**§7 is the first that is also wrong the other way.** It lists seven suites. Four exist. The other
three are cross-cutting properties and one, `unit`, does not exist at all. That much is an ordinary
overclaim. The new part:

> **The equivalence corpus appears in no row of §7.** The largest test asset in this repository —
> 315 assertions, 2,000 nightly games, the instrument Task B was measured against — is absent from
> the table that purports to list the test suites.

An inventory can be false by listing what is not there **and** by omitting what is. The two failure
modes look nothing alike from inside: an overclaim is found the moment someone tries to run the
thing, while an omission is invisible forever, because nothing ever fails on account of a row that
was never written.

### 37.1 The check that catches it

`tests/manifest/manifest.test.ts` asserts both directions, and the second is the one that would
otherwise have been skipped:

- every §7 row is accounted for **exactly once** — as a suite, or explicitly as cross-cutting or
  absent. This catches the overclaim.
- at least one suite on disk has `briefSuite: null` — it realises **no** §7 row. This catches the
  omission, and it is asserted by name (`equivalence-corpus`) so that quietly mapping the corpus
  onto some row to tidy the file would go red.

The first version of the manifest did map the corpus to `unit`, which read plausibly and was wrong:
an agreement oracle against a legacy implementation is not a suite of isolated unit tests. The
"exactly once" assertion caught it, because `unit` was then accounted for twice — once as the
corpus and once as the row recording that no unit suite exists.

**The general form, and the reason this is filed rather than fixed silently:**

> **An inventory is two claims, not one: that everything listed exists, and that everything existing
> is listed. A check that only tests the first will pass forever on an inventory missing its largest
> entry.**

**Disposition: FIXED at F1.** Both directions asserted; `docs/PHASE1_BRIEF.md` §7 carries a pointer
to `tests/suites.json` as the reconciliation of record.

---

## 38. Two instruments, each correct, that together produced a permanently-red dashboard row

**Found by the first real nightly run, 19 Aug 2026.** The published page read INCOMPLETE with
`balance-panel` and `content-schema` showing NO RESULT. Nothing was broken.

- The **dashboard** renders one row per manifest suite, and a suite with no result renders RED
  rather than being omitted — because a suite that silently stopped running must look worse than
  one that failed. Correct, and working exactly as designed.
- The **nightly matrix** is derived from the manifest, and runs the suites that declare a nightly
  tier. `balance-panel` and `content-schema` declared per-push tiers only, so the matrix held two
  jobs instead of four. Also correct.

Each rule is right. **The conjunction is a row that can never go green**, no matter how often the
suite passes per-push, because the job that builds the page never sees its result.

> **A defect can live in the RELATIONSHIP between two correct components, and be invisible in
> both.** Neither the dashboard tests nor the matrix tests could have caught this: each verified
> its own half against its own spec, and each half was right.

### 38.1 Why the diagnosis mattered more than the fix

The two candidate explanations demanded opposite responses:

| if | then |
|---|---|
| the job ran and failed to publish its result | fix the artifact plumbing |
| the job never ran | fix the tier declarations |

Guessing would have produced a plausible change to the wrong component. The nightly matrix,
printed directly, settled it in one command: two jobs, not four. **The artifact names the run
produced — `nightly-results-full-corpus` and `nightly-results-test-property`, and no others —
were the same evidence from the other end.**

### 38.2 The fix, and the invariant

`balance-panel` and `content-schema` gained nightly tiers. That fixes today. The class is closed by
an assertion in `tests/manifest/manifest.test.ts`: **every suite must declare a nightly tier**,
because the nightly is what publishes the page. A suite added later with a per-push tier alone
would otherwise reintroduce the same permanently-red row, and the symptom — a broken-looking
dashboard — points at the wrong component.

### 38.3 A second defect, found while verifying the first

Simulating the nightly end-to-end surfaced something the run itself could not have shown:
**`${{ matrix.scale }}` was empty in every result file the workflows wrote.** The GROUPED matrix
carries `id`, `command`, `suiteIds`, `resultFiles`, `approxSeconds` and `blocking` — not `scale`,
which only the ungrouped entries have. Every result the first nightly published had `"detail": ""`.

Nothing failed. The rows simply rendered blank, which is the quiet kind of wrong: a green run, a
published page, and a field silently empty.

The same step also hand-assembled JSON with `printf` and no escaping. Since `build.ts` treats an
unparseable result as MISSING, a single quotation mark in a manifest scale would have turned a
passing suite red with no explanation anywhere in the logs.

Both are now `tools/ci/record-result.ts`, tested over the real manifest — including a control that
puts quotes, backslashes and a newline in a scale and requires the record to survive a JSON
round-trip. It is the aggregate gate's lesson a second time: **logic that lives in YAML cannot be
falsified.** A `printf` inside a workflow step runs only in CI, and both of its defects were
invisible in a green run.

**Disposition: FIXED.** Tier declarations corrected, the invariant asserted with a control in
`tests/manifest/controls.ts`, result writing moved into a tested script, and `results/`, `site/`
and `history/` added to `.gitignore` — CI writes them into the working tree and untracked is one
careless `git add -A` from committed.


---

## 39. Task B proved the 67-export contract; the 67-export contract is not the surface `v2_ui.html` uses

**Found at Task G step 1, 18 Aug 2026**, measuring the seam before writing any shim —
[`TASK_G_PLAN.md`](TASK_G_PLAN.md) §3 step 1 requires exactly that, and this is why.

[`PHASE1_BRIEF.md`](PHASE1_BRIEF.md) §5 names the port's contract precisely:

> The public API is the contract: **67 exports at `v2_engine.js:1767`**

That is a true statement about `module.exports`. It is not a true statement about what the UI
reads, and the difference is structural rather than an oversight by anyone.

**The harness does not `import` the engine — it injects it.** `v2_ui.html` carries a literal
engine marker, and `tools/legacy/spectator_build.js` shows the contract it was built for: read the
engine file, strip `module.exports`, substitute the source at the marker. The engine therefore
arrives as a **classic script**, and every top-level `const`, `let` and `function` in it becomes a
global. `module.exports` is not consulted at all in a browser.

Measured with the TypeScript compiler API rather than assumed — every identifier the board script
reads but never declares in any enclosing scope:

| | |
|---|---|
| legacy `module.exports` | **67** names — the documented contract |
| legacy top-level declarations | **153** names — what injection actually exposes |
| port `index.ts` exports | 94 names |
| board-script free identifiers | 68 (53 after browser globals) |
| of which the engine declares | 49 → **44 covered by the port, 5 missing** |

The five: `LYMPH_STEP`, `ROUTE_KEYS`, `SNIPE_RANGE`, `SNIPE_RANGE_BY_DIFF`, `SPEED`.

**None of the five is among legacy's 67.** They are engine internals that were never part of the
public API, and the UI has been reading them for as long as it has existed, because injection made
them reachable.

### 39.1 Why nothing before now had reason to notice

The equivalence corpus drives the engine **directly, through its exports**. It never loads
`v2_ui.html`. So every instrument in this repository has been measuring the 67-name surface, and
measuring it correctly — while the surface the game is actually played through is 153 names wide.
No check was wrong. The checks were aimed at a smaller target than the one that matters here, and
nothing in Phase 1 had cause to aim differently until a browser was in the loop.

Publishing legacy's 67 exports was **necessary and not sufficient** for this harness.

### 39.2 Why this is an argument FOR Task G, not a complication of it

The obvious reading is that G has found a gap. The useful reading is the opposite:

> **The harness exercises a wider surface than the corpus ever did.** It is the first thing in
> Phase 1 to touch the seam the game is actually played through.

Left undiscovered, this would have surfaced in Phase 2 as five `ReferenceError`s inside a new React
UI — mystifying, because the port publishes a contract that was proved green, and the missing names
appear nowhere in that contract to be looked for. A whole class of "the port is broken" debugging
is avoided by finding it here, in a rename layer, with the legacy UI to compare against.

This is the same shape as the negative-control rule in [`CLAUDE.md`](../CLAUDE.md): the value is in
the *class* of error caught, not the five names.

### 39.3 Disposition — five renames, nothing added to `packages/engine`

All five are already exported from `packages/content/src/index.ts`. The shim imports them from
content, so:

- **no logic moves out of `packages/engine`** — the thing `TASK_G_PLAN.md` step 1 exists to catch;
- **nothing is added to the engine's public API**, which stays exactly where Task B fixed it;
- the shim stays what it is meant to be, a rename layer.

That they are all content tables is the reason step 1 came in at a day rather than a week. It was
not guaranteed and it was checked, not hoped for.

### 39.4 The method's own blind spot, checked rather than assumed

Free-identifier collection filters browser globals with an allowlist. **An engine name colliding
with a browser global would have been silently filtered and never reported as missing.** Measured:
the intersection of the engine's 153 declarations with the browser-global allowlist is **empty**,
so nothing was masked. Recorded because an unmeasured filter is exactly the shape of #24 — an
instrument wrong in the region nobody was looking at.

Three residual names, confirmed benign: `ART` arrives from the art marker; `innerWidth` and
`innerHeight` are browser globals; `mbPickTarget` is guarded by a `typeof` check, so it is a soft
optional from the mobile build rather than a dangling reference.

**Disposition: MEASURED and RESOLVED at G step 1.** The measurement script is
`tools/legacy-harness/seam.ts`, a workspace member so it is typechecked and linted like every other
instrument here. No engine change. The five names are supplied by the shim from `packages/content`.

---

## 40. The engine is not deterministic given `(state, action)` — and that removes an option Phase 3 might assume it has

**Found at Phase 2 planning, 18 Aug 2026**, assessing what seam 1's interface has to be.

`applyAction(g, a)` is not a pure function of its arguments. The engine calls **global
`Math.random()`** directly, and there is no injection point anywhere in its public surface:

| site | what it decides |
|---|---|
| `shuffle` | the deck order |
| `d6` | every die roll |
| `rollOrgan` | which organ an invader targets at the hub |
| the reinfection draw | whether a cleared disease returns |
| the cytokine-storm organ pick | which organ a crisis hits |
| **three places in `newGame`** | including `rare.armed`, evaluated *before* `deck: shuffle(...)` |

### 40.1 What it removes

The cheapest design for a relay is **action broadcast**: the server relays the action, every
client applies it to its own copy, and the wire carries a few dozen bytes per move. It is the
standard arrangement for turn-based games and it is the one a reader of the brief would assume is
available.

> **It is not available here.** Two clients applying the same action to the same state draw
> different numbers and diverge on the first die roll — and the divergence is silent, because both
> states are internally consistent. The players would see different boards and neither would get an
> error.

This is not a defect. It is a consequence of the engine being a faithful port of a browser game
that never needed determinism, and [`CLAUDE.md`](../CLAUDE.md) is explicit that behaviour
preservation outranks improvement. Making it deterministic means threading a seeded generator
through the engine's public API — which is exactly the change Task B's contract forbade, and which
would have to be measured against the equivalence corpus if it were ever attempted.

### 40.2 Why the decision is INFORMED rather than forced

**Task E already measured the cost of the alternative.** Broadcasting authoritative state — the
post-action `viewState`, plus the frame burst where one exists — was measured as a distribution
with percentile ranks, together with `frames.length × stateSize` for the burst, which
[`PHASE1_BRIEF.md`](PHASE1_BRIEF.md) §5's correction identifies as the quantity the decision
actually turns on. It is affordable ([`TASK_E_CLOSEOUT.md`](TASK_E_CLOSEOUT.md)).

So Phase 3 is not backed into a corner by this finding; it is spared discovering it late. The
sequence that would have hurt is: assume replay, design the protocol around actions, build it, and
find the desync in testing with two devices — where it presents as an intermittent, unreproducible
board disagreement.

There is a second, quieter benefit. **A server that is the only roller is also the only place a
cheat could be introduced**, which matters more for a schools product than an extra kilobyte per
turn.

### 40.3 What it constrains, concretely

- **Seam 1's interface must not assume replayability.** `sendAction` returns an outcome and the
  state arrives through the subscription — it is never re-derived locally from the action. A local
  implementation that *happens* to be able to replay must not expose that as part of the contract,
  or `RelaySession` becomes a rewrite rather than a second implementation.
- **`viewState` is the unit of synchronisation**, not `Action`.
- The frame burst is presentation and is droppable, which is asserted separately — see the
  `burst-tail-authoritative` invariant in `tests/property/src/invariants.ts`.
- **If Phase 3 ever wants action broadcast**, the prerequisite is a seeded RNG in the engine, and
  that is an engine change measured against the corpus like any other. It is not a protocol
  decision that can be taken on the server side alone.

### 40.4 Why nothing had noticed — A WORKAROUND SO EFFECTIVE IT HID THE THING IT WORKED AROUND

Everything that needed determinism in Phase 1 got it by **swapping the global** — `installRng` in
`tests/equivalence/src/rng.ts`, and the same trick pasted into a browser console for the Task G
protocol. That works for a test harness and for one machine. It does not work across two devices,
because **there is no shared global to swap.**

**This is a new variant of the pattern this document keeps recording, and it is worth naming
separately.** Every previous instance was a check that was *blind* — measuring nothing (C5b), or
measuring the wrong region (#24, #30), or measuring a spread the sample never contained (#35). This
one is the opposite shape:

> **The instrument was never wrong. The workaround was so good that the property it worked around
> stopped being visible as a property at all.**

Six months of tests depended on the engine being non-deterministic-but-swappable, and every one of
them passed, because on one machine swapping the global *is* determinism. Nothing failed, nothing
was mis-measured, and nobody had a reason to write down that `applyAction` is impure — the
workaround had made the question stop arising.

It is more dangerous than a blind check, for two reasons. A blind check can be caught by a negative
control; **there is nothing to negative-control here, because nothing is broken.** And a workaround
earns trust by working, so the longer it holds the less likely anyone is to look behind it — the
evidence that it is fine accumulates right up until the environment changes.

**What to do with it, generally:** when a workaround is introduced for an awkward property, record
the *property*, not just the workaround. `rng.ts`'s header explains beautifully why the global is
swapped and never says the engine is impure — which is the same sentence, aimed at the mechanism
rather than the fact. The fact is what a later phase needs.

**Disposition: RECORDED, Phase 3 input.** No engine change. Seam 1's interface is designed around
it rather than against it.


---

## 41. A boundary rule that matches on resolved paths cannot see the violation someone would actually write

**Found at P2.1, 18 August 2026**, while building the rule `docs/SEAM_DECISIONS.md` §1 calls the
load-bearing half of seam 1 — that `packages/ui` and `packages/app` may never import
`packages/engine`.

The rule was written the obvious way:

```js
{
  name: 'ui-app-no-engine',
  from: { path: '^packages/(ui|app)' },
  to:   { path: '^packages/engine' },
}
```

It reads correctly, it is the shape every other rule in `.dependency-cruiser.cjs` has, and
**it does not fire on the violation a person under deadline actually writes.**

### Measured, both spellings, before the rule was trusted

| what was added to `packages/ui/src/index.ts` | result |
|---|---|
| `import { applyAction } from '../../engine/src/index.js'` | **red** — `ui-app-no-engine` |
| `import { applyAction } from '@immunity-wars/engine'` | **GREEN for that rule** |

**dependency-cruiser matches `to.path` against the RESOLVED module path.** With
`@immunity-wars/engine` absent from `packages/ui/package.json`, pnpm has linked nothing, the
specifier resolves to nothing, and a dependency with no resolved path has no path to match. The
rule is not evaluated as false — it has nothing to evaluate against.

So the rule catches the relative reach across `packages/`, which is the spelling nobody writes,
and misses the package specifier, which is the spelling everybody writes.

### Why it would have looked correct forever

This is the specific reason it is worth a finding rather than a commit message. The rule *has* a
negative control, and the control *passes*, because a control written by the same person who wrote
the rule naturally exercises the case the rule was designed around. Nothing about the green result
is suspicious. The rule would have sat there through Phase 2 looking enforced, and the first real
violation — someone adding the dependency to `package.json` so their import resolves, or
`packages/ui` gaining an engine dependency for a "temporary" reason — is exactly the case where
it *would* fire, so even the eventual failure would have read as the system working.

The counter-argument that has to be refused: *"the typecheck catches an unresolvable import
anyway."* It does. But that is the reasoning that left **#39** standing for years — a second
instrument happens to cover the gap today, so nobody closes it, and nothing records that the
boundary gate is not the thing enforcing the boundary. When the two instruments drift, the one
everybody believes is watching is the one that is not.

### The fix, and the general rule

A second rule, scoped to the same packages:

```js
{
  name: 'ui-app-no-unresolvable',
  from: { path: '^packages/(ui|app)' },
  to:   { couldNotResolve: true },
}
```

An unresolved import out of `ui` or `app` is now red **in the boundary gate**, where the person
reading the failure is being told about the boundary.

> **Generally: a rule that matches on a resolved path is only as good as resolution. Before
> trusting one, write the violation the way a person in a hurry would write it — not the way the
> rule is shaped — and check that it fires.**

**Disposition: FIXED at P2.1.** Both spellings carry controls in `tools/ci/selftest.ts`
(`boundaries-ui-engine`, `boundaries-ui-engine-bare`), and the permitted edge carries a third —
see **#42**.

*The pattern, named at P2.2 step 3 after its third instance, by ruling.* First the rule could
not see **resolved paths** (this entry); then it could not see **permitted edges** (#42); then —
when the first `.tsx` files entered `packages/ui` — dependency-cruiser's resolver listed only
`.js/.ts/.mjs/.cjs`, and eslint's custom blocks matched `**/*.ts`, so the boundary rule
protecting Phase 3 from a fork could not see **the file type the entire UI phase is written
in**. Three instances, one shape: **a boundary rule is only as wide as its matcher, and every
widening of the codebase is a chance for the matcher to fall behind it silently.** The `.tsx`
instance was caught before any component existed and carries its own control
(`boundaries-ui-engine-tsx`, which mutates a real `.tsx` file and requires the rule to fire).
When the codebase next gains a file type, a package root, or an import style, check the
matchers first.

---

## 42. "Forbid X" is a half-specified rule, and a fail-only control set cannot tell

**Found at P2.1, 18 August 2026**, immediately after #41 and by the check written to guard against
it.

`docs/PHASE2_BRIEF.md` v1.1 §3 says `ui` may import `@immunity-wars/content` and may never import
`engine`. The rules of #41 were built for the second half. A control was then written for the
first half — add the content import, require the gate to stay **green** — and it went **RED**.

`ui-app-no-unresolvable` reddens on an import it cannot resolve. `packages/ui` did not declare
`@immunity-wars/content` as a dependency, so the permitted import did not resolve either, so the
boundary gate rejected the exact edge the brief calls legitimate.

**Every failure control aimed at those rules passed the whole time.** They were correct: the rules
did forbid what they were meant to forbid. What no failure control can detect is a rule that
forbids *too much*, because forbidding more only makes a mustFail control pass harder.

> **A rule that forbade everything satisfies every negative control ever aimed at it.**

### What was added

`tools/ci/selftest.ts` grew a `mustPass` control kind: mutate in a **permitted** edge and require
the gate to stay green. `boundaries-ui-content-permitted` is the first. `packages/ui` now declares
its content dependency, which is what makes "ui may import content" a fact rather than a sentence.

**The standing rule, now in `CLAUDE.md`:** every boundary rule needs a `mustPass` control as well
as a `mustFail` one. The existing rule — *a check that has never failed is not known to work* —
covers only one direction. This is its other half: **a check that has never been required to pass
on purpose is not known to permit anything.**

**Disposition: FIXED at P2.1**, and generalised into the standing rules.

---

## 43. vitest 2 never enforced `testTimeout` on a synchronous test — a limit that could never fire, trusted implicitly

**Found at P2.2 commit 1, 19 August 2026**, by the `vitest 2 → 3` upgrade the security note
required (`docs/SECURITY_NOTES.md`), landed alone and before the dev server so that exactly this
kind of break could be attributed to the runner and nothing else.

**The whole finding is visible in one contrast inside `tests/equivalence`: an 81.6-second test
passed the upgrade while a 7-second test failed it.** `spread.test.ts` and `simulate.test.ts`
declare per-test timeouts — 120s to 600s, as bare third arguments a grep for "timeout" does not
find — and `actions.test.ts` inherited the 5,000ms default. **Declared budgets survived the
instrument change; inherited ones did not.**

The first symptom was two tests in `tests/balance/src/metrics-control.test.ts` going red with
*"Test timed out in 5000ms"* — the two compute-heavy E2 controls: the baseline held-out arm,
which pays the full 1,600-game calibration, and the blind-spot control, which pays a second
calibration plus two mutated-legacy arms (11.5–13.3s observed across runs). Both had been green
under vitest 2 at that morning's merge, unchanged.

**The full extent was three suites, revealed serially.** turbo cancels queued tasks on the first
failure, so each fix unmasked the next: `tests/balance` (2 tests), then `tests/property` (3 —
the fast-check property at 25.8s, the per-difficulty sweep, the non-vacuity counts), then
`tests/equivalence` (3 — the B4b/B4c/B4d action fuzzers, 7.0–10.9s). A run that reports one red
suite under turbo's default scheduling is reporting a lower bound, not a census.

### The mechanism, established by a controlled experiment rather than a changelog

A test file containing nothing but a synchronous 6-second busy-loop and one trivial assertion,
run under both runners with the default 5,000ms `testTimeout`:

| runner | verdict |
|---|---|
| vitest 2.1.9 | **passes**, 6.0s |
| vitest 3.2.7 | **fails** — *"Test timed out in 5000ms"*, the exact error the suite shows |

So vitest 2 never enforced `testTimeout` against a synchronous test. The timer cannot fire while
the event loop is blocked, and v2 never checked elapsed time after the test returned. Vitest 3
checks retroactively — confirmed in `@vitest/runner`'s source, not inferred: `runWithTimeout`'s
resolve path now carries `if (now() - startTime >= timeout) rejectTimeoutError()`, added against
upstream issue vitest#2920, with `now` a `Date.now` reference captured at module load. Vitest 4
keeps the same enforcement, re-measured with the same experiment before commit 1 landed on it
(see #44 for why the commit lands on 4).

### The key detail: the verdict was retroactive, and nothing about the statistics changed

The failing tests **ran to completion and their assertions held** — the recorded 13.3s duration
and the absence of any assertion error prove it. A synchronous test cannot be interrupted; vitest
3 lets it finish and then fails it on elapsed time alone. Every statistical claim the E2 controls
assert was as true under the new runner as under the old. What broke was purely a time budget —
one that had never actually been applied to these tests.

**That is the finding: the 5,000ms limit was fictional for every synchronous test in this
repository, for the entire life of the project.** A limit that can never fire is the same class
as a check that has never failed — trusted, not known. The suite's own header says its sizes were
chosen to keep the tier "inside ~30s"; individual tests were over the per-test budget the whole
time, and no instrument could say so.

### The fix, and why it is a migration fix rather than a patch to green

**Ruled by Shantanu:** a suite-level `testTimeout`, not per-test values. Per-test values would
fix the tests that failed and leave their siblings — 1.4–4.5s on a 20-core i7-12700F — to cross
5s later on a 4-core CI runner, looking like a new and unrelated problem. The suite-level budget
states the truth about the suite: these tests do real computation and 5s was never their real
ceiling. Applied at five entry points, each sized from its own measurements: `tests/balance`
60s, `tests/property` 120s, `tests/equivalence` 60s (where the existing larger per-test
declarations override it), `vitest.coverage.config.ts` 120s — the root config that runs the
equivalence files itself, out of reach of the package config and with v8 instrumentation
multiplying compute — and `tests/session` 60s. Each config carries the observed durations and
the hardware they were measured on, so whoever finds it slow later has the baseline rather than
a bare number.

**The fifth entry point is the ruling's own prediction, observed.** `tests/session` needed no
budget on the 20-core development machine — its longest test sat just under 5s — so it got
none, and PR #21's first CI run failed exactly there: 5,769ms on a 4-core GitHub runner, red in
one run and green in the other, a race at the exact boundary. That is the scenario the ruling
named when it chose suite-level over per-test ("leave the siblings to cross 5s later on a
slower machine, looking like a new and unrelated problem"), at suite granularity instead of
test granularity.

The assertions are untouched, and a declared real budget is more honest than an undeclared
fictional one — the same shape as the sd floor (#35), where the correction was making the
instrument say what was actually true.

**Disposition: FIXED at P2.2 commit 1.** The budgets are correct on any runner; the commit lands
them on vitest 4.1.11 (#44), where all four entry points are green and the retroactive
enforcement they exist to satisfy is confirmed still present.

*Corrected later the same day, twice, by CI — the same lesson at two more removes.* First, the
fifth entry point: `tests/session` needed no budget on the 20-core machine and PR #21's first CI
run failed exactly there (5,769ms on a 4-core runner), the scenario the ruling predicted.
Second, the SIZES: every budget was sized from 20-core SOLO observations, and the binding
environment turned out to be the 4-core CI runner executing the whole workspace concurrently —
where the B4b fuzzer stretched to 65.1s against its 60s budget (red in one run, green in the
other) and the balance blind-spot control to 50.5s of its 60s. All five entry points now carry
**300s**, ~4.5–6x the worst CI-concurrent observation: wall clock under contention is what
vitest measures, and a test at five minutes has changed or hung. The general form: **a budget is
sized against its binding environment, not its convenient one — and the binding environment is
found by being bitten in it.**

---

## 44. vitest 3's worker RPC can fail a run in which every test passed

**Found at P2.2 commit 1, 19 August 2026**, while verifying the `vitest 2 → 3` upgrade — and it
is the reason that upgrade became `2 → 4`. A separate defect from #43: that one made a fictional
budget real; this one fails runs for a reason that has nothing to do with any test.

Two forced fully-concurrent runs of `pnpm test` under vitest 3.2.7 went red with
`tests/equivalence` at **315/315 tests passed**. The exit code was flipped by unhandled
`[vitest-worker]: Timeout calling "onTaskUpdate"` errors — two per run.

### The mechanism, read from the dist and then reproduced

- vitest's worker talks to the main process over birpc, whose response timeout is a hardcoded
  `DEFAULT_TIMEOUT = 60_000`. No config option or environment variable reaches it in 3.2.7 —
  every `VITEST_*` knob in the dist was enumerated to check.
- A worker issues `onTaskUpdate` after finishing a test, then the next **synchronous** test
  blocks the event loop. If the block outlasts 60s, Node's timers phase runs **before** its poll
  phase when the loop unblocks — so the expired timer fires before the response, which arrived
  long ago, is ever read. A spurious timeout, manufactured by the worker's own blocked loop.
- **Controlled reproduction:** one quick test (so an RPC is in flight), then a 70s sync
  busy-loop. Both tests pass; the run exits 1 with the exact production signature. Deterministic.
- **Why solo runs looked safe:** the forks pool starts each file in a fresh worker, so a file's
  *first* test — the 81.6s corpus run — has nothing in flight. The danger is a *later* test in a
  file stretching past 60s, which is what turbo's 15 concurrent vitest instances on 20 cores
  did: ~285 forked processes, and 4–14s tests stretch past the timer. It also retroactively
  explains one earlier anomalous red on `tests/property` that could not be reproduced solo.

**This is a false-red generator in the instrument itself.** A gate that goes red on a coin flip
cannot anchor "commit after verification" — it teaches people to re-run until green, which is
the failure culture this project least survives.

### The ruling

**vitest 2 → 4.1.11, superseding 2 → 3.** Three facts decided it:

1. 3.2.7 is the **final 3.x release** — the line is closed and no fix is coming to it.
2. 4.1.11 runs the identical reproduction **clean, exit 0**, and two forced fully-concurrent
   census runs of the whole repository under it show 15/15 tasks green with no RPC errors.
3. The security note's intent (`docs/SECURITY_NOTES.md`) was a current, maintained runner before
   any dev server exists. 3.2.7 is neither. Patching a dead major's RPC layer by hand would have
   made this repository the maintainer of its own test runner.

The #43 suite budgets carry over unchanged — they are correct on any runner, and vitest 4 still
enforces the retroactive sync-test timeout (measured: the 6s busy-loop controls still fail under
4.1.11). One v4 behaviour was verified rather than assumed: `coverage.all`'s promise — every
file in scope reported, never-loaded files at 0% — still holds, measured at 18/18 source files
with `simulate.ts` correctly at 0% in the generators tier.

**Disposition: FIXED at P2.2 commit 1**, by the version the commit lands.

---

## 45. The first documented-but-UNPRACTISED claim: a written cadence rule, not followed, and no check to notice

**Found at P2.2 commit 1, 19 August 2026**, by running `pnpm test:manifest-controls` as part of
the vitest-upgrade battery. Two of the harness's controls expected the test title *"is **four**
suites and three cross-cutting properties"*; P2.1 (`7ee6eee`) had renamed it to *"is **five**
suites…"* when the session suite joined the manifest. The expectations sat stale for the whole
gap — the controls still reddened the right *number* of assertions, but one of the assertions
they were watching for no longer existed, so that half of each control could never fire again.

**This is a different failure shape from the usual one.** This project has found roughly a dozen
documented-but-**false** claims — sentences that stated something untrue. Here every sentence was
true: the harness worked, the cadence rule existed and was written down in the root
`package.json` — *"Run it when the manifest or its schema changes."* The manifest changed; the
rule was not followed. **The controls did not drift. The practice did.** A practice that lives in
prose fails exactly the way the pre-`docs:check` documentation sweep failed: silently, and in
the gap between the sessions where anyone would look.

### The fix, same argument as `docs:check`: the cadence became a check

The coupling the cadence protected — expectation strings in the harness naming test titles in
`manifest.test.ts` — is now asserted **in the fast tier**, so it breaks the build the moment it
breaks, with no practice to remember:

- `tests/manifest/controls-data.ts` — the control definitions, split from the runner so a test
  can import them without executing mutations;
- `tests/manifest/coupling.test.ts` — every `expectFailing` entry must match some `it(...)`
  title, by the same substring relation the harness itself uses, plus a floor on extracted
  titles so a broken extraction cannot pass as vacuously green;
- a `manifest-coupling` control in `tools/ci/selftest.ts` — the stale-title mutation replayed on
  purpose, required to redden with *"no longer matches any test title"*. Demonstrated firing on
  its first run.

**What the check does not replace:** the harness. Coupling proves the names still refer to
something; only running `pnpm test:manifest-controls` proves the assertions still *fire*. The
cadence rule stands for that half — but a stale name can no longer wait for it.

**Disposition: FIXED at P2.2 commit 1**, with the check and its control both demonstrated.

---

## 46. The v4-provider reconciliation: a finer arm universe, honestly reclassified — and the target did not move

**Found and executed at P2.2, 19 August 2026**, after PR #21's coverage job went red at 92.53%
against the 95% target. `@vitest/coverage-v8` 4 derives branch arms from the AST where v2
derived them from V8 ranges: the raw universe grew 1,526 → 1,876 with behaviour provably
unchanged (the corpus stayed byte-identical in the same runs), the deferred lists doubled on
unchanged pinned lines, and three text-keyed exclusions stopped matching. **Ruled: recalibrate
before merging — some of the new arms might be reach we thought we had and did not.**

### The classification, all 78 uncategorised arms read in source context

- **53 unreachable with a reason.** Overwhelmingly rule A's own class in a spelling rule A
  cannot see: defensive presence-handling required by `noUncheckedIndexedAccess`, written as
  `if (x)` instead of `??`. Now excluded by **rule C** — three mechanical shapes (total-member
  presence guards; `indexOf` on the list the element was filtered from; exhausted tails of
  closed-set zone chains), each carrying its class argument and corpus evidence at the rule and
  **watched by the churn report from day one** — plus 30 new rule-B entries, every one
  demonstrated in `demonstrate-dead-arms.ts` (30/30 DEAD).
- **25 reachable but uncovered.** Six were **NEW REACH** — code the v2 provider never showed
  anyone (see #47 for the significant one) — and became both-engine scenarios immediately, per
  the ruling, rather than being absorbed into a recalibrated number. The rest are **named test
  debt**, individually:
  `actions.ts:169` endCommand out of phase · `actions.ts:240` hop with an unknown cell ·
  `actions.ts:270` recall with an unknown cell · `actions.ts:309` clonalSelection at 0 AP ·
  `actions.ts:337` vaccinate when already immune · `actions.ts:339` vaccinate at 0 AP ·
  `actions.ts:450` antivenom at 0 AP · `actions.ts:480` strike with a wrong cell ·
  `actions.ts:597` memoryKill on a missing id · `actions.ts:602` memoryKill unattackable ·
  `actions.ts:605` memoryKill at 0 AP on Hard · `construct.ts:126` coInfection with an empty
  deck · `effects.ts:65` Cellulitis killed by antibody (rare-trigger seed) · `queries.ts:274`
  productionBreakdown without dendritic · `queries.ts:365` canNeutralise unattackable ·
  `queries.ts:379` canTag unattackable · `spread.ts:66` fireRare unarmed · `spread.ts:69`
  fireRare with an unknown key. Two switch `default:` arms (construct.ts:164, spread.ts:166)
  stay uncategorised deliberately: dead by closed key sets, but a `default:` text key would
  over-match, and two arms are not worth a rule.

### What the reconciliation itself surfaced — four instrument findings inside one

1. **405 arms had no identity at all**: the v4 mapper emits implicit-else arms with an empty
   `start`, and the gate mapped them to line `undefined`, text `''`. Fixed by anchoring on the
   `if`-line, with a loud throw replacing any silent drop — a throw that fired on its own first
   version.
2. **Line-level exclusion keys leaked a deferred arm**: excluding one arm at a line silently
   removed its sibling from the denominator — at `simulate.ts:368`, a bot-reachable arm vanished
   from the list Phase 3 inherits. Keys are now arm-precise; found by balancing the bot list's
   ledger (19 → 17: exactly the two absent-path arms, which are dead at any bot strength).
3. **Rule C's first draft ate live paths in never-called code**: a presence guard there has BOTH
   arms uncovered and only the absent-path arm is dead. All three C shapes now discriminate on
   arm index.
4. **Two demonstrations corrected their own claims while being written**: the lymph-continuation
   scan came back LIVE until narrowed to lymph-*linked* routes (blood is 3 steps but has no
   lymph group), and the unknown-cell exhibit **crashed legacy** — legacy's `moveDestinations`
   reads `cell.zone` unguarded and throws on an unknown cell key where the port returns
   *"Illegal move."* A real malformed-input divergence, unreachable through the corpus (the
   fuzzer's vocabulary never held an unknown cell key), recorded here rather than smoothed over.

### The rulings, and which kind of change each was

- **TARGET UNCHANGED at 95%.** Classification alone brings the gate to **96.46%** — it crosses
  its existing target as a consequence of honest work, the sd-floor case (#35), not a moved
  goalpost (#34).
- **Cap restated as a ratio: 9.4% of raw arms** (176 today, 168 used), both numbers printed
  every run so a future universe change shows as a number that moved. ⚠️ **Deviation from the
  ruling's estimate, stated rather than fitted quietly:** the ruled figure was 7.9% (~147),
  derived by holding exclusion *density* constant across the universe change. Measured, the v4
  universe's new arms are disproportionately defensive — 29 of the 35 newly visible
  uncategorised arms classified dead — so the honest exclusion set landed at 168 and the
  constant-density rescale was an undercount. The ratio is set from the measured set plus the
  old cap's proportional headroom (~9 arms).
- **The `while`-loop exclusion: dropped, demonstration kept.** AST mapping emits no branch arm
  for a loop condition; the property is still proven — the instrument stopped charging for it.

**Disposition: EXECUTED.** Gate green at 96.46%, `pnpm audit` clean, every demonstration DEAD,
and the deferred lists Phase 3 inherits are two arms more honest than before.

---

## 47. Two instruments, blind in the same place: the NET path

**Named at the v4 reconciliation, 19 August 2026, by ruling.** The most significant of the six
new-reach arms: **everything past `net`'s hub guard — the success path AND its own "nothing
here a NET can catch" rejection — had zero test coverage**, because every test attempt at `net`
sat at the hub.

That is not a new gap. It is **FINDINGS #1's bot blindness seen from the coverage side**: the
reference bot never moves the Neutrophil, so it can never NET, so no recorded game ever entered
the success path — and the v2 coverage provider had merged those arms away, so no coverage
report ever showed them uncovered. **Each instrument's blind spot hid the other's.** The corpus
could not miss what it never entered; the coverage gate could not name what its provider never
split out; and the gap sat in the intersection for the life of the project.

> **The shape worth naming: where two instruments are blind in the same place, their overlap is
> where the unknown lives — and no amount of green from either one says anything about it.**
> When a blind spot is found in one instrument, check the same location in the others.

The NET success path executed for the first time in this repository's history during this
reconciliation — first by hand in the esbuild verification (a spread played in the browser),
then as a permanent both-engine scenario (`coverage-scenarios.test.ts`, "new reach under
coverage-v8 4"). The bot half of the gap remains, deliberately: a competent bot is Phase 3's
work (#6, PHASE2_BRIEF v1.1 §6), and the bot-deferred coverage list now carries the honest
count of what it will make reachable.

**Disposition: the coverage half is CLOSED; the bot half is Phase 3's, tracked in
`COVERAGE_DEFERRED.md`.**

---

## 48. A timing probe measures whatever clock it is attached to

**Found at P2.3, 19 August 2026, by the instrument's own first two runs — and entered here by
ruling, because both defects produced confident, well-formatted, WRONG figures rather than
errors.**

The P2.3 instrumentation corrected itself twice before producing a number anyone saw:

1. **The wall measurement was pinned to a two-vsync floor.** Tap-to-paint via double-rAF read
   ~32ms at 1× CPU throttling *and* ~32ms at 6× — and 32.3ms is two 60Hz compositor frames.
   The probe was attached to the **vsync clock**: it measured how long the page waits for the
   compositor, quantized, with the actual work invisible beneath the floor. What exposed it was
   the throttle sweep — **a number that does not move when the CPU gets six times slower is not
   measuring the CPU.** A busy-time channel (main-thread work) now carries §4's budget metric,
   with wall-to-paint kept, labelled with its floor.
2. **The busy probe raced React's scheduler.** The first busy channel read 0.1ms for a
   full-board redraw where an identical tree cost 3ms from a tap. The probe (a 0ms timer)
   assumed the render+commit ran in the current task; for timer-driven updates React renders in
   a scheduler task that can run *after* the probe fires, so the probe measured an empty
   interval. What exposed it was the asymmetry between two paths through the same tree. Burst
   frames now render under `flushSync` and are timed directly.

> **The general form, for any future timing work: a timing probe measures whatever clock it is
> attached to — vsync, a scheduler queue, a timer wheel — and attaching it to the wrong one
> produces a plausible number rather than an error.** The defences that worked here, both
> cheap: sweep a variable the number MUST respond to (the throttle sweep caught #1), and
> measure the same thing two ways (the tap/frame asymmetry caught #2). A single-condition,
> single-channel timing figure has survived neither check.

**Disposition: FIXED before any figure was published.** Both corrections are recorded in
`P2_3_MEASUREMENT.md` and commented at the code they correct (`packages/app/src/metrics.ts`,
`packages/app/src/main.tsx`).

## 49. The physical A2 board and `geometry.json` disagree on layout — parity is an aspiration, not a current fact

**Found 20 August 2026, at the P2.4 restyle, by reading the located A2 PDFs' vector operators
directly.**

The physical board (`Immunity_Wars_BOARD_A2.pdf` / `_COLOUR.pdf`, generated July 2026 by a
Python script that is now lost — the PDFs themselves are vector and fully recoverable) is
**bilateral**: all six entry labels sit in the left half of the page (x 77–452 of 1191pt),
all six organ labels in the right half (x 698–1054), head to toe, hub in the centre — the
board's own rubric says "Entry routes on the LEFT · organs on the RIGHT". `geometry.json` is
**radial**: entries and organs on all sides of a central hub.

So the print was **not** produced from `geometry.json`, and the brief's "geometry.json is the
single source for the on-screen board AND the printed A2 artwork" (PHASE2_BRIEF §5) describes
the intended pipeline, not the existing artefacts. Two consequences already landed:

1. **A reprint generated from `geometry.json` will not look like the board Kartik has been
   presenting.** Reconciling the two layouts — move `geometry.json` to the bilateral design,
   or accept the radial one for both — is a design decision for Kartik, not a Phase 2 styling
   call.
2. **Print elements whose shape assumes the bilateral layout do not transpose.** The lymph
   arcs are the first: on the print they are short local arcs because lymph-linked entries are
   adjacent *by layout*; on the radial board those entries are scattered, and the restyle could
   only draw straight dashed connectors (`for-P2.5.md`).

Also settles half of `ASSETS.md` open question 4: the A2 artwork is separately produced vector
work, not the `art_data.js` icon set — only its 16 small embedded rasters share that provenance
question.

**Disposition: recorded; the layout reconciliation is Kartik's, at the point the print is next
regenerated.** The P2.4 restyle carries the print's palette and stroke weights onto the
existing radial geometry, which is what it could do without deciding layout.

**RESOLVED 20 August 2026, same day, by Shantanu's direction: the app adopts the A2 layout.**
`geometry.json` is now **generated from the A2 PDF itself** by `tools/geometry-from-a2/`
(extraction of the PDF's vector operators; count assertions against `rules/board.json`, with a
`--control` mode proving they fire; the content schema re-verifies independently). The
generator and its input PDF are committed — the July script was lost, and this board's
generator is not going to be lost twice. Consequence #1 above is thereby closed in the print's
favour; consequence #2 dissolved — with the layouts matched, the lymph connectors are local
again. What remains open moved to `for-P2.5.md` (connector curvature, arrowheads, the LYMPH
label's i18n home).

**RELAXED 20 August 2026, later the same day, by Shantanu: the printed A2 was an interim
artefact for the exhibition**, not a fixed reference — so `geometry.json` is free to change
for screen reasons from here. The A2 extraction stands as the layout's starting point and
`tools/geometry-from-a2/` remains the record of where it came from, but parity now means "the
NEXT print is generated from geometry.json" (the brief's original intent), not "the app must
match the July print". First consequence: the print's organ boxes are not drawn on screen,
and co-located tokens will stack with a count badge instead of fanning — both screen
decisions the print never had to make.

---

## 50. Two verified components with an unverified join: the autosave that was documented in the commit that failed to implement it

**Found 30 August 2026, at the minimum-shell walkthrough, by playing the app as a player
would.** No instrument fired.

`docs/APP_FLOW.md` ruling 4 says the save is written **by the session on every accepted
action**. `packages/app/src/main.tsx` carried a header comment saying exactly that. And
`LocalSession.sendAction` did not do it: the only `storage.put` in the session sat inside the
explicit `save()` method, which nothing called. Playing a turn and quitting kept the save, as
ruled — but there was no save. The IndexedDB store was empty, and Continue never appeared.

A documented-but-false claim, roughly the dozenth in this project — with one property none of
the others had: **the claim and the code that falsified it landed in the same commit.** The
previous dozen drifted false over time (#2, #9, #25, #26). This one was born false. Drift is
not the only way documentation and code disagree; they can simply never have met.

### Why nothing caught it — the variant worth naming

Every component on the path was individually verified, before the walkthrough and honestly:

- **`save()` was tested** — the C2 control saves, resumes, and requires the resumed game to
  equal the saved one, with the injected clock's stamp checked (`negative-control.test.ts`).
- **`IndexedDbStorage` was exercised** — the dev-shell IDB exercise drives `session.save()`
  through the Storage port to real IndexedDB on every load of `dev.html` (`idb-exercise.ts`).
- **`sendAction` was tested** — the step 6 suite replays full games through it and requires
  the projections to match the engine driven directly, step for step.

What was never tested is that **`sendAction` CALLS `save`**. Both sides of the seam worked;
the seam was never connected; and every test looked at one side or the other. A test of
`save()` cannot see that nothing calls it. A test of `sendAction` that never reads storage
cannot see what was not written. Green everywhere, and the join did not exist.

> **The shape: two verified components with an unverified join.** It is a sibling of #47
> (two instruments blind in the same place) but distinct — nothing here was blind, everything
> was seen, and the gap was BETWEEN the seen things. The defence is a test that spans the
> join and asserts the OUTCOME of the composition — "after an accepted action, the store
> contains the state" — not the behaviour of either part. Component tests cannot compose
> into an integration claim, however many of them are green.

### How it was found, and what that licenses

It was found by walking the app like a player: new game, draw, quit, return to the title —
and Continue was not there. **That is the newcomer test's justification arriving three pieces
early.** No instrument was pointed at the join, so no instrument could have found it; a
person following the path a player follows found it in one pass. The newcomer test (P2.5
piece 3) is not a courtesy to usability — it is the only check this project runs that walks
joins nobody thought to instrument.

### The fix, and why it is trustworthy

The autosave moved into `LocalSession.sendAction` — Storage's consumer is Session
(PHASE2_BRIEF §3), and the UI could not have done it: it never sees the `GameState`. Three
tests were written FIRST and run RED against the unfixed session — accepted action writes the
whole `GameState` (deck present) under the save id; rejected action writes nothing; a resumed
session saves through the same path — then the fix went in and the suite went green. The red
run is the negative control: the tests are known to be able to fail on exactly this bug.

**Disposition: FIXED in the same session, tests first. The shape is named here so the next
join gets a spanning test before a walkthrough has to find it.**

---

## 51. `pnpm verify` replayed a cached green over a red suite for thirteen days: the turbo test hash did not see workspace dependencies

**Found 2 September 2026, by CI, on the first push of the Phase 2 branch — thirty-seven
commits, every one of them verified green locally.** Entered by the instrument rule: everything
measured with `pnpm verify` between 20 August and 2 September is untrustworthy on one axis.

### What happened

CI's `test` and `coverage` jobs failed seven assertions in
`tests/equivalence/src/ui-content.test.ts` — the Phase 1 check that pins the content pack's
board tables to the legacy `v2_ui.html` extraction. All seven were the A2 radialisation of
20 August (#49): `VH` 660 versus legacy 930, the hub at (330,330) versus (330,462), and the
five position tables. The parity claim had been **deliberately false for thirteen days**, by
ruling, and the suite that asserts it had been green on every local run since.

A forced run (`turbo run test --force`) was red immediately. Turbo's own dry run said why:

```
@immunity-wars/equivalence#test  cache: HIT  dependencies: []  inputs: 43 files
```

**The `test` task in `turbo.json` had no `dependsOn`, so a package's test hash covered only
its own files.** `tests/equivalence` imports `@immunity-wars/content`; the content package
changed; the equivalence task's 43 hashed files did not; turbo replayed the pass it had recorded
before the change. CI caught it only because CI has no cache — the one environment that could
not be fooled was the one nobody ran before pushing.

### Why this is the instrument rule's case, not the product's

`pnpm verify` is what "commit after verification" rests on. For any change confined to one
package, it worked. **For any change in a package that another package's tests depend on — which
is every content change, every engine change, every session change — it could replay a stale
result for the dependents.** The equivalence corpus, the project's primary oracle, is a
dependent of the engine. Phase 2 made no engine change, so nothing is known to have slipped
through on that axis; but "nothing is known to have" is the smaller claim, and it is the one
this entry makes.

> **The shape: a cache that hashes the wrong set of inputs is a check that goes green on
> exactly the changes it exists to catch.** It is a sibling of #45 (a rule written down and
> not practised) and of the C5b lesson (a test that regenerates its own oracle): the check ran,
> reported, and measured nothing. The defence is the same as always — a control that removes
> the edge and requires the check to fire.

### The fix, with its control

- `turbo.json`: `test` now `dependsOn: ["^test"]`, so a test task's hash includes its
  workspace dependencies' test tasks, which include their sources. Measured after the change:
  `equivalence#test` depends on `content#test` and `engine#test` and reports a MISS.
- `pnpm turbo:check` (`tools/ci/turbo-check.ts`, inside `pnpm verify`): from turbo's dry
  run, every workspace package with a test script must depend on every workspace dependency's
  test task. **27 edges** checked; a run that checks no edge exits non-zero.
- Its negative control, `turbo-test-hash` in `tools/ci/selftest.ts`: the edge deleted from
  `turbo.json`, the check must fail saying `TURBO TEST HASH BLIND`. **Fired on its first run.**
- The seven expired assertions are retired **as a list, with the reason**, not deleted: they
  now require the tables to exist and to still differ from legacy, so a table that becomes
  equal again is sent back to the pinned set (`ui-content.test.ts`).

**Disposition: FIXED inline, with a control. The cache-blindness window is 20 August – 2
September 2026; the only known casualty is the parity suite above.**

**Addendum, same day — two things the PR's coverage job then surfaced.** (1) The
`UI_I18N_EN` loader's non-string throw was listed as an unreachable arm: a validator that had
never fired. It is now a pure function (`buildUiCatalogue`) with a mustFail/mustPass pair in
`load.test.ts`, and the arm is covered rather than excluded. (2) Observed while fixing it:
`pnpm coverage:gate` printed GATE PASSES after a `coverage:all` that had exited 2 on a parse
error — it consumes whatever coverage data is on disk and does not check that the run producing
it succeeded. CI is protected by step ordering (`set -e` stops the job), so the gap is local
only; recorded as the property, not worked around.

---

## 52. A tuning number living as an engine literal: `neutralise` costs 2 AP for a toxin, and the 2 is in `actions.ts`

**Found 4 September 2026, while planning the command surface** (`docs/COMMAND_SURFACE_PLAN.md`
§3) — entered by Shantanu's ruling, so that the workaround it forces does not become permanent
by default.

`packages/engine/src/actions.ts` (`case 'neutralise'`): `const apCost = iv.type === 'toxin' ? 2
: 1; // antitoxin is harder work`. That is a **tuning number**, and every other tuning number
in this game lives in `packages/content/src/rules/tuning.json` — `VACCINE_COST`, `CLONE_COST`,
`ANTIVENOM_ORDER`, the AP per difficulty, the snipe range. This one alone is a literal inside a
rule. Nothing was wrong with it while the only consumer was the engine itself.

**Why it matters now.** The UI's standing rule is to offer only legal actions, so the command
bar must withhold *Neutralise* on a toxin when the player has 1 AP. To know that, the UI needs
the 2 — and the engine is frozen in Phase 2, so the UI **mirrors the literal** (a duplicated
rule, the hazard `CLAUDE.md` names under "rules live in `packages/engine` and nowhere else"),
pinned by a spanning test in the session suite that drives the engine directly: a toxin at
1 AP must be rejected, at 2 accepted, so the mirror cannot drift silently.

> **That mirror is a WORKAROUND, not a design.** The correction is to move the number to
> content — `tuning.json`, exported by `packages/content`, read by the engine like every other
> tuning constant — after which the UI reads the same export and the duplicate disappears. It is
> an engine edit with no behavioural change, verifiable against the corpus byte-for-byte, and it
> is **Phase 3's** to make, because Phase 2's definition of done is "the engine is unchanged".

**Disposition: OPEN — Phase 3.** The UI mirror ships in P2.5 CP2 with its spanning test; this
entry is what keeps it from being mistaken for the intended shape. When the constant moves to
content, delete the mirror and its test in the same commit.

**CLOSED 30 September 2026 by queue Q7** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.7), widened as ruled
on 6 September to the whole family: neutralise's toxin cost, the antivenom dose, degranulate's cost
and damage, strike's damage and the memory response on Hard are content (`tuning.json`), read by
the engine and by the screens. The mirror and its spanning test are deleted, and the action rows
gained the strike and degranulate damage a retyped copy had been ruled too risky to show. No play
changed: the corpus holds it to the original with no edit made for it. Control
`queue-q7-engine-reads-content`. One cost, found at Q8: four refusals that had been literals
became templates, which the toast could not find until #102 fixed it.

---

## 53. The engine's QUERIES return prose, and the Phase 1 catalogue never reached them

**Found 4 September 2026, at CP2, by the loud missing-key marker** — the first tap on an
antibody family rendered "⟪engine: Helper T-cell present but NOT yet primed — no antigen has
been presented to it yet⟫" in the new panel.

`productionBreakdown` (`packages/engine/src/queries.ts`) returns its effects as
`{label, delta, kind}` with the label composed as an English sentence, and its cap reasons as
English fragments ("liver damaged", "a temporary effect"). The Phase 1 extraction that built
`engine.json` walked rejection (`err`) and log (`pushLog`) sites — 164 of them — and a query's
return value is neither, so these strings were never catalogued. `engineText()` therefore
had nothing to map them to and did what it is built to do: rendered them loudly.

**Why it is the same finding as #52 in a different place.** A query that returns prose is a
rule module deciding presentation. The correct shape is an id (`'effect.helperUnprimed'`) the
UI renders through its catalogue; the engine is frozen in Phase 2, so the UI maps the fixed
set the query can produce (`productionText.ts` in the ui package, deleted at queue Q8 — six static labels and one
templated by its number), loud on anything new so a label added to the query announces
itself. **The mapper is a workaround.** Phase 3 makes the engine emit ids and deletes it.

**What it says about the Hindi edition:** any engine string that reaches a player through a
QUERY rather than a log or a rejection is outside the 157-key `engine.json`, and this is the
first one found — the P2.5 panels (CP4's body panel, CP5's log) should expect more.

**Disposition: OPEN — Phase 3, alongside #52.** Workaround shipped in CP2; the loud fallback
stays so the next one is found the same way.

### The sweep, same day — the size of the class, and the instrument fixed inline

Shantanu's ruling: enumerate the whole class before it is met one panel at a time. The
extractor (`tests/equivalence/i18n-extract.ts`) was extended rather than the sweep done by
hand, so the enumeration is the drift test's and cannot go stale:

| Class | What | Count | Where it is now |
|---|---|---|---|
| **Query prose** — returned as data | `label:` / `disease:` properties, `capReasons.push`, `blocked =`, `.why +=`, `snap('…')` frame headlines | **34 sites** (7 in `queries.ts` — the breakdown; 19 frame headlines incl. `Victory`; 6 engine-invented disease names — "Malaria (relapse)", "Dengue (ADE)", "Tuberculosis (reactivated)", "Pneumococcal pneumonia", "Malaria (blood)", "Shingles"; 1 rare-banner append; 1 other) | **In `engine.json`** (198 sites → 181 messages). The UI renders frame headlines and breakdown prose through `engineText()`; only the templated rate ceiling still needs its number put back (`productionText.ts`). |
| **Composed arguments** — `pushLog`/`err` whose message is an identifier or a conditional | `pushLog(msg)` (produce), `pushLog(entryMsg)` (draw), and three ternary arguments (strike, tag, engulf) | **5 sites**, carrying ~10 distinct sentences | **Listed in `$meta.unextractedSites`**, pinned by the drift test and by a count assertion. Outside the catalogue until the engine emits ids. |
| **Log fragments from a helper** | `placeName()` in `effects.ts`: "the bloodstream", "{route} {step}", "the {organ} itself", "{organ} branch {step}" | 4 fragments, interpolated into 2 log sites | Uncatalogued; reach the player as `{placeName}` inside catalogued messages. Phase 3. |
| **Content-layer prose in view fields** | `banner` / `warning` / `rareBanner` carry `name`, `tell`, `why` from `events.json` | 38 fields | Content, not engine: translated with the content pack, like the diseases namespace. Not a catalogue gap. |
| **Keys the UI must map, not prose** | `drawn.__sentinel` texts "(mop-up)" / "(no new infection)", `lost.reason === 'attrition'`, "Pathogen X" | 4 | Sentinels and the novel name are handled; **`attrition` is not** — the Result screen shows a loss with no organ and no reason. UI item for CP5. |

The extractor's new rules carry their own controls
(`tests/equivalence/src/i18n-query-prose.control.test.ts`): a synthetic source makes every
shape fire, a `label:` that is an identifier is required NOT to (the permitted case), and a
composed argument is required to be listed rather than skipped. The `$meta` list of
unextracted sites is asserted equal to a fresh walk, and its count (5) is pinned so a new one
must be acknowledged in this entry.

### RULED 5 September 2026 (Shantanu): the five composed log lines stay PLAIN — and the Hindi consequence, stated explicitly

The log panel (CP5) renders the catalogue's templates for every log line it can match and
renders the five composed sites **plainly, not loudly** — no ⟪marker⟫. Two reasons, recorded so
the deferral is argued rather than inherited:

1. In a short driven Training game **8 of 14** log lines were composed sites (for-P2.5.md,
   "Piece 3 — CP5"), almost all the draw's entry line. A marker on more than half the log makes
   the panel unreadable in exactly the edition it exists to serve — it teaches nothing and costs
   everything.
2. Re-templating the five in the UI is the same shape as the neutralise-cost mirror (#52):
   patching a symptom in the wrong layer, with the same expiry date. The engine emitting ids is
   the real fix and it is Phase 3's. A day's work now buys a second workaround.

**What makes the deferral safe** is `tests/session/src/log-text.test.ts`: on recorded states it
asserts that the composed sites are the ONLY lines the catalogue misses, with a control, so a
new miss fails a test rather than hiding in the panel. The extractor's `$meta.unextractedSites`
count is pinned at five beside it.

**THE HINDI CONSEQUENCE, so the translation brief inherits a known list rather than a
surprise.** Until Phase 3 makes the engine emit ids, **these five log lines render in ENGLISH
in the Hindi edition**, whatever the catalogue says:

| Site (`packages/engine/src/actions.ts`) | The line, in the player's terms | How often |
|---|---|---|
| the draw's entry line | "Infection: *X* entered via the *Nose*" | **the most frequent line in the log** — once per arrival |
| `produce` | "B-Cell produced *n* *ENV* antibodies (*have*/*cap*)" | once per produce |
| `tag` | "Antibodies coated/tagged …" | once per tag |
| `engulf` | "Monocyte engulfed/chipped …" | once per engulf |
| `strike` | "… killed/struck the …" | rare — never occurred in the recorded corpus |

Everything else in the log — the spread's frame headlines, the crisis and rare event prose,
every rejection — translates through `engine.json`. The translator should be told the five
above are out of reach, and why, before starting; when Phase 3 lands the ids, this list, the
`$meta` list and `log-text.test.ts` go together.

### CLOSED by queue Q8, 30 September 2026: every line the engine writes reaches the catalogue. The engine does not emit ids

- **The five composed sites are one literal per sentence**: ten sentences, now catalogued
  (`actions.bCellProducedAntibod` and nine more). What the engine writes is unchanged, so the
  corpus did not move. `$meta.unextractedSites` is empty and pinned empty, and a new composed site
  fails by name (control `queue-q8-no-composed-log-site`).
- **`log-text.test.ts` pins NO misses**, over 565 distinct lines from 12 recorded games, where it
  pinned the five as the only ones. The five shapes stay as occurrence guards, each matched by its
  own entries.
- **`productionText.ts` is deleted** (#102).
- **The Hindi consequence table above is empty.** Every log line, refusal, frame headline and
  query label renders through the catalogue.

**What Q8 did not do, though the queue named it: the engine still writes English.** The UI
recovers each line's entry by matching, and the values inside a line come back as English text: a
cell's name, a place ("Lungs branch 2"), an invader's name. A Hindi sentence around them needs
each value translated in its turn, which is the problem ids would solve where it starts. Recorded,
not built: it is about 215 call sites, the catalogue's source of truth moving from the engine's
text into content, and the extractor's job changing with it, a change to argue before making.
**It needs a ruling on whether and when.** Until then the matcher is exact enough to pin: every
entry reaches itself, and no recorded line is ambiguous (#102).

**Ruled 30 September 2026 (Shantanu, *"Ok"*):** it is decided when the Hindi translation work
starts, which is when the values inside a line first need to be something other than English.

## 54. A generator's capability gap propagates to every instrument built on it: the harness was green over `net` without ever offering it

**Found 4 September 2026, while planning CP3.** Before residents were added to the offered ⊆
accepted harness (`tests/session/src/offered.test.ts`), the corpus it judges was counted per
action rather than in total:

| Action | Offers in 652 recorded command states |
|---|---|
| move | 56,814 |
| tag | 4,115 |
| produce | 2,118 |
| neutralise | 516 |
| engulf | 51 |
| snipe | 39 |
| strike | 20 |
| degranulate | 9 |
| nkkill | 5 |
| **net** | **0** |

**The harness had been green over `net` since CP1 without once checking it.** The corpus is
generated by the reference bot, and the bot never moves the Neutrophil (#1, the audit's
"self-sealing" line), so no recorded state has the Neutrophil standing on anything it can NET.
The harness's vacuity guard was global — more than 200 offers in total — and 64,000 offers of
other actions satisfied it while one action was silently absent. Residents were about to be
the fourth instance: in the same 652 states no resident ever left step 0, none was infected,
and `residentEatable` was never non-empty (#5), so `resengulf` and two of the resident reason
lines would have been unreachable from the corpus as well.

### The propagation, named

This is the **third instrument the same root cause has reached**, and each looked healthy on
its own terms:

1. **#1** — the bot never emits 8 of the engine's 27 actions and never moves the Neutrophil.
   A bot-capability finding.
2. **#47** — the coverage arms reachable only through those actions: a coverage blind spot,
   deferred with the bot to Phase 3.
3. **This entry** — the offered ⊆ accepted harness, built on the same recorded games, with
   `net` at zero offers. A harness blind spot.

> **The general form:** when a generator has a known capability gap, every instrument built on
> that generator inherits it, and each one looks healthy on its own terms. A global vacuity guard
> cannot see it — only a per-subject floor can. That is why the floor REPLACES the guard rather
> than joining it. *(Shantanu, 4 September 2026, at the CP3 ruling.)*

### The fix, inline, because it is the instrument

- **A per-action floor** in the harness: every action `offered.ts` can emit (`OFFERABLE`, 14 at
  CP3) must be offered at least once somewhere the harness looks, and the failure prints the
  per-action table. The global guard is gone.
- **Constructed states** for what the corpus cannot reach (`tests/session/src/constructed.ts`):
  found in the corpus and DRIVEN through the engine — the Neutrophil moved onto a pathogen it can
  NET; a resident patrolled up its branch to a virus. Never hand-built: every state is one the
  engine produced, and a search that finds nothing fails loudly. **This is the detail that
  matters** (Shantanu, at the CP3 review): *a hand-built state proves the UI agrees with our
  idea of the engine, not with the engine.* Only a state the engine produced can be the oracle.
- **Two controls.** The floor must FIRE on the corpus alone — `net` and `resengulf` at zero —
  which is also the proof that the constructed states are what covers them (the mustPass half:
  the floor is required to pass on purpose, with the constructed states, and to fail on purpose
  without them). And a resident over-offer (engulf offered on every invader in the organ while
  the resident stands at step 0, where #5 says nothing is ever eatable) must produce rejections,
  so the resident loop is known to be able to fail.

**What is NOT claimed:** the floor is at least one offer per action. A single offer proves the
harness looked; it does not prove the offer set is representative. The corpus still carries the
bot's shape, and the competent bot that would change that is Phase 3's (#6, brief §6).

**Disposition: FIXED INLINE at CP3** (the instrument rule, CLAUDE.md "when a control fires").

## 55. On Training, a kill by ANTIVENOM grants memory for the venom — the engine contradicts its own text, and it is Kartik's mechanic being contradicted

**Found 4 September 2026 at the S25 pass on the P2.5 batch** (Shantanu's item 6: "Russell's
viper venom arrived and the message suggested the body REMEMBERED it"). Investigated before
anything was assumed, by driving the engine: a Training game, Russell's viper venom forced into
play, an antivenom dose given. Memory before: `{}`. Memory after: `{ "Russell's viper venom":
true }`. The log's two consecutive lines:

> **Antivenom** given — Russell's viper venom neutralised instantly. These are borrowed
> antibodies (made in horses): fast, but they do not last and **your body learns nothing**.
>
> **Russell's viper venom defeated.** Memory cells for it now survive in your body — if it ever
> returns, your response will be immediate.

On Normal, nothing is granted. **The shape:** `killInvader` (`effects.ts`) grants memory on
Training for any killed disease whenever no other copy is on the board, and it does not look at
`by` — so `by === 'antivenom'` grants memory like a Monocyte's engulf would. The next arrival of
the same venom is then marked `remembered` at the draw (the "MEMORY RESPONSE" line and the
reveal's flag), and the memory response can destroy it **free**. Not a UI bleed: the UI reports
the engine's own flag. Not related to the memory kill used the same turn: memory is keyed by
disease. The only path to Shantanu's sighting is an earlier Russell's viper venom in that game
killed by antivenom, or a resumed save carrying the memory.

**Which half is right — ruled (Shantanu, 4 September 2026):** the TEXT. Antivenom is passive
immunity; it teaches the immune system nothing, and that is exactly why a second snakebite
needs a second dose. **Kartik designed that distinction deliberately**, and the engine's own
message states it correctly before the code does the opposite. This entry exists so that
nobody later "fixes" the mismatch in the wrong direction by softening the text.

**Disposition: DEFERRED TO PHASE 3, an engine change.** The engine is frozen for Phase 2, and
this changes play — a remembered venom destroyed free on a later arrival touches balance — so
it lands as a deliberate, isolated change measured against the corpus (the corpus WILL move:
any Training game with an antivenom kill followed by the same venom). The probable fix is one
condition in `killInvader`'s memory grant, `by !== 'antivenom'`; whether a memory response
should ever apply to a venom at all is Kartik's call at the same time.

**CLOSED 30 September 2026 by queue Q4** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.4), Kartik's option
(a): an antivenom kill teaches no memory, so the engine now does what its own log line says. The
fix is the one condition this entry named, `by !== 'antivenom'`. `queue-rules.test.ts` holds it on
five seeds in the port and the original as ruled, with the untouched original, which remembered,
as the control; control `queue-q4-antivenom-no-memory`. **Still open, and Kartik's:** the second
question above, whether a memory response should ever apply to a venom at all. The ruling of 5
September did not take it up.

**Ruled 30 September 2026 by Shantanu: never** (*"No I don't think it should right? Do whatever is
scientifically accurate."*). Built as queue Q11 ([`DEVIATIONS.md`](DEVIATIONS.md) #11): there is
no vaccine against a venom, and a venom meets no memory response, whatever memory a game carries.
Toxins keep their vaccines; whether every toxin in the deck has one licensed for people is worth
Kartik's check, and is not changed here.

## 56. The engine's invader id counter is not in `GameState` — a resumed game reuses ids, and every id-keyed path can then act on the wrong pathogen

**Found 5 September 2026, by the planning screen's headless walkthrough** (P2.5 item 12, block
a): the driver reloaded the page mid-game to check that a save resumes onto the planning
screen — it did — and two turns later the summary's rows counted **7** invaders while the
counts-by-type chips counted **5**. The figure's markers agreed with the rows. Reproduced in
Node with a simulated fresh process: `resetUid()` after a draw, then the next spread's
arrivals are `i1`, `i2` … — ids already in the body — and the board's node model, filtering a
group's members by id, puts the same invader in two groups (`hidden[i2, i1, i2]`).

**The cause.** `packages/engine/src/primitives.ts` hands out invader ids from a **module-level
counter** (`uid()`), which `newGame` resets and which nothing stores. A saved `GameState`
carries every id and not the counter. In the same process that is invisible — the counter
keeps counting — which is why the corpus, the property suite and 50-plus recorded planning
states never showed it. In a **fresh process** — a page reload, a phone unlocked hours later,
the packaged app relaunched — the counter starts at zero.

**Why it matters more than a count.** Every id-keyed path answers for the first invader with
that id: the attack rings (`snipe`, `nkkill`, `tag`, `neutralise`, `engulf` by `invaderId`), the
inspect sheet's rows, the memory response, antivenom's target. A player who resumed a game and
tapped a ring could act on a different pathogen than the one under their finger, and the
engine would accept it. **The newcomer test's resume path** (the protocol asks the tester to
lock and unlock the phone) would have walked straight into it.

**What the round-trip property cannot see.** `gamestate-round-trip` asserts that the state
survives JSON; the counter is outside the state, so the property is true and the game still
does not resume faithfully. The smaller true claim: **the state round-trips; the engine's
process does not.**

**Workaround, shipped in the session (the join that owns resume), 5 September 2026:**
`LocalSession.resume` reads the largest id the save carries — in the body, in the undo
snapshots, in a resident's `infectedBy` — and **advances** the counter past it, never lowering
it (the counter is shared by every session in the process). One id is consumed to read the
counter; ids need only be unique. `tests/session/src/resume-ids.test.ts` spans the join: the
**control** drives the engine alone after `resetUid()` and requires the collision, the check
resumes through the session and requires unique ids, and a third case holds that resuming an
old save beside a live game does not disturb the live game's ids.

**The real fix is Phase 3's and is an engine change:** the counter belongs in `GameState`
(and then in the relay's authoritative state, where the same reset would otherwise happen on
every server restart). It breaks the corpus by adding a key, so it lands with the other engine
changes, and the workaround and its test are deleted with it — the same expiry as #52 and #53.

**Disposition: OPEN — Phase 3 (engine). Workaround shipped in the session.** A save written
BEFORE today's workaround by a game that had already been resumed once may carry duplicate
ids; no such save exists outside the developers' own devices.

**CLOSED 30 September 2026 by queue Q5** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.5): the counter is
`g.idCounter`, in the state, so it resumes with the game and travels in the relay's; `resetUid` and
the session's `advanceIdsPast` are gone, and so is the relay's call to it. A save from before the
queue is carried forward on load (`migrateSavedGame`, ruled 30 September), its counter worked out
from the largest id it carries, in the same three places the workaround read. `resume-ids.test.ts`
now resumes REAL old saves, made by the untouched original. Control
`queue-q5-old-save-carried-forward`. The caveat above stands: a save already carrying duplicate
ids keeps them.

## Kartik's rulings on his open design questions — 5 September 2026, relayed by Shantanu

Recorded here beside the findings they close, and queued together in
[`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md) where they are engine changes, because
they will be measured against the corpus in one Phase 3 pass.

| Finding | Ruling | What happens |
|---|---|---|
| **#5** residents cannot act from the organ box | **Option (a), the wording changes, PLUS a mechanic:** a resident must step forward onto its branch to attack; it gets a **Recall** that returns it to its organ box (not to the bloodstream); a pathogen that reaches step 0, strikes and is removed means the player missed the intercept — **correct and expected** | Rulebook, study packet and quick reference corrected the same day (the setup line, the resident action table, the strategy tip, the packet's "already in position", the reference card). Recall is engine work — queue **Q6**, shape proposed there |
| **#4** antigenic variation unreachable | **Option (a):** let antibodies attempt trypanosomes | Engine change — queue **Q1**, balance re-measure against the corpus |
| **#18** degranulate at the Brain | **No change.** Kartik: it is a risk you live with. The real danger is worms; there can only be two per game, and on Hard they spawn at the organ but you still have three turns before damage, so degranulate may not be needed at all. Using it means accepting its cost | Nothing; the reasoning is the answer to a judge asking why |
| **#15** the Heart's 2-step branch | **Intended.** Kartik: pathogens travel from the bloodstream outward, so the heart is genuinely the quickest to reach | The rulebook's strategy section now carries "Watch the Heart" beside "Watch the Brain", so players know their most fragile organ |
| **#29** the Helper's free-action slot | **Remove the slot, conditional on a check** — Kartik's Helper effects (snipe range, the speed-up, antibody production) must be untouched, and free actions are NOT being added | The check is done: every Helper effect enumerated in the queue under **Q2**, none reads `g.free`. Removal is a view-key change, so it is engine work — queue **Q2** |
| **#13** Pathogen X's missing `TROPISM` entry | **Generalist on purpose** — a novel pathogen, nobody should know where it will go. **Declared**, not left as a lookup miss | Queue **Q3**: `"Pathogen X": "any"`, which changes no behaviour and breaks only the byte-identical table pin, so it lands with the pass |
| **#55** antivenom grants memory | **Option (a), fix it:** memory-on-kill checks the killer; antivenom kills grant nothing | Engine change — queue **Q4**, full suite and balance re-measure |

Two more rulings the same day, Shantanu's: the **mirroring convention is medical** (the liver on
the patient's right, the viewer's left — already built), and the **gut icon stays a stomach**.

*Landed 30 September 2026:* every engine change in the table, in the engine change queue
([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), "How it ran"; [`DEVIATIONS.md`](DEVIATIONS.md)
#10). Each finding above carries its own closing note.

## 57. Degranulate burns the organ from anywhere on its branch — the damage is keyed to the target's lane, not to where the fight is

**Found by Shantanu on the S25, 5 September 2026:** the Eosinophil degranulated at **step 1 of
the Brain branch** and the Brain lost a point of integrity. Confirmed in the engine before
anything was proposed: `packages/engine/src/actions.ts`, `case 'degranulate'` — after the 3
damage, `if (iv.zone === 'branch' && iv.organ && g.organs[iv.organ])` burns `g.organs[iv.organ]`
by one. The condition is on the **target invader's zone**, any step; the Eosinophil must be on
the same space, so the burn fires anywhere on the branch, and only the hub and the routes are
safe. Step 0 — the organ itself — is not what the code asks.

**The biology, which is the reason.** Eosinophil degranulation damages the tissue it happens
**in**. Releasing granule proteins on a lane is not releasing them in the brain. Kartik's ruling
of the same day that degranulate's cost is "a risk you live with" (#18) assumed the damage
happens where the fight happens — and today it does not: a worm met on its way in costs the
organ as much as a worm lodged in it.

**Disposition: OPEN — Phase 3, queued as Q9 in [`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md).**
Not fixed in Phase 2 (the engine is frozen; it is a rule change and it moves the balance
panel). The proposed rule: the burn applies when the fight is at branch step 0. Nothing in the
UI pretends otherwise meanwhile — the strike's own log line says the organ was burned, which
is true of what the engine did.

**One deliberate disagreement, recorded so nobody "corrects" it the wrong way (Shantanu and
Kartik, 6 September 2026).** The Eosinophil's cell card (`labels/cells.json`, `role`) says
degranulating burns "the organ it stands in". That is Kartik's ruling and the rule Q9 lands;
it is NOT what the engine does today, which burns the target's organ from anywhere on its
branch. The card is left as written on purpose. Until Q9 lands, the card and the engine
disagree, and the card is the one that is right. Do not edit the card to match the engine.

**CLOSED 30 September 2026 by queue Q9** ([`DEVIATIONS.md`](DEVIATIONS.md) #10.8): degranulate burns
the organ only when the fight is in it, at branch step 0. The card and the library's why box, left
as written on purpose, are true with no edit, and so are the printed quick reference and study
packet, which say the same. `queue-rules.test.ts` holds a fight at step 1 to leaving the organ whole
and one at step 0 to burning it, in the port and the original as ruled, with the untouched original
as the control; control `queue-q9-burn-where-the-fight-is`.

## 58. A rare event is bannered and never logged, so once its chip retires it leaves no trace — ⚠️ the premise was false: the engine logs it (corrected and CLOSED 30 September 2026, queue Q8)

**Found by the strip sweep, 6 September 2026.** `packages/engine/src/spread.ts`, `fireRare`:
it sets `g.rareBanner = { key, name, why, firedTurn }` and applies the event's effect (a new
invader, a damaged heart, dengue's ADE) and writes **no `pushLog` line**. Every crisis event
logs itself (`applyEvent`'s last line); the seven rare events, whose `why` is the best teaching
text in the content pack (molecular mimicry, the 1918 pneumonias, the hypnozoite), do not. The
strip's rare chip was therefore the event's ONLY surface, and `firedTurn` was set and read by
nothing, so the chip persisted for the rest of the game.

**Disposition: mitigated in the UI; the engine half is Phase 3's.** The chip now lives for the
one turn after the event fired (the sweep's rule: happening now). `rareLogLine`
(`packages/ui/src/play/effects.ts`) authors a log entry from `RARE[key].why`, dated to
`firedTurn`, and the log panel renders it as a UI-authored line (`LogLine.text`), so the record
survives the chip. The engine should log the event itself, in the same shape as a crisis event;
that lands with Q8, when the log emits ids rather than prose, and the UI-authored line is
deleted with it (queued in `ENGINE_CHANGE_QUEUE.md`'s workarounds table).

**⚠️ Corrected 30 September 2026, at queue Q8: the premise is false.** `fireRare` ends with
``pushLog(g, `<b>★ ${e.name}</b> — ${e.why}`, 'bad')``, the original's line 334, ported with it at
Task B5. **Measured:** in 600 driven Normal games 3 rare events fired, and all 3 were in the
engine's log and in the view. What is true is weaker: the engine keeps 60 lines and the view shows
40, so the line scrolls out in time, like any other. The UI's authored line therefore put **each
rare event in the log twice** until the engine's scrolled out. The claim was read from the code and
never measured, and no test compared the authored line with the engine's log.

**CLOSED by Q8, with no engine change**, since the change the queue waited for already existed:
`rareLogLine`, `LogLine.text` and the `log.rareEvent` string are deleted, and
`tests/session/src/engine-text.test.ts` pins one line per rare event, matched by its own entry
(control `queue-q8-rare-event-once`). The chip still lives for the one turn after the event.


## 59. The web build is not offline: nothing is cached on purpose, and a reload with no network does not render the app

**Found by the Gate 1 audit, 6 September 2026** (`tools/perf/gate1-audit.ts`, its offline
check; record in [`GATE1_AUDIT.md`](GATE1_AUDIT.md)). Gate 1 requires "works offline, fully,
with no network at all" ([`PHASE2_BRIEF.md`](PHASE2_BRIEF.md) §1). Measured on the app shell:
after a load, a turn plays with the network cut — the engine and the session are in the bundle
already loaded — but every asset fetched lazily fails: 20 board and panel images requested on
first use, the anatomy frame, the Nunito font; 23 distinct URLs, 14 of 14 images broken on the
command screen. A reload with no network loads the page from the browser's cache and the app
does not render.

**The cause is structural, not a bug in a component.** A Vite SPA has no service worker, so
the browser caches what its heuristics happen to keep and nothing is precached. The art is
fetched by `<img>` and `<image>` on first render of each icon, so a turn that first shows an
organ, an entry or a pathogen type fetches it then.

**Disposition: FIXED, ruled and built the same evening (Shantanu, 6 September 2026: "it
cannot ship unmet").** The service worker with a precache manifest (`vite-plugin-pwa`,
`generateSW`, `registerType: 'autoUpdate'`) precaches the bundle, the art at every scale, the
anatomy frame and the fonts at the first visit — 193 entries, 985 KiB — after which the app
loads and plays with no network and the reload works. The dev server does not register it;
`build:web` then `preview` serves the build, and the Gate 1 audit against it requires a reload
with the network cut to render and play a turn: met (`GATE1_AUDIT.md`). What follows is the
record of the recommendation as it stood before the ruling. The web fix is a service worker
with a precache manifest: the bundle, the art and the font precached at first visit, after
which the app loads and plays with no network and the reload works. It is one dependency and
one config block, and it changes the app's loading behaviour (a stale worker serves the last
build until the next visit), so it is not a component change and it needs the production build
(`vite preview`) to test, with the audit's offline check pointed at it. Phase 4's Capacitor
build bundles every asset inside the app and is offline by construction; the web build is
what P2.5 ships and what the newcomer test runs on. Until one of the two lands, the closeout
states the gate's offline item as NOT MET on the web build, in those words.


## 60. Text did not scale at all, and the Gate 1 audit had passed it: the check measured a proxy for the thing rather than the thing

**Found by Shantanu on the S25, 6 September 2026, one hour after the audit reported 200% text
green.** Android's font size at 200% changed the address bar and nothing on the page. Gate 1
says text scales to 200% without loss of content or function (WCAG 1.4.4); it did not scale,
which is a different failure from breaking and a worse one for anyone who needs larger text.

**The cause, in the code, before anything was proposed.** Every font size in the UI was a
fixed pixel number: 109 inline `fontSize: N` in `packages/ui`, 12 in the app shell, no
relative unit anywhere, no root size set. The viewport tag is the ordinary
`width=device-width, initial-scale=1.0` and there is no `text-size-adjust` rule, so nothing
suppressed scaling; there was simply nothing that could scale. A phone's font size setting
changes the browser's default font size, which only `rem`, `em` and percentages follow.

**The instrument's defect, which is the finding.** `tools/perf/gate1-audit.ts` tested 200%
text by re-running every screen at a 180 px viewport, the LAYOUT that doubled text produces
on a 360 px phone, and it found and fixed four real layout faults that way. It never asked
whether the text doubled. So it confirmed that the layout survives a thing that does not
happen, and it would have passed this build forever. The same shape this project keeps
finding (#51's cached green, #34's fitted threshold, C5b's self-regenerating oracle): a check
that measures a proxy has no way to fail on the property.

**Disposition: FIXED, both halves, the same day.** (1) The thing: all 121 font sizes are
`rem` (16 px root, so 13 → 0.8125rem), the piece grid's minimum column is `7rem`, and the
layout fixes stand. The board's SVG text is left in board units on purpose: it is the drawn
board at the board's scale, like the print, and the inspect sheet is its text surface; that
is stated here as a decision, not missed. (2) The instrument: the audit sets the root font
size to 200% on every load at the full 360 px width and, on every screen, requires each text
run's computed size to be at least 1.9× its size at 100% (listing by name any that is not),
and the layout to survive it. Its controls: a planted 13 px span must be flagged as not
scaling, a planted 0.8125rem span must not be, and a 600 px block must overflow; all three
fire before any screen is measured. The 180 px proxy pass is gone.

## 61. The rebuilt 200% audit measures a mechanism no Chrome-on-Android user has: #60 one level up, in the instrument built to fix it

**Found by Shantanu on the S25, 6 September 2026, on the shipped build:** Android's font size
at maximum still changed nothing in the game, one hour after `gate1-audit.ts` reported 836 text
runs reaching 1.9× at 200%. Investigated before anything was proposed, and not built.

**What the audit does.** It sets `document.documentElement.style.fontSize = '200%'`, an inline
style on the root. No user setting does that. Its EFFECT is the same as a browser's default
font size preference (desktop Chrome, Settings › Appearance › Font size; Firefox on every
platform): the root's initial size changes, so `rem` and `em` follow and `px` does not. That
is the mechanism the rem sweep (#60) made the app respond to, and the audit proves that
response. It is real, and it is not the phone's.

**What the phone does, to my knowledge of current Chrome for Android, stated as knowledge
rather than measurement.** Android's system font size scales native apps' text; Chrome's web
content does not follow it. Chrome exposes its own setting, Settings › Accessibility › Page
zoom (older versions: Text scaling), and that is a ZOOM: everything scales, `px` included, and
the CSS viewport narrows to match, so a 360 px phone at 200% lays the page out at 180 CSS px.
That is exactly the 180 px pass this audit ran before #60 and then removed as a proxy. So the
first instrument modelled the Android mechanism's layout (and could take scaling for granted,
because a zoom scales everything), the second models the desktop and Firefox mechanism, and
the setting Shantanu changed reaches neither, because no web page on Chrome for Android can.

**Plainly: the audit's mechanism is not the one a Chrome-on-Android user has.** It is green on
a property that matters on other browsers and says nothing about the phone. #60 called the
180 px pass a proxy and replaced it; the truth is that there are two mechanisms and the audit
should carry both: the 180 px layout pass for Chrome's page zoom, and the root-200% pass for
the default-font-size preference. Neither is built here — this entry is the report.

**Nothing in the app suppresses either.** The viewport tag is `width=device-width,
initial-scale=1.0` with no `user-scalable` or `maximum-scale`, so pinch zoom works; there is
no `text-size-adjust` rule anywhere (0 hits across the app and the UI).

**The two-minute check for Shantanu:** on the S25, Chrome › Settings › Accessibility › Page
zoom (or Text scaling) to 200%, with "Force enable zoom" on. If the game's text doubles
there, the app follows the mechanism Chrome-on-Android users actually have, and the earlier
180 px pass is the right instrument for it. If it does not, that is a new finding.

**The check's result (Shantanu, 6 September 2026, the shipped build, Chrome for Android,
Settings › Accessibility › Page zoom at 200%): the text doubled, and everything he checked was
still playable.** So both halves hold: the app follows the mechanism a Chrome-on-Android user
actually has, and the layout survives the 180 CSS px that mechanism produces. That is the
layout the 180 px pass measured, so the pass was the right instrument for this mechanism all
along; #60's error was calling it a proxy without asking what it modelled. Recorded as
stated: what he checked, on one phone, not every screen.

**Disposition: FIXED, both halves — the phone's by hand, the instrument's in P2.6's first
piece (6 September 2026).** The Gate 1 text item rests on two mechanisms, and the audit now
carries a pass for each, named for it: FONT200 (the root at 200% on a 360 px page: the
default-font-size preference, which no Chrome-on-Android user reaches and which is therefore
covered headless rather than by hand) and ZOOM200 (a 180 × 390 CSS px page at a doubled device
scale: Chrome for Android's page zoom). One layout auditor runs under both, and each layout
result records the width and root font size it measured at, so the record says what it
measured rather than only that it passed. Every check has a control both ways (eighteen, nine
pairs; Shantanu's ruling at the P2.6 kickoff). The run on the shipped build: 17 screens under
ZOOM200 at 180 px, **0** layout findings, the inspect sheet among them. `GATE1_AUDIT.md`
carries the numbers. The lesson stands as #60 stated it and this entry sharpened it: name the
mechanism a check models, and if a person can reach the property by a different one, the
check models that one too.

## 59, corrected: the phone's offline observation tested the network, not the worker

Shantanu's phone session had reported "offline play continues after load with only some
visuals missing" as matching the measurement. His later reading (6 September 2026, evening):
turning Wi-Fi off and reopening a page served from the PC over the LAN cuts the connection the
page came over, so what that tested was the network, not the service worker. Recorded as he
ruled: **the offline item is checked properly on the Android build, where the app is
self-contained**, and the phone-session observation is struck from the evidence. What stands
as the web build's evidence is the headless check on `localhost`: the worker active, a reload
with no network rendering and playing a full turn. (For the record, a worker installed on the
LAN origin during an online visit would serve that origin from cache too; nobody has tried
that on the phone, and the Android build is where it is settled.)

---

## 62. `pnpm verify` cannot see a whole class of CI failure: the generated coverage documents record POSITIONS, and any line inserted above an arm moves them

**Found by CI on PR #70, 8 September 2026**, and the shape is worth naming because the
verdict was not where the information was. The coverage GATE passed. Coverable branch
coverage was unmoved at 96.30% against a 95% target, the same 63 arms were deferred, and
every arm's recorded source text was still exactly right. What failed was the drift check
beside the gate, which regenerates the two documents and requires the committed copies to
match. Four numbers had changed: adding the `WHY` and `DERIVED` schemas to the content pack
pushed four `schema.ts` arms from lines 558, 567, 583 and 615 to 591, 600, 616 and 648.

**The property that makes this recur.** A line number is not a property of the arm. It is a
property of everything ABOVE the arm. So `docs/COVERAGE_EXCLUSIONS.md` and
`docs/COVERAGE_DEFERRED.md` go stale on *any* insertion or deletion in
`packages/engine/src` or `packages/content/src`, with nothing about coverage having changed
and nothing about the arms being wrong.

**Why it was invisible locally, which is the part that matters.** `pnpm verify` does not run
coverage, deliberately, because coverage is slow. So the branch was green on the maintainer's
machine and red on CI, and the standing rule — verify before commit — could not have caught
it. **A pre-flight check that cannot predict the gate it is a pre-flight for is not
wrong, but it is incomplete in a way nobody notices until it costs a round trip.** This one
had cost one.

### The fix, and why it costs nothing

`tools/ci/coverage-positions.ts`, `pnpm coverage:positions`, inside `pnpm verify`.

The documents already quote the source line beside every position, so the check is a
comparison they make possible themselves: read the file, take the recorded line, require the
source there to still start with the text recorded beside it. **No coverage run, no
instrumentation, no `coverage/` directory.** 232 entries across the two documents, in
milliseconds.

**It is a NECESSARY condition, not a sufficient one, and says so in its own output.** It
cannot see an arm that became covered, an exclusion that went stale in meaning, or a new arm
that should have been listed. Those need the real gate and CI runs it. What it catches is the
one failure mode that is both common and entirely mechanical.

### The four ways it could have been blind, and what was done about each

1. **Parsing nothing.** A regex matching no entries passes trivially. The counts are asserted
   against a floor set BELOW today's numbers, and printed per document and per file — read the
   instrument that reports coverage, not the one that reports a verdict.
2. **An empty recorded text** would match any line at all, since every string starts with the
   empty string. Asserted against rather than assumed absent. There are none today.
3. **A base name that cannot be resolved** is a failure, never a skip. `queries.ts`,
   `effects.ts` and `schema.ts` each exist twice in this repository, and a silently skipped
   entry shrinks the checked set invisibly.
4. **Guessing which files are instrumented.** The roots are read from
   `vitest.coverage.config.ts` rather than restated, so a root added there cannot leave this
   check quietly measuring the old set.

### The controls, and why two of them are one edit at opposite ends of one file

Three, all firing correctly on their first run.

| Control | Edit | Must |
|---|---|---|
| `coverage-positions-shifted` | one line PREPENDED to `packages/content/src/schema.ts` | go RED |
| `coverage-positions-untouched` | one line APPENDED to the same file | stay GREEN |
| `coverage-positions-unresolvable` | a recorded base name changed to one no instrumented file has | go RED |

**The first two are the matched pair, and the second is the one that does the work.** The
same edit at opposite ends of the same file: prepending moves every recorded arm below it,
appending moves nothing. Without the permitted half, a check that reddened on ANY source edit
whatsoever would satisfy the fail-control perfectly — and would then red on every commit until
someone removed it from `verify`. That is the standing rule's case, unchanged: *forbid X is
half a specification.*


---

## 63. A new USE of an existing content value is a new surface: 212 contrast findings from a colour the pack had carried, unchanged and trusted, for months

**Found by the Gate 1 audit's first run over the disease library, 8 September 2026**, and
recorded as its own instance at Shantanu's direction because the class is not the one the
audit was built for.

**What happened.** The library's rows carried a class badge, cream text on the invader family's
own colour from `FAMILIES.col`. The audit returned **212 contrast findings**, every one of them
that badge: the pack's family colours sit between **2.4:1 and 3.7:1** against cream, under the
4.5:1 that WCAG 2.1 SC 1.4.3 asks of text. The badge is now dark text with the colour as a bar
beside it, and the run after the fix is clean.

**The colours were not wrong and had not changed.** They are Kartik's, they are on the printed
board, and the app had used them for months — as **fills behind tokens and as lane strokes**,
where nothing is a contrast failure because no text sits on them. What was new was putting
**text** on one. The value was unchanged and trusted everywhere it already appeared; the
*use* was new, and a use is what a contrast rule is about.

**The sentence worth keeping, because it names why a passing check preceded a failing one.**
Minutes earlier a scripted read of the rendered index had passed: every name, every group, every
row present and in the right order. **A read checks that the words are there. The audit checks
that they can be read.** Both were working correctly and only one of them was asking the
question that mattered.

> **The rule, stated generally:** a new USE of an existing content value is a NEW SURFACE, even
> when the value is unchanged and is trusted everywhere it already appears. Reviewing the value
> tells you nothing, because the value is not what changed.

**Why it is a product finding and not an instrument one**, by the standing test: nothing
downstream depended on it being right. The audit measured correctly and reported correctly the
first time it was pointed at the surface. The defect was in the thing being built, it was fixed
before the piece landed, and the instrument needed no repair — which is exactly the case the
instrument-versus-product rule exists to keep out of the stop-the-line lane.

---

## 64. Three claims about one four-line function, each held briefly and each killed by a check rather than an argument

**8 September 2026.** Recorded at Shantanu's direction as a SEQUENCE rather than an outcome,
because the outcome on its own — "the shipped version has no regular expression in it" — reads
like a design decision, and it was nothing of the kind. It is where four rounds of checking
ended up. The three sites are the legacy harness's protocol reader and two extraction tools,
all spelling an inline-markup strip as a single-pass tag regex, all flagged by the same CodeQL
query that fired on a fourth site in PR #70.

**None of them was ever exploitable.** Nothing here reaches a browser and the inputs are this
repository's own catalogue. That is what makes the sequence worth keeping: with no pressure
from risk, the only thing driving each step was whether the last claim survived being checked.

### Claim 1 — "a second pass would find more." FALSE for this regex.

The alert is named *incomplete multi-character sanitization*, and the natural reading is that
removing an inner match splices the surrounding characters into a tag the pass has already gone
by. I wrote the test asserting it. **The test failed.** Brute-forced over every string up to
length 9 on the alphabet `< > a`, the old spelling is **idempotent everywhere** — a greedy
negated class already eats across any inner opening bracket, so there is nothing for a second
pass to find.

The whole measured difference between the old spelling and the replacement turned out to be the
**empty tag**, which the old class could not match and the new one can. One character class, not
a class of defect.

### Claim 2 — "a fixpoint loop is harmless belt-and-braces." Rejected by CodeQL, correctly.

Claim 1 had already shown the loop could not be doing anything. It was kept anyway, on the
reasoning that it made completeness structural rather than resting on an argument about greedy
matching — an argument I had by then got wrong twice.

CodeQL then flagged the loop as **"polynomial regular expression used on uncontrolled data"**,
and that is right: a linear pass inside a loop is superlinear in total, on input starting with
many opening brackets. **So the loop bought nothing measurable and cost the only complexity
concern in the file.** Deleting it was not a concession; it was what the first measurement had
already implied.

What replaced it is a **scanner with no regular expression at all** — one left-to-right pass,
each search resuming where the last stopped, linear by construction.

### Claim 3 — "a pattern built at runtime is not the flagged shape." FALSE.

Two regexes remained in the *test*, as the superseded spellings the scanner is compared against,
built with a constructor rather than written as literals. **CodeQL reads the string argument
too**, and flagged both.

Replacing them turned out to be the biggest improvement of the four rounds, which is the part
worth noticing. The oracle became a **second independent implementation** — an explicit
character-by-character state machine, a different algorithm from the index-jumping scanner it
checks. Comparing an implementation against the thing it replaced only ever proves you
reproduced the old behaviour. Comparing two independently written algorithms is a real
differential, and it is what licenses running it **exhaustively**: every string up to length 8,
both replacements, 9,840 of them with the count asserted so an empty walk cannot pass.

**And the oracle is itself controlled**, because a diff cannot see a defect both sides share: a
deliberately wrong stripper is required to disagree with the reference somewhere in that space.

### Claim 4, the smallest and the same shape — the offset in #65's fix

Carried here because it happened in the same change. Moving the string inventory's hand-typed
line-number note into its generator meant computing the offset, and the first version was
**checked only against whole lines**. Joined line 1 is not a whole line — it is the remainder of
the script tag's own line — so the check reported a mismatch on a file that maps perfectly. It
passed on the real input only because no listed entry sits on line 1. The control asking for a
line past the end of the file then caught a **vacuous match**: both sides read as the empty
string and compared equal.

### What this is a record of

Four claims, four checks, four corrections, on a function of four lines that was never at risk.
**Not one of them was settled by argument, and the argument was available and plausible every
time.** The standing rule says a check that has never failed is not known to work; this is the
same rule pointed at reasoning rather than at instruments.

The record: `tests/equivalence/src/strip-markup.ts` and its test carry all four in their headers,
so the next person to look at a four-line function does not re-derive them.

---

## 65. A hand edit inside a GENERATED document is deleted by the next regeneration, silently, and nothing can catch it because nothing knows it was there

**Found on 8 September 2026**, and not by looking for it. A change to the three tag-stripping
sites (#64) had to prove the generators it touched were inert, so both were re-run and diffed.
The i18n catalogue came back byte-identical. `docs/STRING_INVENTORY.md` came back **missing a
paragraph**: a correction note added by hand on 6 September, explaining that the line numbers in
its tables count from the start of the legacy UI file's script and that the real line is the
number shown plus 543.

The note was true, it was useful, and it was **not in the generator**, so it could not survive
one. It had lasted two days for the only reason such things last: nobody regenerated.

### Why this is worse than an ordinary stale document

**Nothing can detect it.** A stale generated file is caught by regenerating and diffing — CI does
exactly that for the coverage documents (#62). But a diff against a regeneration reports the hand
edit as *the thing to remove*, in the same shape as any other staleness. There is no signal that
distinguishes "this paragraph is out of date" from "this paragraph is the only copy of something
a person wrote". The correct action and the destructive one look identical.

**And this document is not regenerated in CI at all.** `string-inventory.ts` has a `--check` mode
that fails if the committed file would change, and it is wired into nothing. So the file can drift
in either direction unobserved. That is a separate gap and it is stated rather than fixed here.

### The rule

> **A generated document has exactly one author: its generator.** Anything worth saying in it is
> worth saying in the generator. A sentence added by hand is not a small exception — it is a
> paragraph with no backup, in the one class of file whose contents are periodically destroyed on
> purpose.

### The fix, and why it is more than moving a sentence

The note now lives in `string-inventory.ts` and is emitted with the document, so regeneration
preserves it (Shantanu, 8 September 2026: *"If the note belongs, it belongs in the generator"*).

**Moving it would not have been an improvement on its own.** A computed wrong number is worse than
a hand-typed right one, and the hand-typed 543 was right. So the offset is **derived from the
script's position and then CHECKED against every line the document lists**; when the check fails,
the note says the mapping is not uniform instead of printing a number that is wrong for most of
the table. A hand-typed constant could not have told anyone either way — and this file has **two**
script blocks, so a single offset holding for both is a fact about its layout rather than a law.

Seven tests, four of them controls, on synthetic documents: `tools/legacy/` is read-only by hard
rule, so a control that mutated the legacy UI file to break the mapping is not available even
temporarily. Both defects in the checking logic were found by those controls before the change
landed — see #64's fourth claim.

---

## 66. A screen whose whole nature is to appear ONCE is the one screen a shared browser profile can hide, and no total can say so

**Found by the Gate 1 audit's per-screen list on 9 September 2026**, the first run over the
first-encounter hints, and recorded as its own instance at Shantanu's direction rather than as a
fourth tick against the read-the-coverage rule. It is a narrower and sharper thing than the three
that preceded it in this sub-phase.

### What happened

The audit walks the app four times, once per text-scaling mechanism. The hint appeared under the
base pass and came back **NOT REACHED under all three scaled passes**.

The cause is that the four passes **share one browser profile**, so they share `localStorage`.
The hint's entire specification is that it appears **once per thing, ever**: the first pass
contacted the subject, the hint fired, the walk dismissed it, and the seen set was written. The
three passes after it were then measuring a screen that could not exist.

### Why this is not just another instance of "read the coverage"

The three earlier catches in P2.6 were of screens the walk *failed to reach* — the inspect sheet
reached only when the deck co-operated, a Continue button the walk could not click, an overwrite
confirm in a place the walk was not looking. In each, the walk was wrong and the app was fine.

**Here the walk was right and the app was fine.** The tap happened, the code ran, the state was
correct. The screen was absent because **the previous pass had legitimately consumed it**, which
is the feature working exactly as specified. There is no defect anywhere to find.

> **The general shape: a once-only surface is invisible to any instrument that runs more than
> once against shared state, and it is invisible in the way that looks most like success.** Every
> total stays green, because a screen that does not exist contributes no findings. A clean sweep
> over three passes that measured nothing is indistinguishable, from the totals, from a clean
> sweep over three passes that measured everything.

The audit's `scale`, `contrast` and `touch` counts were all zero across those passes, and would
have stayed zero if the hint had been unreadable, mis-sized, or invisible against its background
at 200% text.

### The one line that made it visible

`NOT REACHED` in the per-screen list — a deliberate finding pushed for a screen the walk could not
open, rather than an omitted row. That convention was added in P2.6's first piece for the inspect
sheet, and it is the only reason this was seen at all. **An omitted row and a clean row look the
same in a list; a NOT REACHED row does not.**

### The fix, and what generalises

The walk clears the hints key at the top of every pass, through the app's own storage key rather
than by wiping storage, so the save the later steps depend on survives. Recorded in the walk
beside the clear.

**What generalises is a question to ask of any new surface**, and it is cheaper asked than found:

> **Does this screen consume something when it is shown?** If it does, every instrument that
> visits it more than once needs that something reset, and the failure mode when it is not is a
> silent green.

Candidates already in this app: the goal dialog on a first game, the overwrite confirm, anything
gated on the memory of a previous visit. Two of those three have already produced a walk defect
in this sub-phase, which suggests the question is worth asking as a habit rather than as a rule.

### Two more defects on the same run, both in the product and both fixed inline

Recorded together because they came from the same list and one of them is a real product defect
that the totals also could not name.

1. **Help's `Named` helper serves eight entries that are NOT split into hint and rest**, and
   composing there rendered their catalogue key names into the page, which overflowed the layout
   at 200% text. **The totals said two layout findings and named neither screen**; the per-screen
   list named sections 2 and 3 immediately. A product defect, caught before it landed.
2. **An element handle held across a click detached**, once a tap could re-render the region it
   lived in, and threw the whole audit away rather than one step. An instrument defect. Handles
   are re-queried on every use now.


## 67. `extract-zip` left the tree with the puppeteer-core 25 bump, and an advisory accepted with no action closed without any action being taken

> ⚠️ **WRITTEN 13 September 2026, six days after it was first cited.** This entry was referenced by
> `CLAUDE.md` and [`SECURITY_NOTES.md`](SECURITY_NOTES.md) and did not exist in this file; #68 found
> the gap and reported it rather than guessing at its contents. **By Shantanu's ruling it is written
> from what those two citations already assert, and says nothing they do not.** It is not
> renumbered and it acquires no new meaning. The two citations agree, so the entry is a record of
> what they say rather than a finding made today.

### What the two citations assert

- **The advisory.** `extract-zip` ≤2.0.1, a high-severity symlink path traversal on extraction, with
  **no patched version**. It reached this repository transitively:
  `puppeteer-core → @puppeteer/browsers → extract-zip`.
- **Why it was accepted with no action** (from 4 September 2026). The vulnerable path runs only when
  puppeteer downloads and unpacks a browser. The perf and audit drivers never do: they launch the
  system Chrome through `executablePath`. There was nothing to patch to and nothing reachable to
  guard, and the only removal would have been dropping the instrument.
- **How it closed** (7 September 2026). The puppeteer-core 25 bump took `extract-zip` out of the
  lockfile. **No action was taken on the advisory itself**: the dependency that carried it simply
  stopped carrying it, so the acceptance had nothing left to cover.
- **What that made true** (8 September 2026). With `sharp` taken the same week, `pnpm audit` is
  clean. [`SECURITY_NOTES.md`](SECURITY_NOTES.md) holds that record, and `CLAUDE.md` says why it is
  a fact about one lockfile rather than a property: it must be re-checked whenever a listening
  process gains a dependency.

### What is worth keeping from it

An advisory can close by the dependency graph moving under it, with no decision anywhere. **That is
still worth one line of record**, because the next person to see the advisory in an old report
would otherwise have to work out whether it was fixed, accepted or forgotten, and those three need
different answers.

## 68. Two of the audit's three "numbers to beat" cannot be beaten or missed: the walk plays an UNSEEDED game, so its control and text-run counts vary run to run on an unchanged build

**Found on 9 September 2026, at the first change of P2.7**, by a run that came back green with
different numbers from the ones the handover document said to hold. Recorded as an instrument
finding under `CLAUDE.md`'s test — *does anything downstream depend on this being right?* — because
what depended on it was the next person's judgement about whether a polish change had cost
coverage.

### What happened

The P2.7 handover ([`for-P2.7.md`](for-P2.7.md)) carried, in bold: **"The audit's numbers to beat,
from the final P2.6 run: 843 controls and 2,243 text runs across 44 screens per pass."** The first
Gate 1 audit of P2.7, over a change that touched only inline style constants on four screens, came
back **848 controls and 2,336 text runs** — every check 0, no screen NOT REACHED, 27 controls
firing, offline met.

A styling change cannot add 93 pieces of text. So either the change did something unintended, or
the numbers are not what the document says they are.

### The measurement that settled it, and it is the negative control for the claim

**The audit was run twice against the same build with no code change between the runs.**

| | run A | run B | delta |
|---|---|---|---|
| controls measured | 848 | **843** | −5 |
| text runs measured | 2,336 | **2,267** | −69 |
| screens per pass | 44 | 44 | 0 |
| findings | 0 | 0 | 0 |

Run B reproduced the handover's own figure of 843 exactly, from a build the handover had never
seen. **The counts move on their own.**

Every screen in the delta is a **play** screen — the reveal dialog, planning, the command screen
and its sheets, the cell card, the pause sheet. Not one of the four Title-slot screens appeared in
it. The cause is [#40](FINDINGS.md): the engine calls global `Math.random()` in six places with no
injection point, and the walk plays a real game, so the card drawn, the dice and the spread differ
every run — and a different card is a different number of text runs.

### What is an invariant here and what is a sample

The distinction is the whole finding, because the audit reports both kinds in one block of numbers
and nothing marks which is which.

| Invariant — hold it | Sample — do not hold it |
|---|---|
| **44 screens** per pass, 46 under SIZE200 | controls measured |
| **no screen NOT REACHED** | text runs measured |
| every check **0** | text runs scaled |
| **27 controls** all firing the right way | |
| **offline met** | |

> ⚠️ **ADDED 13 September 2026: "no screen NOT REACHED" does not hold on every run either, and it is
> the same mechanism.** Two full runs against one unchanged build, at #69's fix: the first came back
> **NOT REACHED for the inspect sheet under SIZE200** ("no invader token tap opened the sheet") while
> the other three passes of that same run reached it; the second reached every screen under every
> pass. The inspect sheet's door is a tap on an invader token, and whether a tap opens it depends on
> where the unseeded game has put the invaders. So a NOT REACHED can be the deal, as a count can.
>
> **That does not demote it to a sample, and the difference is the point.** A count that moves
> needs no explanation; a NOT REACHED always does, and it is never dismissed. The rule for it:
> **reach the screen or explain it.** A re-run on the same build that reaches the screen is the
> explanation for a door known to depend on the deal, and only for such a door. The inspect sheet's
> token door is the one observed. Making that door independent of the deal is instrument work and
> is not done here.

The screen COUNT is stable because the walk visits a fixed list of screens; the counts WITHIN a
screen are not, because the game inside it is not the same game.

### Why the wording mattered rather than being pedantry

"Numbers to beat" invites two errors and it is the second one that is dangerous:

1. A count that came back lower is read as a regression, and someone spends a session chasing a
   phantom. Costly, and self-correcting.
2. **A count that came back lower for a real reason — a screen quietly losing half its controls —
   is dismissed as the variance everyone has learned to expect.** That is #66's silent green with
   a new door into it, and this time the door was held open by a sentence in the handover.

### The fix

The handover's sentence is corrected in place and marked, in the discipline this repository uses
for every other corrected claim; [`GATE1_AUDIT.md`](GATE1_AUDIT.md) gains the measured variance
beside the run it records, so its table is read as one sample rather than a floor. **The counts are
still worth printing** — a drop from 843 to 400 is not variance — so what changed is what they are
called, not whether they are reported.

**Seeding the walk is NOT the fix, and cannot be one here.** It would need a seed injection point
in the engine, which is [#40](FINDINGS.md) and an engine change, and engine changes are Phase 3's
(`PHASE2_BRIEF.md` §7). The honest instrument is one whose numbers are labelled for what they are.

### Found alongside, and not fixed because the fix is not mine to guess

**`#67` is cited by `CLAUDE.md` and [`SECURITY_NOTES.md`](SECURITY_NOTES.md) and does not exist in
this file.** Both cite it for the same thing — `extract-zip` leaving the lockfile with the
puppeteer-core 25 bump, 7 September 2026 — so the entry was described twice and never written.
`pnpm docs:check` cannot see it: it resolves relative markdown links, and a bare `#67` in prose is
neither. Reported rather than invented, because what the entry was meant to say is Shantanu's to
supply. **This finding is numbered 68 rather than 67 on purpose**, so that the two existing
citations do not acquire a second meaning.

> ⚠️ **SUPERSEDED 13 September 2026: #67 now exists.** Shantanu ruled that it be written from what
> the two citations already assert, without inventing a meaning or renumbering anything, and it is
> above. The paragraph is kept as written because it records the state that was found: an entry
> cited twice and never written, and invisible to `pnpm docs:check`, which resolves links and
> cannot see a bare number in prose. That blind spot is unchanged.

## 69. A service worker that fails to register takes the whole app down, permanently: the app starts, then a non-fatal background failure replaces it with the crash screen, and the crash screen's only exit reloads into the same failure

**Found 9 September 2026, at P2.7's first change**, by opening the shipped build in a browser that
could not fetch `/sw.js`. A **product** defect under `CLAUDE.md`'s rule, so it is filed rather than
fixed inline — but it is filed with a qualification on a published claim, which is why it is written
out in full rather than listed.

### What happens, in order

1. The app loads and **mounts correctly**. The Title screen renders.
2. On the window's `load` event, the injected registration script runs.
3. `navigator.serviceWorker.register('/sw.js')` **rejects**.
4. Nothing catches it, so it surfaces as an `unhandledrejection` on `window`.
5. `ErrorBoundary` listens for exactly that (`ErrorBoundary.tsx:98`) and takes it as a crash.
6. The Title screen is replaced by **"Something went wrong / There was no game in progress."**
7. The only control is **Back to the title**, which by ruling **reloads** — and the reload repeats
   steps 1 to 6.

**Observed, not reasoned:** the loop was driven twice and came back to the crash screen both times.
The wording of step 6 is itself the proof of step 1 — the boundary could only know there was no game
in progress because the shell had already mounted and told it so.

### The generated registration has no `catch`, and it is not ours

The script `vite-plugin-pwa` emitted into the build, as registerSW.js beside index.html, under
`injectRegister: 'auto'` (named here in plain text rather than as a path: it was build output, never
a file in the repository, and the fix below removed it from the build as well):

```js
if('serviceWorker' in navigator) {window.addEventListener('load', () => {navigator.serviceWorker.register('/sw.js', { scope: '/' })})}
```

A floating promise. The boundary is doing exactly what it was built to do — `for-P2.6-errors.md`
§2.1 added the two window listeners **because** React boundaries miss errors outside render, and
that reasoning is still right. The defect is the pairing: **a broad listener plus an uncaught
background promise means any failure anywhere in the page becomes a fatal application crash.**

### Why this is wrong on the merits, and not merely inconvenient

**Failing to become offline-capable is not a crash.** Every one of the game's rules, screens and
saves works without a service worker; what is lost is precaching, and the honest consequence of
losing it is that the next visit needs the network. The app's response to "you will not work
offline" is currently "you will not work at all."

### What actually triggers it, stated at the size it deserves

The trigger observed here was environmental — a sandboxed browser whose proxy refused the script
("An unknown error occurred when fetching the script"). **The response, however, is the product's,
and it is identical for every cause.** Real ones exist: a first visit where `/sw.js` fails to fetch
on a flaky connection (the school-wifi case the offline work exists for), Firefox private browsing,
a browser with site data blocked, an exhausted storage quota.

⚠️ **The S25 pass was NOT affected, and the reason is worth recording because it is also the reason
nobody had seen this.** `vite preview --host` reached from the phone by LAN IP is an **insecure
context**, where `navigator.serviceWorker` is not exposed at all — so the `'serviceWorker' in
navigator` guard is false, nothing registers, nothing rejects, and nothing crashes. The phone was
never offline-capable in those sessions and was never at risk from this either. *That is a platform
rule rather than something measured on his handset, and is marked as such.*

### Why no check caught it, and the half of that which is an instrument gap

`pnpm gate1:audit` carries the control **"an ordinary load shows no crash screen"**, and it passes.
It passes honestly: in the audit's own browser, on localhost, with a normal profile, the worker
registers, so **the failing condition never occurs in the instrument's environment.** The offline
arm then measures the path where the worker is *active* — it reports `serviceWorker: "active"` —
so the registration-failure path is not merely unchecked, it is the one state the offline check
cannot be in.

> **The shape, which is #66's with the polarity flipped.** #66 was a screen the instrument could
> not see because a previous pass had consumed it. This is a state the instrument cannot enter
> because its environment is too healthy. Both are green totals over something unmeasured.

**An audit arm for it is a gap and not a stop-the-line correction:** the instrument is not wrong
about what it measured, it simply does not measure this. Noted here rather than built, per
`PHASE2_BRIEF.md` §6's rule on additions.

### The qualification on a published claim, which is Shantanu's to rule on

[`P2_6_CLOSEOUT.md`](P2_6_CLOSEOUT.md) and [`for-P2.7.md`](for-P2.7.md) both state that **Gate 1's
capability bar is met**, and Gate 1 contains *"No unreachable state: no dead end, no control that
does nothing, no screen without an exit"* and *"Works offline, fully"*. Under a registration
failure the app has a dead end whose only exit returns to it. **Neither document is edited by this
entry**: whether the claim needs qualifying, and in what words, is a ruling and not a repair.

### The fix, when it is taken

Catch the registration failure — `injectRegister: false` with a registration in the shell that
handles rejection, or `injectRegister: 'script'` over a script that does. **Not** by narrowing the
boundary's `unhandledrejection` listener, which would trade this defect for the class of real
crashes §2.1 added the listener to catch. A control is owed in both directions: a registration
failure must NOT reach the crash screen, and a genuine unhandled rejection must still reach it.

### ✅ CLOSED 13 September 2026, by ruling, before any polish

**The ruling** (Shantanu): a registration failure must not reach the boundary at all; catch it
where registration happens; online-capable and not offline-capable is a **degraded** state, not a
failure; do not widen the fix into swallowing unhandled rejections generally; and make the
instrument able to enter the failing state, because a control that cannot reach it is not a
control.

**What closed it.**

- **Registration is caught where it happens.** `vite-plugin-pwa` no longer injects its script
  (`injectRegister: false`). Both shells call `packages/app/src/serviceWorker.ts`, which awaits
  `register` inside a `try`, returns `registered`, `degraded` or `unsupported`, and never rejects.
  A refusal writes one console line and the app carries on online. Under the dev server nothing
  registers, as before.
- **The boundary is exactly as strict as it was.** Its `unhandledrejection` listener still takes
  every other rejection, and the audit's existing control, an unhandled rejection reaches the crash
  screen, still fires.
- **The instrument can now enter the failing state.** Two new audit controls run in a fresh browser
  context with `register` made to refuse before any app script runs. The passes half: the app's own
  registration leaves it running, with no crash screen. The fires half, in that same state: the call
  the plugin used to inject, uncaught, does reach the crash screen, so a forced refusal that
  silently did nothing cannot pass.
- **Five unit tests**, both halves, one of them a control that the refusing container really does
  reject.

**Measured, in this order, because a control that has never failed is not known to work:**

| Build | old control: "an ordinary load shows no crash screen" | new fires half | new passes half | audit |
|---|---|---|---|---|
| **The defect**, rebuilt from a stash of the fix | YES | YES | **NO** | refused to run |
| **The fix** | YES | YES | YES | 29 of 29 controls; offline MET, worker active |

**The first row is this finding in one line.** The old control said YES against the defective build,
as it always had; only the new passes half could say NO. Offline is still met on the fixed build
with the worker active, which had to be checked, because the fix changed how the worker registers.

### Found while closing it: `pnpm docs:check` had passed a path that was never in the repository

The closure's first `pnpm verify` went red on this entry, correctly. It cited the plugin's generated
script by its path under the app's build directory, and the fix had just removed that file. **The
citation had passed on 9 September for no better reason than that a local build had put the file on
disk.** The build directory is gitignored, CI never runs `docs:check`, and any checkout without a
build fails it, which is what this closure's first run showed. A verdict that depends on untracked
local state is an instrument defect, so it was fixed inline under `CLAUDE.md`'s rule.

**The rule was measured before it was built:**

| What "exists" is taken to mean | References newly flagged, of 701 resolving on disk |
|---|---|
| tracked by git | **1**: a real source file not yet added, because `pnpm verify` runs before `git add` |
| gitignored | **0**, while a build file and a `node_modules` file both came back ignored when probed on purpose |

**So the rule is "gitignored"**, detected with `git ls-files --ignored --directory` rather than
`git check-ignore`. That choice was measured too: `check-ignore` stops with "beyond a symbolic link"
on any path through pnpm's symlinked `node_modules`, so it would have been blind to the directories
most likely to be cited by mistake. Two self-test controls: a code span naming a `node_modules` file
must fail with the new diagnostic, and one naming a new source file must stay green.

### Added 30 September 2026 (#93): what the replaced script also did

The plugin's injected script
was also the only thing that told a newer version's worker to take over (`registerType:
'autoUpdate'`). Without it the newer version downloads and waits until every copy of the app is
closed, and reloading does not bring it, measured. It was not noticed until the P3.6 session met an old
copy on 26 September (#93), and not traced here until 30 September. Update now restores the step under
the version refusal, and on the title whenever a newer version has downloaded (#93, both ruled).

## 70. The occlusion check's first run reported 109 findings, and every one was wrong: it asked whether text OVERLAPPED a fixed control, when the question is whether that control HIDES it

**Found 13 September 2026, building piece 1 of the play screen** ([`for-P2.7.md`](for-P2.7.md)
§10). An instrument defect on a check's first run, so it was fixed inline and before any number
from it was believed.

### What happened

The check exists so that the new floating close can never hide a line of text at the end of a
scroll, which no existing check could see: they measure clipping and overflow, not one element
covering another. Its first run, on a build where the floating close was placed correctly, came
back with 29, 30, 31 and 19 findings across the four passes.

**Read by screen and covering control rather than by total, none involved the floating close.**
Every finding was a modal's own button over page text: the goal dialog's Begin, the reveal
dialog's rows and Continue, the Settings confirms' Delete and Keep, the pause menu's buttons, and
the inspect sheet's Card and Got it. In each case the text was already hidden by the surface the
button sits on, a dialog's scrim or the sheet's own panel. The button overlapped the text; it did
not hide it.

### The shape, which is #60's

#60 was a check measuring a proxy for the thing it existed to measure. This is the same:
**overlap is a proxy for hiding**, and on any screen with a modal the two come apart completely. A
check reading the proxy fills its report with findings on correct screens, which teaches exactly
the wrong habit: discounting the next finding.

### The fix

Where a text run and a control overlap, the control is hidden for the moment of the test, and a
finding requires the text to be what is on top there once it is gone. A third control pins the
class the first run got wrong: text under a fixed button with a scrim between them must not be
flagged. The corrected check reports 0 across all four passes, and its fires half still flags text
directly under a button.

### Found alongside, in the other new instrument

The stack test's control expected a close that pops two levels to be caught on every nesting path,
and fired on its first run because one path cannot catch it: one level above the base, popping two
lands where popping one does, because the base is never popped. It is pinned in the stack test as a
blind spot with its own assertion rather than weakened until it passed.

---

## 71. A proposal claimed the inspect sheet "opens" the cell card, and it does only when the deal puts a cell beside a pathogen; and the ruled dock had no place for the one movement that is a button

**Found 13 September 2026, building piece 2 of the play screen** ([`for-P2.7.md`](for-P2.7.md)
§12 and §13). Both are in the thing being built, not in an instrument, so both are filed.

### The claim that was too strong

§12's choice 2 moved About this cell out of the dock and said where it went: "the inspect sheet
opens it today, and piece 3's Pieces drawer would too". **The first half is true only
sometimes.** The inspect sheet opens from a tap on a node, and it lists the cells standing there;
but a tap on a cell selects the cell instead, so the sheet shows a cell only when that cell shares
its node with a pathogen or a resident. On the main screen after piece 2, then, a player can reach
a cell's card only when the deal puts it beside something. The command bar's button reached every
selected cell's card, every time.

**Nothing is lost for good**: the cards are unchanged and piece 3's Pieces drawer is ruled to carry
the door. What is lost is the interval between piece 2 and piece 3, and the audit's "cell card"
screen, which became deal-dependent and is recorded NOT REACHED on a run whose deal gives no such
node. The proposal should have said "sometimes", and the ruling was taken on the stronger word.

### The movement the dock had no zone for

The dock's zones were drawn from the command bar's parts as measured, and one part of the bar was
not in the measurement's composition: **"Recall to bloodstream"**, a movement offered as a button
rather than a ring, for every cell but the B-Cell whenever it stands off the bloodstream. The
Monocyte and the Eosinophil already fill both row slots, so for them it has nowhere to go.

It is built for now as a row below the slots, so no action is lost, where it grows the dock for
those two cells and the audit's one-height check says so. **Its placement is a question for
Shantanu**, with the engine's own answer beside it: `recall` moves a cell from anywhere to the
bloodstream in one action (`packages/engine/src/actions.ts`), which makes it a movement with a
fixed destination, and "movement is on the board" is already ruled (4 September).

---

## 72. The inspect sheet's cell rows could not wrap, so at 200% page zoom their Card button sat past the edge of the screen, and no audit had ever looked at a sheet with a cell in it at that size

**Found 13 September 2026, by the Gate 1 audit's ZOOM200 pass on the second run of piece 2**
([`for-P2.7.md`](for-P2.7.md) §13). Three layout findings, all on the cell card screen: a "Card"
button at 136 to 196px of a 180px layout.

### Why nothing had seen it

The sheet's invader rows wrap; its cell rows did not, and their name button would not shrink, so a
cell name plus its Card button needed more than 180px. The defect was older than piece 2. What was
new was **coverage**: the audit reached the cell card through the command bar's button until piece
2 removed it (#71), so it never needed a sheet with a cell row open, and the "inspect sheet → cell
card" nesting path was NOT REACHED in the piece 1 audit. When piece 2's walk learned to keep trying
until a cell stood beside a pathogen, the first pass to reach that screen at 180px found it. The
same shape as #66 and #68: a clean total over a screen nobody had measured.

### Fixed inside piece 2, against the usual rule, and why

A defect in the thing being built is filed and waits its turn. This one was fixed in the same change
because the piece's own bar (§11) is every check at 0 under all four mechanisms, and the fix is the
invader rows' own pattern in the same file: the row wraps and the name button may shrink. The
decision is recorded here so it is visible, not taken quietly.

---

## 73. A selected piece chip's border grew from 1.5 to 3px, and at 200% page zoom the 3px it took from the name clipped "Alveolar macrophage"

**Found 13 September 2026, by the Gate 1 audit's ZOOM200 pass on piece 2's amended build**
([`for-P2.7.md`](for-P2.7.md) §14). One layout finding: the name on the Lungs resident's chip clipped
with an ellipsis, 122px of text in 120px, only while that chip was selected.

### Why nothing had seen it

The piece grid's names are one line with an ellipsis **on purpose**: the 5 September pass chose it so
fourteen chips of unequal names stay fourteen equal boxes. A clip is only a defect when the text does
not fit, and unselected the name fits a 180px layout by about 1px. Selected, the ring was a border 3px
wide instead of 1.5, which took 3px from the name. **No audit walk had ever selected a resident**; the
walk added for the dock's one-height check (the same day, for a different defect) was the first.

### The fix, and what it does not fix

The border stays 1.5px and the ring is an inset shadow, which draws the same orange and takes no
room, so the selected chip's name has exactly the unselected chip's width. Wrapping the name instead
was declined because it would undo the recorded equal-boxes choice. **What remains is thin:** at
180px the widest resident name fits by about 1px, so a slightly wider face could clip it again. The
grid is replaced by piece 3's Pieces drawer, whose layout is measured then. One visual detail changed:
a selected resident's double border renders as a single line, because a double border needs 3px to
show two; unselected residents already rendered that way.

---

## 74. "Offline — back in 2 turns": a dash a player reads, joined in code between two catalogue strings, where the no-dashes check cannot see it

**Found 13 September 2026, measuring planning for piece 4 of the play screen**
([`for-P2.7.md`](for-P2.7.md) §17). The measurement read planning's spent-cells line back as "Killer
T-Cell · Offline — back in 2 turns". Filed, not fixed: it is in the thing being built, and nothing
downstream measures with it.

### Where it is

`unavailableText` in `packages/ui/src/panels/InspectSheet.tsx` joins two clean catalogue strings with a
literal em dash, `` `${what} — ${when}` ``. It reaches three surfaces a player reads: the inspect sheet's
cell rows, a cell card's status line (opened from the dock or from the sheet), and planning's
spent-cells line. A scan of `packages/ui/src` and `packages/app/src` for a dash on every line that is
not a comment found this join and nothing else a player sees; the other hits are the dev shell's
heading and two check lines only the dev shell shows.

It came in with `c74ee3b`, on 4 September 2026, the day before the no-dashes preference was stated.

### Why nothing had seen it

`packages/content/src/no-dashes.test.ts` sweeps tables: the UI catalogue, the cell cards, and the
content prose the UI renders. Both halves of this sentence pass it, because each is a clean catalogue
entry. The dash exists only in the sentence the code composes, which no table holds, and the
`iw/no-hardcoded-jsx-text` rule reads text written in JSX, not a character inside a template literal.
The check's header says it sweeps "the surfaces the UI authors"; a sentence the UI composes in code is
one of them.

The join is outside the catalogue for the Hindi edition too: a translation of both halves would still
render the English em dash between them.

### The fix, and the question beside it

**The product fix is small:** the join becomes a catalogue template (for example
`inspect.unavailableWhen`, "{what}, {when}"), so the separator is swept and translated like every other
word. **The question is the instrument's reach, and it is Shantanu's:** whether the no-dashes check
should also read the string and template literals in `packages/ui` and `packages/app` source, with a
control that plants a dash in a template literal (it must fire) and one in a comment (it must pass).
Recommendation: the fix inside piece 4, which rebuilds the planning line this text sits in; the check's
reach ruled separately.

> ✅ **The product half FIXED inside piece 4, 13 September 2026**, as part of the recommendations
> Shantanu took ([`for-P2.7.md`](for-P2.7.md) §17 and §18): the join is the catalogue template
> `inspect.unavailableWhen`, "{what}, {when}", so the three surfaces read "Offline, back in 2 turns".
> **The instrument half is still open**: the no-dashes check reads tables, not code, so nothing would
> stop the same join being written again.

---

## 75. The offline check counted only `<img>` art, and piece 4 left the screen a turn ends on with none: its guard said not met on a build that had played offline cleanly

**Found 13 September 2026, by the Gate 1 audit's first run on piece 4's build**
([`for-P2.7.md`](for-P2.7.md) §18). The offline record showed two turns played with no network, every
step ok, no request failed and no image broken, and `met: false`, with `images: 0` both times.

### Why

`met` required at least one image on the screen the offline turn ends on, and counted images from
`document.images`, which holds only `<img>` elements. That screen is the next turn's planning, and until
piece 4 its pathogen list carried `<img>` icons, so the count was met by content nobody had chosen for
it. Piece 4 moved the list into a closed drawer and left the figure and the hidden board, both SVG
`<image>`: no `<img>` at all. **The guard was right to refuse.** A check that counts no art cannot say
the art is served offline, and the comment beside it, "a command screen that holds images", described a
screen the check was not sampling.

The same fact cuts the other way: **the board's art, most of the game's art, was never among the images
the check counted**, because it has always been SVG.

### The fix, in the instrument, inline

The check counts both kinds now: each `<img>` as before, and each SVG `<image>`'s URL fetched with the
network cut, which the service worker must answer. Two controls were planted in the offline control
block, one each way, and both said YES on their first run: an SVG image whose URL nothing precached is
counted broken, and one the build precached is not (44 controls, 42 before). Fixed inline because it is
the instrument, and Gate 1's "works offline, fully" rests on it.

**The re-run on the fixed instrument: offline met**, with 22 and 23 pieces of art counted on the screens
the two offline turns ended on, all of them SVG and none broken, and no request failed.

---

## 76. The phase-marker control went inert the moment the phase moved, because it looked for the literal "Phase 2"

**Found 21 September 2026, by `pnpm ci:selftest` during P3.1** — the first run of the harness after
`CLAUDE.md`'s marker moved to Phase 3.

### What the harness said

```
✗ docs-phase-marker    THE MUTATION DID NOTHING — this control is inert
```

### Why

The control existed because `CLAUDE.md` said *"Current phase: Phase 1"* through the whole first
session of Phase 2 ([`for-P2.7.md`](for-P2.7.md) and `CLAUDE.md`'s own note). Its mutation was
written as `t.replace('**Current phase: Phase 2**', '**Current phase: Phase 1**')`, which is exactly
the phase it was written in. When PR #92 moved the marker to Phase 3, the mutation stopped matching
anything, and a control whose mutation changes nothing checks nothing.

**The same staleness it was built to catch, in the control itself** — one level up, where nothing
was watching. The expectation had the same shape: it looked for `but the spec it names is
PHASE2_BRIEF.md`, so even a working mutation would have reported the wrong reason from Phase 3 on.

### What made it visible

**The harness reports an inert control as a FAILURE rather than a pass**, which is the only reason
this was a one-line fix rather than a silent hole:

> `if (mutated === original) { ... "THE MUTATION DID NOTHING — this control is inert" }`

That branch was written when the harness was, on the argument that *"an inert control is the worst
outcome: it reports nothing wrong while checking nothing"*. It had never fired before. **It is now
the second instrument in this repository to catch a defect in another instrument** (#42 was the
first), and it caught this one on the first run after the change that caused it.

### The fix, inline, because it is the instrument

The mutation reads the number out of the file — `/\*\*Current phase: Phase (\d+)\*\*/`, bumping it
by one — and the expectation no longer names a phase. It now fires in any phase, including the ones
after this.

### The rule this earns

**A control whose mutation is a literal from the document it guards has the same lifetime as that
literal.** Where a control targets something that legitimately changes with the calendar — a phase,
a version, a count — the mutation must be derived from the file rather than pinned to today's value.
Otherwise the control retires quietly at exactly the moment its subject starts moving, which is the
moment it is most needed.

---

## 77. The room handed out every member's credential twice over: in its own projection, and inside every engine view

**Found 21 September 2026, during P3.2**, in two steps. **Fixed in the same change**, because the
protocol decides what crosses the wire and this was the wire's defect.

### The credential

A `PlayerRef` authenticates nothing in principle — it is an opaque device-minted string — but it is
**the only thing a rejoin needs**: P3.1's room restores a member and their seats to whoever joins
with that member's ref. So in practice it is a credential, and whoever knows a member's ref can
become that member.

### Door one: the room projection

P3.1's `project()` put each member's `ref` in the room message broadcast to everyone. Any member
could read any other's ref and "rejoin" as them, taking their seats, in one message. **Found by
reading P3.1 while designing the wire format**, not by a test: no P3.1 test asked what a client
could learn, because P3.1 had no notion of a client.

### Door two: every view, found only by real data

With door one closed, the new wire suite — which plays a real game through the room and decodes
everything it sends — failed on its first run: *"expected '{"v":1,…"kind":"joined"…' not to contain
'p_one'"*. **The engine projects `captain`, `owner` and `apBudget` keyed by player id into every
view**, and the room had been giving the engine refs as player ids. Every view broadcast every
credential.

**The protocol suite could not have found this**, because it tests the wire on a constructed view,
being forbidden to import the engine (`protocol-no-implementations`). It took the suite where the
engine and the protocol meet, running on real views. The same lesson as the measurement that chose
the view's schema: **a constructed input tests what its author thought of.**

### The fix

- **Members are named on the wire by a public id** — their join order — in the projection, in the
  captain field, and as the target of `assignSeat`. A ref travels client-to-relay in `join` and
  nowhere else, and is never sent to a client.
- **The engine is given public ids as player ids** (`m<id>`), never refs. Nothing in the engine
  needs a player id to be secret or device-minted; it is a label.
- **Two controls**: `room-no-ref-in-projection` and `room-no-ref-in-view`, each re-opening one door
  and required to redden the test that watches it.

### What this does NOT make true

A ref is still a bearer token: anyone who learns one off a device can rejoin as that member. That
is acceptable for rooms entered by an invite code between people who know each other (brief §4,
ruling 2), and it is one more reason there is no public room.

---

## 78. Captain succession did not reach the engine, so a captain dropping mid-game stalled the table — CLOSED by ruling, 21 September 2026

**Found 21 September 2026, during P3.2**, reading how the engine enforces the captain while fixing
#77. **Not fixed**, deliberately: both ways of fixing it cross a line this phase has drawn.

### The gap

The room passes the captaincy to the next connected member when the captain drops (ruling 4). **The
engine holds its own copy** — `g.captain`, given once at `newGame` — and enforces it for the
allocation, *Begin command* and *End turn*. The unallocated Action Point pool also sits in
`apBudget[g.captain]`. Nothing keeps the engine's copy in step with the room's, so after a
succession mid-game **the new captain is refused by the engine**, and the table cannot move until the
old captain returns. That is exactly the stall ruling 4 exists to prevent.

**Pinned, not left in prose:** `packages/room/src/wire.test.ts`, *"KNOWN GAP #78"*, asserts the
engine's refusal as it stands, so closing the gap turns the test red and forces its inversion.

**Legacy had the same gap.** `tools/legacy/server.js` updates its room's captain in
`ensureCaptain()` and never the game's, so the LAN version would have stalled the same way. It was
never reached in play because a LAN table's captain rarely drops.

### The two fixes, and what each costs

1. **The room writes the engine's `captain` field, and moves the unallocated pool with it.** No new
   rule is invented — the engine takes its captain as configuration, and the room would keep that
   configuration true. **But moving the pool is an engine rule** ("unallocated AP sits with the
   captain") re-implemented outside the engine, which `CLAUDE.md`'s first hard rule forbids.
2. **An engine action, say `handOverCaptaincy`, applied by the room through `applyAction`.** The rule
   lives in the engine where rules live. **But it is an engine change**, and this phase's definition
   of done says the engine is unchanged. It would not break the corpus — the corpus never sends the
   new action — but it adds behaviour, and it would be measured and isolated the way v1.6 of the
   Phase 2 brief handled `apFor`.

**Recommendation: (2).** The pool's location is a rule, and a rule re-implemented in the room is the
exact failure the architecture exists to prevent. A small, isolated engine addition, with the corpus
proving nothing else moved, is the honest cost. **This is Shantanu's call**, because it amends the
phase's "engine unchanged" line.

### ✅ CLOSED, 21 September 2026 — fix (2), by ruling

*"For the ruling happy to go with your recommendation."* The engine gained one action,
`handOverCaptaincy` ([`DEVIATIONS.md`](DEVIATIONS.md) #7), and the room sends it whenever succession
changes the captain during a game. The known-gap test was inverted exactly as it was written to be:
it now asserts that the new captain can begin command after the old one drops, that every client's
view shows the engine's new captain, and that the unallocated pool carries over.

**What the fix found on its way in, all instruments doing their jobs:**

- **The engine's string catalogue drift test failed** — the new error string had no catalogue entry.
  Regenerated with its own generator; the diff was exactly one message and two call sites.
- **`coverage:positions` failed** — inserting the action moved every recorded coverage position
  below it. Regenerated with `coverage:all` and `coverage:gate`, which pass.
- **Two multiplayer coverage arms are now covered** that nothing reached before, by the new
  confinement tests: *"Only the captain can confirm allocation"* and one arm of *"Only the captain
  ends the turn"*. The deferred multiplayer list is **20, from 22**.

---

## 79. Undo in a room would unwind whichever move came last, possibly another player's

**Found 24 September 2026, during P3.4**, designing what `RelaySession` reports for undo. **Resolved in
the same change by refusal**, not by a fix: a fix would be an engine change.

The engine keeps **one undo stack per game** (`g.undo`), pushed before every undoable action and popped
by `undo`. In single player that is the player's own history. In a room, two players moving in the
same command phase push onto the same stack, so an `undo` from either unwinds the last move made by
**anyone**, including the other player's, action points included. The session-level undo rule
(moves only, ruled 4 September 2026) cannot help, because it is `LocalSession`'s bookkeeping and the
stack underneath it is shared.

**What was done:** the room refuses `undo` before the engine sees it, with a new protocol code
`undoIsSinglePlayer`, and `RelaySession` reports undo as unavailable with a new reason,
`multiplayer`. Pinned by a room test and by the `room-undo-refused` control.

**What is owed:** the play screen's dock words an unavailable undo by its reason, and has no words for
`multiplayer`: its type was widened so the build compiles, and it falls back to the "no moves" line.
No multiplayer screen exists yet, so no player can reach it; **P3.7 owes the wording**. A per-player
undo stack would be an engine change and is not proposed.

### Superseded 27 September 2026 (protocol v4): undo, played together, by ruling

Undo was ruled for games played together after the P3.6 session. The room still refuses an undo
that could take back another player's move, which is what this entry found: it allows one only for
a player's own moves while nobody has acted since (`nothingToUndo` otherwise), and the refusal code
`undoIsSinglePlayer` is gone. The points come back with the moves, which needed the engine change
this entry did not propose (#95, [`DEVIATIONS.md`](DEVIATIONS.md) #8). The `room-undo-refused`
control became `room-undo-own-moves-only` and `room-undo-ends-when-others-act`.

---

## 80. `advanceIdsPast` reads the undo snapshots under a key the engine never writes — FIXED 25 September 2026

**Found 24 September 2026, during P3.4**, moving the function into `@immunity-wars/session-core`.
**Not fixed**: it is unreachable today, and the move was proven byte-identical, so a behaviour change
belongs in its own change.

FINDINGS #56's workaround advances the engine's invader-id counter past every id a game holds: in the
body, in the residents, and **in the undo snapshots**, which it reads as `snap.invaders`. The engine's
`UndoSnapshot` stores them as **`inv`** (`packages/engine/src/state.ts`). So the snapshot half has
never read anything since it was written on 5 September.

**Why nothing has gone wrong:** a snapshot only matters if an invader that exists ONLY in a snapshot
(killed this phase) is restored by an undo after the counter was advanced. `LocalSession` makes undo
unavailable after resuming mid-command, which is the only time it advances the counter
(`resumedMidCommand`); the room refuses undo (#79). Both doors are shut, so the dead half guards
nothing that can happen.

**Proposed:** read `inv`, one word, with a test that an id held only in a snapshot is advanced past.
It can only ever advance the counter further, which is always safe, since ids need only be unique.
Worth taking before either door opens.

**Ruled 25 September 2026: take it** (*"I will go with your recommendations on each"*), as its own small PR after P3.5's.

### ✅ FIXED, 25 September 2026

`packages/session-core/src/ids.ts` reads `snap.inv`. **The test takes its snapshot from the engine's
own `pushUndo`** on a real game, not a hand-written one, because a hand-written snapshot would only
test the key its author believed in, which is exactly the belief that was wrong.

**The test's first version passed on the unfixed code, and was not trusted.** It killed the one
invader of a game that had only one, `i1`. `advanceIdsPast` spends one id reading the counter, so an
id just one above the body's highest is passed by accident, and the defect could not show. The test
now plays until at least three invaders are in the body, kills the two highest after the snapshot,
and asserts the gap is more than one before it checks anything. On the unfixed code it then failed
as it should: the counter handed out `i2` while the snapshot still held `i3`.

**Control:** `ids-undo-snapshot-key` makes the loop read nothing again, and the test goes red.

---

## 81. A seat reassigned mid-game never reaches the engine's `owner` map, so every view names the old holder

**Found 24 September 2026, during P3.4**, by a probe written after #78 to ask whether the room's other
mid-game changes reach the engine. **Recorded, not fixed.**

`assignSeat` (ruling 4: the captain hands an away member's seat to someone present) changes the ROOM.
The engine was told the owner map once, at `newGame`, and is never told again. Measured on a
two-player training game: after the captain took the Neutrophil from an away member, the engine's
`owner` still read `{"bcell":"m1","neutrophil":"m2"}`, and so does every view the table receives.

**What is not broken:** the engine does not enforce `owner` (ownership is the room's, `room.ts`), and
action points are spent from the ACTING player's budget, so the new holder can move the piece and pays
for it themselves. The game plays.

**What is wrong:** anything that reads `view.owner` to answer "whose piece is this" is told the old
holder. The room projection has the truth.

**Open alongside it, unmeasured:** a member who JOINS mid-game is not in the engine's `players` list,
and whether the captain's allocation can reach them has not been tried. That is P3.6's coverage-arm
work.

**Options:** (1) the multiplayer screens read ownership from the room projection and never from
`view.owner`, with no engine change; (2) an engine action for seat handover, like `handOverCaptaincy`
(DEVIATIONS #7), which is an engine change. **Recommendation: (1), decided at P3.7**, when there is a
screen that reads either.

**Ruled 25 September 2026: (1)** (*"I will go with your recommendations on each"*), now rather than at P3.7: the multiplayer screens take
ownership from the room's projection, never from the engine's `owner`. No engine change.

---

## 82. `room-no-downstream` refused the edge the P3.4 ruling requires, because its pattern had no trailing slash

**Found 24 September 2026, during P3.4**, by the first real import of `@immunity-wars/session-core`
from the room. **An instrument defect, so FIXED INLINE** (`CLAUDE.md`, "fix inline if it is in the
instrument").

The rule forbade the room from reaching `^packages/(ui|app|server|session)`. With no trailing slash,
that pattern also matches **`packages/session-core`**, so `pnpm boundaries` went red on
`room.ts → session-core` — the shared builder the ruling of 24 September requires the room to use.
It is #41 and #42's family: a boundary rule wrong about what it permits, which no failure control can
see, because forbidding more only makes a failure control pass harder.

**And the rule had never had a failure control either**, from P3.1 until now. Both halves are now
pinned in `tools/ci/selftest.ts`: `boundaries-room-downstream` (must fail) and
`boundaries-room-session-core-permitted` (must pass). `session-no-downstream` had the same missing
slash, harmlessly, and has it too now. The new package got its own rules
(`session-core-no-downstream`, `session-core-no-node-builtins`) and `ui-app-no-engine` now covers it,
each with a control.

---

## 83. One UI test failed once under a forced concurrent run, and never again: unexplained

**Seen 24 September 2026, during P3.4**, in one of the two forced concurrent runs (`pnpm turbo run
test --force`) the toolchain battery asks for. It did not reproduce in three reruns. **The test's name
was not captured**, which is the defect in how it was watched, and why this entry exists: the next
sighting must record the name and the assertion. Whether it has anything to do with P3.4's changes
is not known. Unexplained, and recorded as that rather than as noise.

---

## 84. A phone that lost its signal would have stayed "present" at the table for up to hours: the P3.4 relay never pinged anyone

**Found 24 September 2026, planning P3.5**, by asking what the relay sees when a phone goes out of
signal rather than closing its connection. **Fixed in P3.5**, because Gate A depends on it.

The P3.4 relay learned that a member was away only from the connection's close. A phone that closes
the app sends one. **A phone that loses its signal sends nothing**, and the relay's side of the
connection stays open until the operating system gives up on it, which by default can take hours.
Until then the room would show that player present, the table would wait for them, and the captain
could not hand their seats on, since the room only lets an AWAY member's seats be reassigned. That is
Gate A's "a player who drops … does not block the table", failed in the commonest way a phone drops.

**The fix:** the Node adapter pings every connection every 20 seconds and ends any that has not
answered the previous ping, which marks its member away through the ordinary close. So a silent
phone shows as away within about 40 seconds.

**Proved by** `packages/server/src/node.test.ts`: a real client that never answers pings is shown
away within a few heartbeats, while one that answers stays present. **Control:** `node-heartbeat`
removes the ending and the test goes red.

**Why P3.4 did not catch it:** every P3.4 test closed its connections cleanly. A silent connection is
the case no test had built.

---

## 85. "No access log" was not "no addresses": Caddy's error log wrote down the address of whoever's request failed

**Found 25 September 2026, deploying P3.5**, by checking the live server's logs for addresses after
the first games were played through it. **Fixed the same day**, because the players are children
and an address is personal data under the DPDP Act (`CLAUDE.md`, "No personal data").

The setup gave Caddy no `log` directive, so it wrote no access log, and the setup script and
`SECURITY_NOTES.md` said so as if that settled it. It did not. **Caddy's error log records the whole
request that failed**: the client's address, port and headers. The first deploy's premature check
got a 502, and that one line put this PC's address into the server's system journal. No player had
connected, so no child's address was ever written; the only address recorded is the maintainer's.

**The fix** (`packages/server/deploy/setup.sh`): every log Caddy writes passes through a filter that
deletes `request>remote_ip`, `request>client_ip`, `request>remote_port` and `request>headers`
before it is written. The error itself, its status and its cause are kept.

**Proved both ways on the live server**, with the relay stopped for a few seconds so that Caddy
would log a 502 on purpose: before the fix the error line carried `remote_ip`, `client_ip`,
`remote_port` and `headers`; after it, the same line carries its status and no address but the
relay's own `127.0.0.1`.

**Found on the way, and fixed in the same change:** the setup wrote the new Caddy configuration in
place and validated it afterwards. A configuration that failed validation would have been left
live, and Caddy would have failed to start at the next restart, which the 03:30 update window makes
certain sooner or later. It now validates the new file beside the live one and swaps it in only
once it passes.

**Still owed:** nothing re-checks this. A future Caddy release could add a field carrying an address
under a new name, and the filter, which deletes named fields, would not see it. The check above is
recorded in `SECURITY_NOTES.md` to be repeated after any Caddy upgrade.

---

## 86. A member who joins after the game starts can be seated and can never act, and cannot take the captaincy either — FIXED 25 September 2026

**Found 25 September 2026, during the Phase 3 brief review**, by playing it through the room.
**Recorded, awaiting a ruling** ([`PHASE3_BRIEF_REVIEW.md`](PHASE3_BRIEF_REVIEW.md), R2).

**Measured:** A and B start a game; B drops; C joins, and the room hands C the board; the captain
hands B's Neutrophil to C, which the room allows. Then `allocateAP` to C is refused by the engine with
*"Unknown player."*, while the same allocation to B is accepted. The engine fixes its list of players
at `newGame`, and C is not on it, so C holds a seat that can never have an Action Point.

**The same check refuses `handOverCaptaincy` to C** (`actions.ts`, *"Unknown player."*). If the
captain drops and C is the next member in join order, the room names C captain and the engine keeps
the old one, which is the stall FINDINGS #78 fixed, back for anyone who arrived late.

**Whose defect:** P3.4's room. It was made to hand a latecomer the board *"since the captain may seat
them in an away seat"*, for a case the engine refuses. No test asked whether the latecomer could then
act: the tests stopped at the board arriving.

**Options** (the review's R2): (a) the room refuses new members once the game has started, with the
existing `lobbyClosed` code, so no protocol change, while rejoining is unaffected; (b) an engine
action that adds a player mid-game, a second deviation beside DEVIATIONS #7. **Recommendation: (a).**

### ✅ FIXED, 25 September 2026 — (a), by ruling

*"Yes (a)."* Once a game has started, the room refuses a join from anyone who was not in it, with
`lobbyClosed`; a member rejoining is unaffected and gets their seats back. P3.4's test that a
newcomer is handed the board is inverted: the newcomer is refused and shown nothing, and its twin
holds that a member who dropped still gets back in. The test failed on the old room first. Control:
`room-newcomer-refused`. Building it found #87.

---

## 87. A connection the room refused stayed attached to the room, and heard everything said in it

**Found 25 September 2026**, building #86's fix, by asking what a refused newcomer's connection
receives afterwards. **Fixed in the same change.**

The hub attaches a connection to its room **before** the room rules on the join, so that the room's
answer, a welcome or a refusal, can reach it. It never detached one the room refused. So a refused
joiner went on receiving every broadcast of a room it was not in: the room's projection, its
members' names, and every view of the game. **Measured:** after being refused, the connection
received the board the next action produced.

**It predates #86.** P3.4's room already refused joins to an ended game (`gameEnded`), and those
connections stayed attached the same way. No test had asked what a refused connection hears next.
The deployed relay has the defect until the next deploy; it is reachable only by someone who has
the room's code, and before today's fix only once a game had ended.

**The fix** (`packages/server/src/hub.ts`): after the room rules, a connection whose ref is not a
member is detached. **Proved** by a hub test in which a refused joiner hears nothing more while the
game goes on, with a twin that an accepted member keeps hearing the room. Control:
`hub-refused-join-unbound`.

---

## 88. `RelayRoom` lost the reason a room was refused, and could lose a player's Leave to the close that followed it

**Found 25 September 2026**, building P3.7's way in, by asking what the player is told in each case.
**Both fixed in the same change**, because the way in cannot word a refusal it is never given, and
its Leave button says the seats go back.

**1. A refusal by closing arrived as "the connection was lost".** The relay refuses a busy relay
(`busy`) and an address guessing codes (`slowDown`) by closing the connection with a reason and
sending nothing (the hub's `CLOSE`). `RelayRoom.create` and `join` rejected with
`RelayError('closed')` and dropped the close code, so a child told to wait a few minutes would have
read that the line had dropped, and tried again at once. **Fix:** `RelayError` carries `closeCode`,
and the way in chooses its words from it; a connection that never opened says *could not reach the
game* rather than *lost*. **Proved** by a test against real sockets on a relay with its limits
lowered: busy and slow-down each reach the caller with their close code. Control:
`relay-entry-close-reason`.

**2. Leave, then close, could lose the Leave.** `leave()` sent asynchronously (every frame is gzipped
first) and returned nothing, so a caller that closed the connection straight after closed it before
the message went. The player stayed in the room as away, holding seats that the lobby had just told
them were given back. **Fix:** `leave()` returns a promise that settles once the message has gone.
**Proved** by a test that leaves and closes at once: the player is gone from the room and the seat is
free; with the old `leave()`, the test times out with the player still there. Control:
`relay-leave-sent-first`.

**Neither was reachable before P3.7**: nothing called either path except the tests, and no test
asked what a refused caller was told or whether a Leave followed by a close arrived.

---

## 89. Played together, the play screen dropped the views that arrived during a spread, and its own tail check failed on a correct game

**Found 25 September 2026**, walking P3.7 piece D to a Result with three players, by the play
screen's own check: on the screens of the two players who were not captain, the renderer's half of
`burst-tail-authoritative` reported *"tail !== authoritative view: FAIL — the burst is NOT safely
skippable"* on several spreads of one game. The captain's screen never did. **Fixed in the same
change**, because the check is an instrument that fired on a correct game (CLAUDE.md: fix inline
if it is in the instrument), and the same cause was losing what the screen shows.

**Why.** The screen holds back the views that arrive while a spread animates, so the panels do not
change under it, and it kept only the latest. Alone, exactly one view arrives during a spread: the
one it ended in. Played together, the captain taps through the spread and the captain's device
draws the next card while the others are still animating, so a second view arrives before their
spread ends. Keeping only the latest:

- **the check compared the spread's last frame with the next turn's draw**, and failed;
- **the views in between were never shown**: the screen went from before the spread straight to the
  next draw, and worked out that draw's arrivals against the state from before the spread, so
  anything the spread itself had made counted as having just arrived.

**The fix** (`packages/ui/src/play/viewQueue.ts`): every view is kept, in order, and shown one at a
time once the frames are done; each spread's last frame is checked against the view that spread
ended in, the first to arrive after it. Tested on the orders a table produces (a draw mid-spread,
and a whole next turn and its spread before this one finishes). Controls: `view-queue-own-tail`,
`view-queue-every-view`.

**Proved in the app, both ways:** the same three-player walk to a Result reported the failure on
the old code and none on the new; and with the check made to fail on purpose, all three screens,
the captain's included, reported it on every spread, so the check does run on every spread and is
not silent for lack of running.

**The standing invariant is untouched.** `burst-tail-authoritative` at the engine and the session
held throughout; it was the screen's reading of it that assumed nobody else acts during a spread.

---

## 90. A double tap on the play screen's one advance button does the next step too: "Command your cells" twice ends the turn

**Found 25 September 2026**, by a walkthrough script that tapped the advance button again while the
relay's answer to its first tap was on its way, and ended a turn it did not mean to. **Measured in
SINGLE PLAYER**, where it matters most, on the development PC in headless Chrome at 360 × 740: a
real pointer double tap on *Command your cells* ended the turn at once, the spread playing with every
Action Point unspent, **at every gap tried: 80, 150, 250 and 400 ms**. A child's double tap is well
inside that. There is no undo past a spread. **Recorded, not fixed: it is a product defect, and
predates Phase 3.**

**Why.** The play screen's bottom button is one element whose step changes with the game: *Plan
your turn*, *Command your cells*, *Confirm the plan*, *End turn*. The first tap's step completes
before the second tap lands (at once alone; in about one round trip together), so the second tap
lands on the next step. The same button also shows *Command your cells* for about one frame after a
draw, before the arrivals stage replaces it, measured in the page at 10 ms.

**Proposed** (for a ruling): the advance button ignores a tap for about half a second after its step
changes. The steps a double tap would skip into are the costly ones, *End turn* above all.

### ✅ FIXED, 25 September 2026, by ruling (*"Agree with your recommendation"*)

The advance button ignores a tap within half a second of its step changing, or of its becoming
tappable (`packages/ui/src/play/stepGuard.ts`, applied in `AdvanceButton`). Timed from the change,
not from the first tap, so the one-frame flash after a draw is covered too, and so is a step that
changes because another player acted. **Measured both ways in single player**, the same double tap
on *Command your cells*: at gaps of 80, 150, 250 and 400 ms the player is left in command with their
points; at 800 ms the second tap still ends the turn, so a deliberate tap is not lost. Control:
`step-guard`.

**The instruments that press the button were changed with it**, because a driver that taps the moment
the step appears is now ignored and then measures the wrong screen: the Gate 1 audit, `measure.ts`
and `measure-full.ts` wait out the guard before tapping it. **The Gate 1 audit, re-run on the build
with the guard:** 44 controls all firing the right way, 60 screens per pass (62 under SIZE200),
none NOT REACHED, every check 0, nesting 33 checked and 0 wrong, offline met: the bar of P2.7's last
run, held. It was not re-run without the wait, so that the audit would have failed without it is
expected, not measured.

## 91. The app's own build test rebuilt the folder the Gate 1 audit measures, so a `pnpm verify` beside the audit swapped the build under it — FIXED 25 September 2026

**Found 25 September 2026**, by the second audit run of the play-test changes (for-P3 §8), whose
together walk failed in every pass: *the helper could not join*. The walk's other players are
fresh browser pages, and they were loading a **production** build, pointed at the live relay, which
the audit's guard refuses: its `LOCAL_ONLY` shim closes any relay that is not on this machine before
it opens. Nobody had built one on purpose.

**Why.** `packages/app/src/entries-build.test.ts`, the dev-entry rot check, deleted
`packages/app/dist` and ran a real `vite build` into it on every test run that was not cached.
`dist` is what `vite preview` serves, and the audit measures what `vite preview` serves. A
`pnpm verify` run beside the audit rebuilt it halfway through, without `VITE_RELAY_URL`, and every
page opened after that was another build. The captain's page went on working from its service
worker's cache, which is why only the helpers failed, and why the failure said *join* and not
*build*.

**The guard held.** One diagnostic run with the shim taken off reached the live relay, which refused
it by protocol version before any room existed. Nothing was created there.

### ✅ FIXED inline, 25 September 2026: an instrument defect

The test builds into a temporary folder of its own and removes it afterwards; `dist` is never
touched. **Negative control, run by hand:** the dev entry's script pointed at a missing module, and
the test went red; restored, green. `dist` kept its modification time across the run, and no
temporary folder was left behind, the failing run's included. The audit was then run again with
nothing beside it (for-P3 §8).

## 92. Dependabot split React in two, and the app built from `main` was a blank page while every check stayed green — FIXED 26 September 2026

**Found 26 September 2026**, by the Gate 1 audit, run to check that morning's Dependabot merges
before deploying them. It stopped at its first wait: no button on the page in 30 seconds. The
page's console said why, in React's error #527: *react 19.2.8, react-dom 19.3.0*.

**Why.** React refuses to start unless `react` and `react-dom` are exactly the same version.
Dependabot's PR moved `react-dom` and `@types/react-dom` to 19.3.0 and left `react` at 19.2.8,
inside its `^19.0.0` range. `react-dom` 19.3.0 declares that it needs `react` ^19.3.0, and pnpm
said so, as a warning, which nothing reads. Typecheck, lint, every suite and CI were green,
because **nothing in `pnpm verify` or CI starts the built app.** The UI's tests test its logic; none
renders a component.

**What it reached.** Not the live app, deployed the evening before the merges. It did reach
`/old/`, the version-check page for the P3.6 session, built from `main` that morning, which would
have been a blank page at step 10 instead of the refusal. It was rebuilt from the deployed commit
(`7f3b9cf`) before the session got there, and seen to start.

### ✅ FIXED, 26 September 2026

- **`react` and `@types/react` moved to 19.3.0**, to match their partners.
- **An instrument fix, inline: `pnpm deps:check`**, in `pnpm verify` and in CI's static job, so a
  Dependabot PR that splits the pair is red before it can be merged. It reads the lockfile and
  requires every `react-dom` to be paired with the same `react`. That is React's rule, which is
  exact; the declared range is not, since a `react` 19.4.0 would satisfy `react-dom` 19.3.0's range
  and still be refused. **Controls:** `react-pair-split`, the very lockfile `main` had, refused;
  `react-pair-unread`, a lockfile it finds no `react-dom` in, refused; `react-pair-moved-together`,
  both moved to one new version, permitted.
- **The Gate 1 audit on the fixed build**, `--together` against a local relay, with the
  `puppeteer-core` 25.11.0 the same merges brought: 44 controls all firing the right way, 81 screens
  per pass (83 under SIZE200), every check 0 under all four mechanisms, 38 nesting landings and 0
  wrong, offline met. One NOT REACHED, under ZOOM200: a row with several targets, which the deal
  decides (#68). The bar of `for-P3.md` §8, held.

**Proposed, then ruled the same day** (*"I agree with your recommendation"*): nothing in CI starts
the built app, and the lockfile check closes one way for it not to start without being a check that
it does. Of two candidates, `pnpm peers check` in CI, which would have caught this split and the
`@types/react` one beside it though not a `react` that moves ahead alone, and a start check before
deploying, the start check was ruled.

- **Built: `pnpm start:check`** (`tools/perf/start-check.ts`). `deploy-app.sh` and `old-build.sh`
  refuse a build that does not start: served on 127.0.0.1 and opened in headless Chrome, the title
  must appear with no uncaught error within 20 seconds.
- **Measured before it was trusted:**
  - it refused the real split build, `main` as the merges left it, naming React's error #527;
  - it started the app's build, and the `/old/` build at `/old/`;
  - it refused the `/old/` build served at `/`, where its files are not;
  - it refused a base that Git Bash had rewritten, and said so: `/old/` arrived as `D:/Git/old/`.
- **Controls:** `start-check-refuses`, a build that throws as it loads, refused;
  `start-check-words-free`, the title's New game in Hindi, permitted, since a check that looked
  for the English words would refuse the Hindi edition.
- **Still true:** CI does not start the built app. The start check guards what is deployed, not
  what is merged; `pnpm deps:check` is what stops a React split at its pull request. `pnpm peers
  check` in CI was not ruled and is not built.

### Seen again, 19 October 2026, and grouped

Dependabot's #182 moved `react-dom` to 19.3.1 and left `react` at 19.3.0. This time it never
reached `main`: `pnpm deps:check` refused the lockfile in CI's static job, and every UI suite that
imports React failed at import. `react` was moved to 19.3.1 on the pull request, and it merged
green. Ruled the next day (*"yes please"*): `.github/dependabot.yml` puts `react`, `react-dom` and
their two `@types` packages in one group, ahead of `dev-tooling`, so they arrive in one pull
request, majors included. The check stays as the guard; the group is so its pull requests are not
red to begin with.

## 93. A phone with the app from before a deploy is refused by the relay, and the refusal asks for an update a web player cannot see how to make

**Found 26 September 2026**, at the start of the P3.6 session. On the live app, not the version-check
page, *Create room* was refused: *"This app and the game server are on different versions. Update the
app, then try again."*

**Why.** The relay moved to protocol version 3 the evening before (the play-test changes), and the
phone was still running the copy of the app its service worker had saved, which speaks version 2. The
worker updates itself (`registerType: 'autoUpdate'`), but only after the page has loaded: the new
version downloads in the background, and the page already open stays the old one until it is loaded
again. Nothing reloads it (`serviceWorker.ts` registers the worker and does nothing when a new one
takes over).

*Corrected 30 September 2026, by measurement:* reloading does not bring the new version either. In
headless Chrome, on two real builds, the newer version downloaded and then **waited**, and the older
one answered three reloads in a row. The generated worker takes over only when told to
(`SKIP_WAITING`), or once every copy of the app is closed. The plugin's injected script used to tell
it, and #69 replaced that script with `startServiceWorker`, which does not. So since 13 September a
deploy has reached a returning player only once every copy of the app they had open was closed.

**What held.** The refusal itself, on a real phone: an old copy could not get into a newer room,
which is the half of Gate A's version item that protects a game.

**What did not.** The other half, *"a message a player can act on"*. On the web there is no update
for a player to find. What worked was waiting on the title and reloading. How many reloads each phone
needed, and how long the download took, was not measured. *(30 September 2026: by the measurement above,
a reload alone could not have done it; the app being closed, or Chrome closing its tab, could. What
actually happened that morning is not known.)*

**Proposed** (for a ruling, not built): on the version refusal, an **Update now** button that asks
the service worker for the new version and reloads the page. The installed apps of Phase 4 update
through their stores instead, where the same words are the right ones.

**Ruled 28 September 2026** (*"Yes I think we should have this"*). **Built 30 September 2026:**

- **Where:** under the version refusal, wherever it can appear: Play together (where the P3.6
  session met it), the lobby, and the sheet a game shows when its connection is lost.
- **What pressing it does** (`updateNow`, `packages/app/src/serviceWorker.ts`): look for a newer
  version, let it finish downloading, tell it to take over, and reload once it has. Every path ends in
  a reload, since that is still the best thing left when there is no worker, nothing newer, or no
  answer in time.
- **Measured, the morning replayed** in headless Chrome: two real builds, an older one installed and
  a newer one on the server, and a stand-in relay refusing with the version code. The refusal offered
  the button, 312 by 48 pixels, and one press brought the newer build in about one to two seconds.
  With nothing newer, it reloads into the same build.
- **Held by:**
  - `pnpm update:check` (`tools/perf/update-check.ts`), which replays the morning on every run;
  - the unit tests of `updateNow`, and of `offersUpdate`, the rule that only the version refusal
    offers it;
  - the build test, which holds our message to the one the built worker listens for.
  - **Five controls.** One of them, `update-check-reload-alone`, makes the button only reload,
    which is the P3.6 failure, and the update check refuses it.
- **Not measured:** a real phone.

**For a ruling: the same step anywhere else.** Every deploy, not only one that changes the version,
leaves a returning player on the older build until every copy of the app is closed, and without a
version change nothing tells them. The newer version could instead be taken on the title screen,
whenever one has finished downloading: a reload of a second or two, only after a deploy, never in a
game (a reload there would drop a game played together). **Recommendation: yes, on the title only.**
The alternative is to leave it: the version refusal is the only case where the older build stops
anyone playing.

**Ruled 30 September 2026: yes, on the title only** (*"Will go with your recommendation"*). **Built the
same day** (`takeWaitingVersion` and `whenNewerWaits` in `serviceWorker.ts`, called by `main.tsx` on
the title alone):

- **Whenever a newer version has finished downloading**, before the title appeared or while it shows,
  it is told to take over and the page reloads into it.
- **Unlike Update now, it reloads only once the newer version has taken over.** Nobody asked for this
  reload, and one that brought the same version back would find the same waiting worker and reload
  again, for ever.
- **A first install is left alone**: a page nothing answers yet has no older version to replace.
- **With it, the P3.6 morning would not have happened**: the phone sat on the title while the newer
  version downloaded, and would have taken it there.

`pnpm update:check` now holds three phones: on the title, the newer build taken by itself in about
1.3 seconds; in a game, the older build kept for 3 seconds with the newer one waiting, and taken once
the player is back on the title; and Update now, off the title, the newer build on the very next load.
That last is required of the first load, because a button that only reloaded would now reach the
newer build anyway, by way of the title. Four more controls, nine in all; `update-check-title-only`
lets a newer version be taken anywhere, and the check refuses it for reloading a game.

---

## 94. The relay checks who holds a piece only for actions that name one, and the Body drawer was open to every player

**Found 26 September 2026**, looking into an observation from the P3.6 session: that the Antibodies
and Body drawers should be for particular players.

**Why.** The engine never checks ownership; it stores `owner` and projects it, and the room enforces
it (`PHASE3_BRIEF.md` §2, v1.7). The room finds an action's piece from the `cell` or `organ` it names
(`seatOf` in `packages/room/src/room.ts`), and checks nothing when it names neither. The app sends
**Produce** with a family, and the **Body** drawer's actions (clonal selection, the vaccine lab,
ordering antivenom, antivenom, the memory response) with no cell at all, so the room accepts them from
any member. The legacy relay, the reference for this one, did not: `seatNeededFor` in
`tools/legacy/server.js` gives every antibody and B-Cell action to the B-Cell's seat, and `engulf`,
`snipe`, `nkkill` and `net` to their cells.

**How far it reaches, in the app as played.** Action Points are spent from the player who acts
(`spend` charges `g._actingPid`), so nobody can spend another's points; what is open is who may act.

- **Produce** was guarded by the app: it is offered only to the B-Cell's player, and anyone else is
  told who holds the B-Cell (`produceFor`, from the play-test changes). Shantanu held it in the
  session, and Kartik could not produce.
- **The Body drawer** was not: `bodyOffers` takes no account of who holds what, so its buttons, and
  the memory response and antivenom it also offers as rings on the board, were live on every
  player's phone. Read in the code, not tried on the phones.
- **The four attacks** (`engulf`, `snipe`, `nkkill`, `net`) are checked only because the app sends the
  cell with them; the engine does not need it.

**Ruled 26 September 2026:** the Antibodies drawer only for the B-Cell's player, and the Body drawer
and its two rings only for the captain. That closes the Body drawer in the app. **Open, and not ruled
on:** the relay itself still accepts these actions from any member, and the attacks without their
cell, from a device the app did not build. Everyone at the table is someone a player gave the code
to; it is recorded so that it is not found again as new.

### ✅ The app's half FIXED, 26 September 2026, by ruling

The Antibodies drawer is offered only to the B-Cell's player, and the Body drawer and its two board
rings only to the captain (`drawersFor` in `packages/ui/src/play/table.ts`, and the seat rule's
`body` in `offered.ts`). Controls: `body-drawer-captain-only`, `antibodies-drawer-bcell-only`,
`body-rings-captain-only`. Record: `for-P3.md` §9. **The relay's half is unchanged and still open.**

**Ruled 30 September 2026, the relay's half: yes** (*"Yes"*, [`PHASE3_CLOSEOUT.md`](PHASE3_CLOSEOUT.md) §4):
the room refuses body and antibody actions from anyone but their owners, as the screens already do,
before Phase 4 ships.

### ✅ The relay's half BUILT, 1 October 2026

The room now reads whose an action is from the action itself, before anything the message names:

- **A piece's actions that name no piece** (Produce, Coat, Neutralise for the B-Cell; Engulf, Snipe,
  the NK kill and the NET for their cells) are refused from anyone who does not hold that piece
  (`notYourPiece`), whatever cell the message names. Naming a cell the sender does hold no longer
  passes for another's.
- **The body's actions** (the vaccine lab, the search for the clone, ordering and giving antivenom,
  the memory response) are refused from anyone but the captain (`notCaptain`).

The two tables are in `packages/protocol` (`SEAT_OF_ACTION`, `BODY_ACTIONS`), so the room and the
screens read one statement of the fact, and `tests/session/src/seat-of-action.test.ts` holds the
screens' own list to it, both ways. No refusal code is new, so the protocol version stays at 5.

**Each refusal has its permitting twin** in `packages/room/src/room.test.ts`: the holder's own action
and the captain's reach the engine. Five controls, each seen firing, one of them a room that refuses
the body from EVERYONE, which the permitting test catches. **On the path players take:** the Gate 1
audit's walk of a game played together, against a local relay running this room, measured all 22
screens through to a Result with nothing not reached.

It takes effect when the relay is next deployed; the app does not change.

**Deployed 1 October 2026 at 12:19 IST**, on Shantanu's word: the relay `20261001-121915-abec86e`,
its 41 tests passed, restarted with nobody connected, the table read back from the server's copy.

## 95. Legacy's undo, played together, took the piece back and kept its Action Point spent — FIXED 27 September 2026, by ruling (DEVIATIONS #8)

**Found 27 September 2026**, building undo for games played together (ruled after the P3.6 session).
The proposal put to Shantanu said the room could do it without touching the engine, and that the
points would come back with the moves. **Reading the engine before building showed the second half
false**, and a run confirmed it: in a two-player game a player's budget was 2, 1 after a move, and
still 1 after the undo, the piece back in the bloodstream.

**Why.** Legacy's undo snapshot holds single player's points (`g.ap`) and not the table's budgets
(`g.apBudget`), which is where a player's points are spent from when played together. Legacy's relay
let an undo through from any player, so the defect was reachable there; this relay refused undo in a
room until v4 (#79), so it was not reachable here until undo was ruled.

**Put to Shantanu with three ways,** before anything was built: (A) the engine saves the budgets in
the snapshot, together only; (B) the room refunds the points itself, which would be a rule outside
the engine; (C) undo without a refund, which misses what it was asked for. **Ruled: *"Go with A"*.**

### ✅ FIXED, 27 September 2026, by ruling

[`DEVIATIONS.md`](DEVIATIONS.md) #8: the budgets are in the snapshot in a game played together, and
never alone. The corpus stays green; `tests/equivalence/src/undo-budget.test.ts` holds the change and
its confinement. Undo together is built on it, in the room (protocol v4).

---

## 96. A lint control went red for timing, not for its rule — FIXED inline 28 September 2026

**Found 28 September 2026**, running every suite at once (`pnpm turbo run test --force --continue`)
to trace a coverage report. `packages/ui/src/i18n-check.control.test.ts`, the control that proves the
no-hardcoded-text rule fires, failed: *"Test timed out in 5000ms"*. Alone it passes in 0.85 s. It
lints with a real ESLint, whose first run loads the whole configuration, and under a forced run of
every suite at once that passed vitest's default five seconds.

**Why it matters.** A control that goes red for timing teaches a reader to ignore a red control,
which is the failure this project would least survive. The same class as #43, where suites ran on a
budget nobody had declared.

### ✅ FIXED inline: an instrument defect

The control's `describe` declares its own budget of 60 seconds, with the reason beside it. Measured:
green alone, as before.

---

## 97. The coverage gate's rule A decided by the line, and its exclusion key could not tell two branches on one line apart — FIXED inline 28 September 2026

**Found 28 September 2026**, reading why the gate reported an excluded arm at `ap.ts:31` as newly
covered after the undo tests (#95). Two defects in the instrument, each found by balancing a ledger
by hand.

**1. Rule A decided by the LINE.** Rule A excludes the fallback of a null-coalescing expression, the
`0` in `x ?? 0` or `x || 0`, as defensive. It tested the line's text (`RULE_A.test(a.text)`), so
every uncovered arm on a line that merely contained a `??` was excluded with it. Measured on the
coverage data: of the 100 arms it excluded, 94 were fallbacks and 6 were not.

- **Two live left operands**, `queries.ts:278` and `:282`, uncovered because nothing had run them:
  test debt, hidden as defensive. `ap.ts:31`'s left operand, a player spending their points together,
  was a third until the undo tests covered it, which is what the gate reported.
- **Two ternaries' else**, `ap.ts:39` and `queries.ts:250`.
- **One `||` between two real alternatives** in the bot, `simulate.ts:167`.
- **One function** never called, whose declaration line held a `??`.

**2. The exclusion key could not tell two branches on one line apart.** The coverable arms were keyed
on file, line, arm number and line text, but not on which branch the arm belonged to. At
`queries.ts:250` a ternary and the `??` inside it each have an arm 1, so excluding the `??`'s fallback
silently removed the ternary's else from the denominator too. **47 arms were missing from the count**
this way, 46 of them covered. The comment above the key records the same class, fixed at line level
at the v4 reconciliation; it stopped one step short.

### ✅ FIXED inline: an instrument defect

- **Rule A reads the arm** (`tests/equivalence/src/rule-a.ts`, `isFallbackArm`): an arm is a fallback
  when the operator that led to it is a `??`, or an `||` followed by one of the literals the rule has
  always named. v8 draws an operand's span up to the next operand's start, so the operator is read
  from the end of the previous operand's span, on whatever line that ends, and from the line as
  written: the gate's own `lineAt` trims indentation, which the first attempt used and which shifted
  every column (rule A excluded 1 arm instead of 94). Held arm by arm by `rule-a.test.ts`; control
  `coverage-rule-a-arm-precise`. **Its first control was inert**: it removed an `armIndex >= 1` check
  that could never change the answer, since a first operand has no operator before it. The check was
  removed and the control aimed at the literal boundary, where it fires.
- **The key is branch-precise**: file, the coverage map's branch id, arm number.
- **The ledger balances itself** on every run: the coverable arms must be the raw ones less the
  excluded ones, exactly, or the gate fails naming the difference. Negative control, by hand: with
  the old key restored, *"LEDGER DOES NOT BALANCE: 1936 raw branch arms less 160 excluded is 1776, but
  1729 are counted coverable"*, and the gate failed.
- **The numbers after:** rule A excludes 95 arms, where it excluded 101; coverable coverage is 96.73%
  of 1,776 arms, where it read 96.92% of 1,723. The five arms released joined the lists they belong
  on: four still open, one deferred to a competent bot.

---

## 98. The port's `spendAP` writes no budget for no player, where legacy writes one named "null" — ruled 30 September 2026: kept (DEVIATIONS #9)

**Found 28 September 2026**, holding the multiplayer arms Phase 3 owed to legacy's own functions
(`tests/equivalence/src/multiplayer-arms.test.ts`). Given no player, legacy's `spendAP` writes
`g.apBudget["null"] = 0`; the port returns first (`if (pid == null) return;`), a guard it has carried
since the Task B4 port (5 August 2026) with no entry in [`DEVIATIONS.md`](DEVIATIONS.md).

**How far it reaches.** Nowhere a game goes. `spendAP` is internal in legacy and exported by the port
only on its `./internal` entry, and every caller passes the acting player, which played together is
never missing: the room gives every action the player who sent it (`packages/room/src/room.ts`,
`pid: pidOfMember(me)`). Neither version touches a real player's points. The test pins both
behaviours, so it cannot change unseen.

*Corrected 30 September 2026, after #125 had merged it:* this said that an action from a
player with no budget is refused as *"No Action Points."* before anything is spent, and so that no
action reaches the guard. A hand-built action with no player does, in a state given a free action by
hand, which no game has, since nothing grants one (#99, #29). No game does, for the reason above.

**For a ruling:** record the guard as a deliberate deviation, which is the recommendation (it keeps a
budget for nobody out of the game's state), or remove it so that the port matches legacy here too.

**Ruled 30 September 2026: kept** (*"I will go with your suggestion"*), and recorded as
[`DEVIATIONS.md`](DEVIATIONS.md) #9. No code changed: the guard is the one the port already had.

---

## 99. The points check asks about the cell an action names, not the one it charges: latent, and ends with the free-action slot (ENGINE_CHANGE_QUEUE Q2) — found 30 September 2026

**Found 30 September 2026**, checking #98's claim, written two days earlier, that no action reaches
`spendAP` for no player. A hand-built action does, in a hand-built state.

**What happens.** `applyAction`'s points check (`actions.ts:220`) lets an action through when the
cell it *names*, `a.cell`, holds a free action. Several actions then charge a fixed cell, whatever
`a.cell` says: producing antibodies and tagging charge the B-Cell, engulfing the Macrophage, sniping
the Killer T-Cell, netting the Neutrophil, the NK's kill the NK. So an action that names a cell with a
free action, and charges one without, passes the check on a free action it never uses, and is charged
to the acting player's points instead.

**Demonstrated** through both engines on five seeds (`tests/equivalence/src/multiplayer-arms.test.ts`,
the last block): played together, in a state given one free action on the NK by hand and no points
anywhere, a `produce` with no player that names the NK makes the antibodies, spends nothing, and
leaves the NK's free action in place. The two engines agree on all of it but #98's budget named
"null", so it is legacy's behaviour, inherited by the bug-for-bug port.

**Nobody can reach it today, because nothing grants a free action** (#29): in both engines `g.free`
is emptied every turn and only ever decremented, so the check's free-action clause is always false in
play. Nor would the app, if free actions existed: every action it sends names the cell that pays for
it, or no cell at all (`packages/ui/src/play/offered.ts`). A modified app could.

**Why it is recorded.** #29 is an open design question for Kartik: whether the Helper T-Cell should
grant a free action. **If it is ever answered yes, this check must be fixed in the same change**, to
ask about the cell the action charges, or a free action on one cell would pay for another cell's
action and never be spent. Read from the code, not run: a real player with no points would then act
for free together, since `spendAP` floors at 0, and alone single player's points would go below zero.

*Corrected 30 September 2026, writing the Phase 3 closeout:* #29 is not an open question. Kartik
ruled on 5 September 2026 that the free-action slot is removed and free actions are not added
([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md) Q2), which #29 itself had never recorded. So no
free action will ever be granted, and this quirk goes when Q2 removes the slot. Until then it is as
described: reachable only in a state given a free action by hand. The queue has not been run (#101).

**No action now.** Nothing reaches it. The test pins today's behaviour, but it hands the state its
free action itself, so granting free actions would not make it fail; what makes the work on #29 meet
this is a line added to #29 itself.

**CLOSED 30 September 2026 with #29, by queue Q2:** there is no free-action slot, so nothing lets an
action through on another cell's free action, and nothing reaches `spendAP` for no player.
`multiplayer-arms.test.ts` holds the closure, with a control on the original, where the quirk
still lives.

---

## 100. A negative control was inert for five days, because only a full self-test run could say so — FIXED inline 30 September 2026

**Found 30 September 2026**, running every control as the toolchain battery requires, after four
Dependabot bumps and two security pins. `room-no-ref-in-view` reported *"THE MUTATION DID NOTHING"*:
its mutation looked for `const pidOf = (m: Member) ...` in `packages/room/src/room.ts`, and P3.7 piece
B (25 September) had moved the player id into an imported `pidOf`, wrapped by `pidOfMember`. From then
on the control changed nothing, so it proved nothing.

**What it guards.** #77: a view must never carry a member's ref, the device's credential. The rule
held throughout: the room's own test, *"never carries a ref, in any message, across a whole game"*,
ran and passed on every commit. What was lost for five days was the proof that the test can fail.

**Why five days.** The self-test does report an inert control, but only when it runs, and CI does not
run it: each of its 98 controls runs a gate. Every run between 25 and 30 September named single
controls. So `selftest.ts`'s own header, that a mutation checked to change its file *"cannot rot
silently"*, was true only while someone ran the whole suite.

**Fixed inline, as an instrument:**

- **The control is re-aimed** at `pidOfMember`, and fires with its diagnostic.
- **`pnpm ci:selftest:inert`** applies every control's mutation in memory, writes nothing, and fails
  if any leaves its file unchanged. No gate runs, so it takes about a second; it is in `pnpm verify`
  and in CI's static job.
- **Its control, `selftest-inert-on-every-verify`**, rewords the guard in `ap.ts` to the same meaning
  in other words, which leaves `engine-spendap-no-player` matching nothing, and requires the check to
  name it. And by hand: with the old mutation put back, the check names `room-no-ref-in-view` at once.

The full run still matters: `--inert` proves a mutation lands, not that its gate fires on it.

---

## 101. The engine change queue was planned for Phase 3, and the Phase 3 brief ruled out rule changes: ten ruled changes, five of them Kartik's, have no phase — found 30 September 2026

**Found 30 September 2026**, writing the Phase 3 closeout, while checking #99's premise.
[`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), opened on 5 September 2026 at Kartik's rulings on
his design questions, says its changes *"land together, in Phase 3, re-baselined once and measured
once"*. The Phase 3 brief, written on 20 September, says *"No engine rule changes, but for the two
ruled ones"* (§7), and never names the queue; its review on 25 September did not either. Neither
document mentions the other, so the queue was not run in Phase 3, and nothing said so.

**What waits in it.** Ten ruled changes, each with its record in the queue:

- **Kartik's five, on the biology:**
  - Q1, antigenic variation made reachable;
  - Q2, the Helper T-Cell's free-action slot removed (#29, #99);
  - Q3, Pathogen X's tropism declared;
  - Q4, antivenom kills granting no memory;
  - Q6, a resident's recall.
- **Five more, Shantanu's or found in the work:**
  - Q5, the invader id counter into `GameState`;
  - Q7, the actions' literals into content;
  - Q8, queries and log lines emitting ids, not English;
  - Q9, degranulate burning an organ only when the fight is in it;
  - Q10, the inert `science` field removed.

**Why it matters.** One of them is a live inaccuracy in the game as played: an antivenom kill still
grants memory, which is wrong on the science (antivenom is borrowed immunity and teaches the body
nothing), and the engine's own log line says the opposite of what the engine does (Q4, #55). CLAUDE.md
holds scientific accuracy as non-negotiable. Each change breaks the equivalence corpus, which is why
they were to land together, re-baselined once.

**For a ruling**, set out in [`PHASE3_CLOSEOUT.md`](PHASE3_CLOSEOUT.md) §4: when the queue runs. The
queue's own header is marked with this finding.

**Ruled 30 September 2026: now** (*"Now"*), as its own piece between Phase 3 and Phase 4.

**CLOSED 30 September 2026: the queue ran**, all ten changes, in one PR with a commit each, measured
once ([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), "How it ran"; [`DEVIATIONS.md`](DEVIATIONS.md)
#10). The relay and the app go out together, on Shantanu's word, and the deploy is recorded there.

## 102. The toast looked engine text up exactly, so a refusal carrying a value rendered as ⟪engine: …⟫, and the log's matcher chose between templates by a length that counted placeholder names — FIXED in queue Q8, 30 September 2026

**Found 30 September 2026, building queue Q8, by a probe over the whole catalogue.**

**The toast.** `engineText` (`packages/ui/src/engineText.ts`) renders what a player must read now:
a refusal in the toast, a frame's headline, a query's label. It looked the string up exactly.
**10 of the engine's 107 refusals carry a value**, such as "Your ENV antibody store is full (5)."
and "Antivenom costs 3 AP.", and the catalogue holds each with a placeholder, so all ten rendered
loudly whatever it held. **Six predate the queue. Four are the queue's own:** Q7 moved the points
for antivenom, degranulate and the memory response on Hard, and the strike's damage, into content,
which turned four literals the toast could find into templates it could not. Nothing noticed.

Nothing could, from recorded play: the screens offer only what the engine accepts (the offered ⊆
accepted harness), so a recorded game never produces a refusal. One reaches the toast when the
state moves under a tap, as when another player in a game together spends the points first.

**The ordering.** The log's matcher tried templates longest first, so that the most specific would
win, and measured the template string with its placeholder names in it: `{placeName}` counted as
eleven characters of text. The crisis event's `<b>{bad}{name}</b> — {why}` therefore outranked the
rare event's `<b>★ {name}</b> — {why}` and claimed its line. **1 of 195 catalogue entries, and one
line in the recorded walk.** English cannot see it, because any template that matches renders the
same words. The Hindi edition renders the chosen entry's translation, so it would be the wrong
sentence.

**Fixed:** `engineText` falls back to the log's template matcher before rendering loudly, and
templates are ordered by the text they fix, placeholders taken out. `productionText.ts` is deleted:
putting the rate ceiling's number back was all it still did. Pinned by
`tests/session/src/engine-text.test.ts`, over the whole catalogue (every entry, with a value in
each placeholder, comes back as itself by its own entry) and over two refusals the engine really
writes; and by `log-text.test.ts` over 565 recorded lines (none matched ambiguously). Controls:
`queue-q8-toast-by-template`, `queue-q8-own-entry-in-the-catalogue`,
`queue-q8-no-ambiguous-log-line`.

**A product defect, fixed in the change that found it rather than filed**, because it is Q8's own
subject: what the engine writes, reaching the catalogue.

## 103. The documented recalibration command ran 8 arms and said 24 — FIXED inline 30 September 2026

**Found 30 September 2026, recalibrating after the engine change queue**, by reading the run's first
line of output: "8 calibration arms". The README's command, `npx tsx tests/balance/metrics-run.ts`,
is annotated "24 arms"; the script took its arm count from its first argument and defaulted to 8,
the E2 shape, and the shipped bands had been made by passing 24. Following the documentation made
bands on a third of the arms the rule requires, which is the under-sampling #35 found: 8-arm bands
sat at 0.72× their analytic floor and inflated every σ by ~28%. `bands.test.ts` could not see it,
because it asked for 3 arms, the least that measures a spread at all.

The run was stopped before it wrote anything (it writes at the end), and the processes it left
behind were ended; `bands.json` was unchanged.

**Fixed:** the default is 24, and `bands.test.ts` requires 24 (control `balance-bands-24-arms`). It
also requires the bands to name the rules and content versions the engine carries, since bands left
behind a rules change describe rules nobody plays: the queue moved the rules to 4.0.0, and the bands
said 3.1.0 until they were recalibrated (control `balance-bands-current-rules`). **An instrument
defect, so fixed in the change that found it.**

## 104. The reachability report's currency check sampled two numbers, and the report had been stale since queue Q3 — FIXED inline 30 September 2026

**Found 30 September 2026**, regenerating `docs/CONTENT_REACHABILITY.md` for a sentence Q1 had made
false (that antigenic variation can never fire). The regeneration changed two more lines, which Q3
had made false three commits earlier: TROPISM **106 → 107** entries, and "no TROPISM entry:
**Pathogen X**" → none. The report's test, *"is up to date with the content it describes"*, compared
the deck's count and `FAMILY`'s, and nothing else. The generator has a `--check` mode that compares
the whole report, and nothing ran it.

**Fixed:** the test compares the whole report with what the generator makes today (control
`reachability-report-whole`). The generator writes only when run directly, so importing it cannot
rewrite what the test reads, which is the C5b shape its own header guards against. **An instrument
defect, fixed inline.**

## 105. Queue Q1 lets antibodies attempt a trypanosome, and the printed rules' Neutralise does not: the table and the app disagree until Kartik's text changes — CLOSED 1 October 2026

**Found 30 September 2026**, checking each queue change against the printed rules
(`Immunity_Wars_Rulebook_v3_1.docx`, `Immunity_Wars_Quick_Reference_v3.docx` and
`Immunity_Wars_Study_Packet_v3_1.docx`, in `docs/`), because the printed board and the app must
agree (`CLAUDE.md`, hard rules).

| Change | The printed rules | Since the queue |
|---|---|---|
| Q6, Recall | Rulebook and quick reference: Recall, 1 AP, "brings it straight back to its organ box from any step of its branch" | **Agree.** The app lagged the table until now |
| Q9, degranulate | Quick reference and study packet: it "burns the organ it stands in" | **Agree.** The app disagreed until now |
| Q4, antivenom | Study packet: passive immunity leaves "no memory". The rulebook's Training rule, "beat a pathogen and your body remembers it", does not mention antivenom | **Agree**, the rulebook silent |
| Q2, free actions | The Helper T-Cell grants none | **Agree** |
| **Q1, a trypanosome** | Rulebook, Neutralise: "destroy a virus, a toxin, or travelling/blood-stage malaria". Quick reference, the B-Cell: "Neutralise a virus (1 AP) or a toxin (2 AP)". Study packet: "neutralise a virus or toxin, or coat a bacterium, worm or parasite". The rulebook's table of special properties says a pathogen may change its coat, and nowhere says when | **Disagree.** The app lets antibodies attempt Sleeping sickness, and on a roll of 1 to 3 its coat changes and the antibody is lost |

**What would close it, for Kartik to word:** the Neutralise row naming the trypanosome and its
roll, and the quick reference's B-Cell line with it. The printed text is his, so it is not edited
here.

**For a ruling, before the deploy:** ship Q1 ahead of the printed rules, as the app ran behind
them on Recall from 5 September until now, or hold the deploy until the text changes.

**Ruled 30 September 2026:** ship (the queue deployed that evening), and the printed texts are
Shantanu's to have fixed as seems best, Kartik not reviewing at this stage. **The app's own help now
states Q1, Q6 and Q11** (queue Q11's commit): the B-Cell's and the parasite's entries name Sleeping
sickness, the resident's names Recall, and memory and venom say a venom is never remembered.

**The printed documents are not edited in this change.** The wording proposed for each, for
Shantanu to apply:

| Document | Where | Proposed wording |
|---|---|---|
| Rulebook | Neutralise, the action table | after *"anywhere on the board."*: "Against Sleeping sickness, roll the die: on 1 to 3 it changes its coat, the cube is lost and it lives; on 4 to 6 it is destroyed." |
| Rulebook | Vaccinate, the action table | after *"permanent memory of it."*: "Never against a venom: it acts in minutes, and even a remembered response takes days, so only antivenom works." |
| Rulebook | How you gain memory, Training | "Beat a pathogen and your body remembers it, but never a venom: antivenom teaches it nothing." |
| Quick reference | The B-Cell | "Neutralise a virus (1 AP) or a toxin (2 AP), or try Sleeping sickness (on 1 to 3 its coat changes); Vaccinate (5 AP total, never a venom);" |
| Study packet | Antigenic variation | after *"hundreds of coat variants."*: "In your game this is Sleeping sickness: antibodies may try to neutralise it, and on a roll of 1 to 3 it changes its coat and the antibody is wasted. It is why there is no vaccine against it." |
| Study packet | IN YOUR GAME, antibodies | "neutralise a virus or toxin (and try it on Sleeping sickness, whose coat may change), or coat…" |
| Study packet | IN YOUR GAME, venom | at the end: "Nor can you vaccinate against it, and an antivenom kill leaves no memory: a second bite needs a second dose." |

None of these is a "WHY IT WORKS THIS WAY" box, which the library pins word for word to the
rulebook (`why-boxes.test.ts`). **OPEN until the printed texts change.**

**CLOSED 1 October 2026:** the seven wordings above are in the three documents, as proposed, edited
paragraph by paragraph with every other part of each file byte for byte unchanged. The why boxes
still match the rulebook word for word. The table and the app agree again on Q1 and Q11.

## 106. The self-test died restoring a file it had mutated, on a brief Windows lock, and left the engine mutated in the tree — FIXED inline 30 September 2026

**Found 30 September 2026, in the full self-test run after the engine change queue.** After 36
controls the runner wrote the next control's mutation into `packages/engine/src/primitives.ts`, ran
its gate, and then could not write the original back: Windows refused the open, "UNKNOWN: unknown
error, open", which is what a file still held by another process looks like there. The write was in
a `finally`, it threw, and the runner died. **The mutation stayed in the tree**: `uid` counting on a
shared counter, which the `room-ids-across-rooms` control exists to catch. The runner's own guard, a
`git status` compared at the end, never ran.

It was seen in the run's last lines and the file restored from git before anything else ran; nothing
was committed with it. It would not always be seen. A mutation that passes most tests sits quietly
in the tree until someone commits it.

**Fixed:** every write the runner makes goes through `tools/ci/write-retry.ts`, which retries
through a lock that lifts and throws, naming the file, on one that does not. A restore that still
fails prints the file and the command that restores it, and stops the run.
`tools/ci/write-retry.test.ts` holds both, with a writer refused three times and one refused
always. **An instrument defect, fixed inline**, because every control run after it measures a tree
nobody chose.

## 107. Under queue Q11's rules, the fast panel control's verdict on a one-AP cut on Normal became a coin flip — the control now asserts its strength, 30 September 2026

**Found building queue Q11**, when `metrics-control.test.ts`'s *"one fewer AP per turn fails the
panel"* went red. The control calibrates a small panel of its own on the original as ruled (4 arms
of 8 × 50 games) and judges a mutant that takes one Action Point from every turn. Before Q11 it
failed that panel on Normal by about 3.8σ at its worst metric. With Q11 in the rules, on Normal:
turns survived −2.6σ, trunk kill share +0.2σ, antibodies made −3.5σ, organs damaged −2.7σ. One
metric past 3σ, where the rule needs two.

**Measured before changing anything**, the verdict of each control at five fast-scale sizes, under
Q11's rules (the four shifts in σ, in the panel's order):

| Arms × batches × games | One AP fewer, Normal | One AP fewer, Hard | Brain lane 3 → 4 | Brain at 1, Normal |
|---|---|---|---|---|
| 4 × 8 × 50 (the control's) | pass: −2.6 0.2 −3.5 −2.7 | FAIL | pass | FAIL |
| 4 × 8 × 60 | FAIL: −3.3 1.7 −5.1 −2.2 | FAIL | pass | FAIL |
| 4 × 8 × 70 | pass: −2.7 1.2 −4.7 −2.1 | FAIL | pass | FAIL |
| 8 × 8 × 50 | pass: −1.4 0.2 −4.1 2.2 | FAIL | pass | FAIL |
| 8 × 8 × 70 | pass: −2.9 1.4 −4.8 −2.7 | FAIL | pass | FAIL |

Doubling the games instead (4 × 8 × 100) failed the panel on the Normal cut and **also on the brain
lane**, the change the panel is pinned as blind to (#17, #34), so no larger size keeps both claims.
**On Normal the cut's verdict at this scale is a coin flip** (1 of 5 sizes), and the one size where
it happened to fail would have been chosen for being green. What holds at every size: antibodies
made falls 3.5σ to 5.1σ; the cut fails the panel on Hard; the Brain at integrity 1 fails it on
Normal; the brain lane does not.

**So the control asserts what holds.** On Normal, the cut must move the panel past 3σ, with
antibodies made falling past 3σ; the verdict is asserted on Hard at the same scale, as it was
already. A control makes it fail on purpose (`balance-normal-ap-strength`: the mutant keeps
Normal's five Action Points, and the test goes red). **An instrument's claim re-measured and
narrowed to the measurement, fixed inline.** The shipped panel's own verdict on the same cut is
measured against the recalibrated bands below.

**The shipped panel, measured after the recalibration** (the 24-arm bands of queue Q11, at the
check's own arm of 20 × 100 games, both mutants on the original as ruled):

| | Normal | Hard |
|---|---|---|
| Unmutated | pass: −0.8 −0.6 −1.6 1.4, the port's own figures | pass |
| One AP fewer | **FAIL**: −4.9 1.3 **−15.0** −0.3 | **FAIL**: −4.8 −2.5 **−34.0** −2.3 |
| Brain lane 3 → 4 | pass: 1.6 −0.7 −0.5 0.5 | pass: 0.4 0.7 −1.0 −1.7 |

So at the scale that ships, the cut fails the panel on both difficulties by a wide margin and the
blind spot is where #17 and #34 put it. The fast control's Normal verdict was the marginal thing,
not the panel.

## 108. The equivalence suite's cache could not see three things it reads from outside its package — FIXED inline 1 October 2026

**Found 1 October 2026**, when a change to the rulebook document passed `pnpm verify` with every
test replayed from turbo's cache. Turbo hashes a test task over its own package's files, and the
equivalence suite reads three things outside `tests/equivalence`:

- `tools/legacy/`, the original engine, which is the corpus's oracle;
- `docs/Immunity_Wars_Rulebook_v3_1.docx`, which `why-boxes.test.ts` pins the library's why boxes to,
  word for word;
- `docs/CONTENT_REACHABILITY.md`, which `content-reachability.test.ts` compares with its generator.

**Measured:** the suite's task hash was identical with the rulebook changed and unchanged. A changed
rulebook, or a stale report, would have passed on a cached green: the #51 shape again, one level
out. Nothing was lost to it: the why-box test was run directly on each change to the documents.

**Fixed:** `tests/equivalence/turbo.json` names the three as inputs (`$TURBO_ROOT$`), and the hash
now moves with each of them, measured. `pnpm turbo:check`, inside `verify`, asserts they are in the
hash, and control `turbo-outside-reads-hashed` removes one and sees the check fail. **An instrument
defect, fixed inline.**

## 109. Drawn from the kit, the play screen needed a script the phone did not store: with no network the app came back blank, and the build test passed — FIXED inline 1 October 2026

**Found 1 October 2026 by the Gate 1 audit's offline pass**, on its first run against the Clay play
screen (stage L4): with the network cut, a turn was played, the page was reloaded, and *the page
loaded but the app did not render*. The one request that failed was `assets/kit-….js`.

**What happened.** At stage L3 the kit page was kept off a player's phone by three exclusions in
`packages/app/vite.config.ts`, one of them `assets/kit-*`, which then matched one file: the kit
page's own script. At stage L4 the play screen's frame was drawn from the kit's components. The
build puts what two pages share into a script of its own and names it after what is in it: the
kit's components became `assets/kit-….js`, which the app's page needs, and the exclusion matched
that too. The app started while the network was there, and could not start without it.

**Why nothing said so.** `entries-build.test.ts` held the exclusion with "nothing of the kit is
stored", read as "nothing in the worker's list has `kit` in its name". It had a control, which
fired: with the exclusion removed the test failed. It had nothing that required the list to hold
what the app needs. **"Forbid X" is half a specification** (CLAUDE.md, the rule P2.1 earned): the
rule forbade more than it should, and forbidding more only makes a must-fail control pass harder.
The pictures had their must-pass half ("every picture the board draws is stored") and the scripts
did not.

**How far it reached.** The branch with the board alone (`look/l4-board`) was built and read: its
page needs four scripts and all four are stored. It starts with the frame's branch
(`look/l4-frame`), and is fixed on that branch, before its pull request was opened. It was never on
`main` and never deployed.

**Fixed.**

- The kit page's key in the build's `input` is `kitPage`, so its own script is `assets/kitPage-….js`,
  and the exclusion names that. A shared script is stored whatever the build calls it.
- `entries-build.test.ts` reads the app's page from the build, follows each script to the scripts it
  imports until nothing new is found, and requires every one of them in the worker's list. It
  refuses to pass on a page it read no script from.
- Control `app-scripts-in-the-worker` puts the old exclusion back and sees the test fail, naming
  the script. `clay-not-in-the-worker` and `clay-board-art-in-the-worker` still fire.

**An instrument defect and a product defect together; both fixed inline,** because the instrument
was passing a build that could not start offline, which Gate 1 requires. What caught it was the
check that plays the built app with the network cut, not the one that reads a list of names.

## 110. In a fresh checkout on Windows a self-test control did nothing, because Python files were checked out with Windows line ends — FIXED inline 1 October 2026

**Found 1 October 2026** by `pnpm ci:selftest:inert`, inside `pnpm verify`, the first time verify was
run in a second, fresh checkout of the repository on the Windows PC (made to fix #109 on its own
branch): *1 of 158 controls are inert*, `clay-board-read-where-geometry-says`.

The control changes `PAD = 24` in `tools/art-pipeline/clay/board.py` by matching the line with its
line ends. `.gitattributes` pins `.ts`, `.json`, `.md` and the rest to Unix line ends and said
nothing of `.py`, so a fresh Windows checkout wrote `board.py` with Windows ones and the match found
nothing. In the working checkout the file had been written by hand with Unix line ends, and on CI's
Linux it always has them, so the control fired everywhere it had been run.

**Fixed:** `*.py text eol=lf` in `.gitattributes`. The control fires in the fresh checkout. **An
instrument defect, fixed inline**, and a control that does nothing is what the inert check was put
into every verify to find (#100).

## 111. With the coach and the hints off, Settings still offered to show them again, and said they would appear — FIXED 1 October 2026, before the look was deployed

**Found 1 October 2026**, while the Gate 1 audit was re-aimed at the Clay play screen. Ruling 2 of
stage L4 (`docs/LOOK_PLAN.md` §14) switched the coach and the first-encounter hints off until the
guided game replaces them at L6. Settings still has the row *First game guidance*, *Show it again*,
and its confirmation says that the coach and the short lines will appear again. They will not.
The row still does one thing: it brings back the difficulty screen's *Recommended for your first
game*.

**Filed, and then fixed the same evening,** because what made it safe to leave was gone. It was
left on the ground that nothing reached a player before L6. That evening Shantanu ruled the look
deployed now (`docs/LOOK_PLAN.md` §14), so a player would have read a row that says something
false.

**Fixed:** the row is not drawn while there is no guidance to show. The shell hands the Settings
screen no way to show it again, and the screen draws the row only when it is handed one. The
difficulty screen's *Recommended for your first game*, which the row also brought back, can no
longer be brought back on a device that has played; nothing else is lost. The Gate 1 audit, which
used to measure the row's confirmation as a screen, now records in every pass that the row is not
there; a unit test holds the screen, and control `settings-no-guidance-row-when-off` draws the row
regardless and sees the test fail. **To decide at L6:** whether the row comes back as the way into
the guided game.

## 112. The board's test read three files the test cache could not see, since stage L4; and a new test was about to do the same — FIXED inline 2 October 2026

**Found 2 October 2026**, while writing a test that holds the screens' catalogue to the screens
(`docs/LOOK_PLAN.md` §17). That test reads the sources of two packages. Asking whether the test
cache would notice a change in the second one led to asking the same of the tests already there.

**It is #108 again, in another package.** Turbo hashes a test task over its own package's files and
its dependencies' test tasks. `packages/ui/src/board/clay.test.ts`, written at stage L4, holds the
page to four numbers written in Blender's scripts (`tools/art-pipeline/clay/board.py` and
`pieces.py`) and to the Clay manifest (`packages/app/public/art/clay/manifest.json`). All three are
outside `packages/ui`, and none was in its hash. So from 1 October, a script or a manifest changed
on its own would have had `pnpm verify` replay a cached green for the test that exists to catch
exactly that.

**What kept it from being noticed.** The control for that test, `clay-page-and-blender-agree`, runs
the suite directly, not through the cache, so it fired every time. A control that goes round the
cache says nothing about the cache. And `pnpm art:clay:check`, beside it in `pnpm verify`, is not
cached and re-measures the manifest itself, so the manifest's own numbers were never unguarded;
the page's agreement with them was.

**No wrong result is known to have been replayed, and the history was not searched for one.** Run
directly, with no cache, the test passes today, so the page and Blender agree now. Whether a stale
green was ever replayed between two runs on the way here is not known.

**Fixed, in the same change, because it is the instrument:**

- The three files are declared in `packages/ui/turbo.json` and listed in `tools/ci/turbo-check.ts`,
  which requires each in the task's hash. Control `turbo-board-test-reads-hashed`: with one taken
  out, the guard fails naming it.
- The new catalogue test lives in `packages/app`, which depends on both packages it reads, so
  nothing it reads is outside its hash.

**Not fixed, and said plainly: nothing finds the NEXT one.** The guard holds the reads that are
listed. A test that reads a file outside its package and is not listed is as invisible as these
were, and this is the second time one was found by a person asking, not by a check. A check for it
would have to read every test for the paths it opens. Not built; whether it is worth building is
Shantanu's to say.

## 113. A resident's Recall, a rule since queue Q6, had no button on the play screen: no player could use it — FIXED inline 2 October 2026

**Found 2 October 2026**, by the walk of the guided game (`docs/LOOK_PLAN.md` §19). The lesson's
last turn leads the player to send the heart's resident out, engulf with it, and Recall it home.
The walk presses only what the guide lights. At that step nothing was there to light.

**What was wrong.** Queue Q6 (Kartik's rule, built on 30 September, `docs/DEVIATIONS.md` and the
queue's record) gave a resident a Recall: back to its organ in one move, for 1 Action Point. The
engine has it. The room and the session count it a move, so it can be undone. `offered.ts` offers
it, as a button. And the play screen draws a button offer in one of two places: as a move button,
if its action is on the screens' own list of moves, or as a row of the piece's actions, if it is in
the piece's catalogue. Recall was added to the session's list of moves and not to the screens', and
it is not a row. So it was offered, tested as offered, and drawn nowhere. **The rule has been in
the app, and on the server, since the evening of 30 September, with no way for a player to use it.**

**Why nothing said so.** Every test of it asks whether the offer exists and whether the engine
accepts it. None asks whether it is on the screen, and the Gate 1 audit measures the screens that
are there, not the controls that are not. How to play describes it; nobody reported that they
could not find it.

**It is the same shape as #94 and its test:** two lists of one fact, in two packages, drifting.

**Fixed, in the same change, because the lesson cannot be built on a control that is not there:**
Recall is on the screens' list of moves, and is drawn beside a resident's other buttons.
`tests/session/src/guide.test.ts` holds the screens' list to the session's, exactly. Control
`moves-are-one-list`: with Recall taken off the screens' list again, the test fails saying the two
disagree.

**Not checked, and said plainly:** whether any OTHER offer is drawn nowhere. The test added holds
the two lists of moves together; it does not ask of every offer `offered.ts` can make whether the
play screen has a place for it. The walk of the guided game leads through 36 steps and found one
control missing; that is evidence about those steps.

## 114. The Monocyte's engulf was worded "Chip" when it kills — FIXED inline 2 October 2026

**Found 2 October 2026**, by the same walk. The lesson says of a parasite on its last hit point,
*"now it can be swallowed"*, and the button it lit said **Chip**.

**What was wrong.** Ruled on 6 September: an action's row uses the word a player would use for what
it does to this target, and the Monocyte does not swallow a fungus or a parasite, it wounds them,
so its engulf on those is worded "Chip". That is right for a fungus with two hit points. On the
target's LAST hit point the same action kills it, and the engine's own log says "engulfed". And the
engine offers a parasite to the Monocyte only on its last hit point, so for a parasite the row
always said Chip and always swallowed.

**Fixed:** the word is Chip while the target will survive it, and Engulf when it will not. It is
the ruling's own rule, applied to the case it did not name. `tests/session/src/engulf-word.test.ts`
drives the engine to both positions and reads the word; control
`engulf-is-chip-only-when-it-wounds`.

**Left, and his or Kartik's to say:** coating a bacterium is worded **Tag** on its button and
**Coat** in How to play, and coating a worm or a parasite is Coat in both. The buttons follow the
engine's own log, which says "tagged" of a bacterium and "coated" of a worm. A newcomer meets two
words for one thing. The lesson's sentences name each button as the screen words it, and say once
that a tag coats.

**Ruled the same day, and done:** it is one thing, so the word is Coat on every target, on the
screens and in the engine's three sentences that said tagged (queue Q14, `docs/DEVIATIONS.md` #14).

## 115. With two new cards at the largest text, the cards could be scrolled 2 px sideways while they were dealt — FIXED inline 2 October 2026

**Found 2 October 2026**, by the Gate 1 audit's second run on the guided game's branch, in the
game's own walk and not the lesson's: *"arrivals @200% font size: scrolls sideways inside itself:
346 > 344"*.

**What was wrong.** The play area's grid of new cards scrolls down when a draw has more cards than
fit. Nothing said it must not scroll sideways, and a part that scrolls one way may scroll the other.
A card is dealt with the kit's arrival, which swells about a tenth past its size as it lands. With
one card, or at the standard text, there is room round it. With two cards at 200% text the columns
fill the grid, and the second card's swell reaches 2 px past the grid's edge for a few frames.

**Measured, not inferred:** the page itself sampled the grid on every frame through the lesson's
first two turns at 200% text, 360 by 780, in a headless browser on the PC. One card: never past.
Two cards: 2 px past at its worst.

**Why the clean audits since L5 had not seen it.** The check is from L5, and so is the deal. It
needs two cards on the audit's first turn, which Easy draws one time in six, and the audit's reading
taken in the third of a second the arrival lasts. Which earlier runs drew two cards is not recorded. **The
audit's game is not seeded, so what it measures on this screen differs from run to run**; that is
left as it is, and said here.

**Fixed:** the grid scrolls down and never sideways. The swell still reaches 2 px past the edge and
is cut off there for those frames; a finger can no longer move the cards sideways. The same
sampling after the change reads the grid as one that does not scroll sideways.

**Product, not instrument:** the audit's reading was right.

## 116. How to play names six differences between the difficulties; the engine has more, and some are said nowhere in the app — OPEN, the designer's

**Found 2 October 2026**, while the card of the main differences was built (`docs/LOOK_PLAN.md`
§19). The card shows the six that How to play's section 10 names. Before heading it, every place
the engine reads the difficulty was read.

**The six section 10 names:** Action Points a turn, how long infections keep coming, how many cards
a turn can bring, how many antibodies a store holds, where a worm starts, and what gives memory.

**What else the engine does differently,** each read from `packages/engine/src`:

| | Easy | Normal | Hard | Said in How to play? |
|---|---|---|---|---|
| The Killer T-Cell's range | 3 | 2 | 2 | Yes, on the cell |
| Using memory of a disease | free | free | 1 Action Point | Yes, section 8 |
| A bacterium divides on a roll of | 1 or 2 | 1 to 3 | always, and a second on 1 to 3 | Not by difficulty |
| Antibodies made at once | 1 to 3, the more reached sooner | 1 to 3 | 1, or 2 with the Helper T-Cell | Not by difficulty |
| Four made of one class brings one more each time after | yes | no | no | Not by difficulty |
| Doses of antivenom in stock | 2 | 1 | 0 | Not by difficulty |
| Chance that Pathogen X is in the game | 2 in 10 | 6 in 10 | certain | Not by difficulty |
| Pathogens hop along the lymph | no | no | yes | Not by difficulty |
| A hurt organ regrows | yes | yes | no: only its penalty lifts | Not by difficulty |

"Not by difficulty" means that no sentence of How to play that names Easy, Normal or Hard says it.
Five sentences name a difficulty: the window, the Action Points, the Killer T-Cell's range, and two
on memory. **Not checked:** the printed rulebook, quick reference and study packet, and whether
How to play says any of these without naming a difficulty.

**Why it is filed and not fixed.** What a player is told about the rules, and where, is the
designer's. The card is headed *The main differences* so that it does not claim to be all of them.
Section 10 begins "What changes:" and lists six.

**For Kartik:** whether any of these belongs among the main differences, on the card and in
section 10; and whether Hard's description on the difficulty screen, "Faster spread, tighter caps",
should say more.

**Ruled 2 October 2026, and built:** asked which of these a player should be told, Shantanu
answered *"Make the call yourself please."* The call: all of them. The printed rulebook has a table
of what changes, eleven rows, which this finding had not read when it said "Not checked". Six of
the nine rows above are in the rulebook, whole or in part; three are in neither (#118). The app's
card is now the rulebook's table with four rows more for what the engine also does, shown on the
difficulty screen, on an Easy game's result and in How to play in place of section 10's sentence
(`docs/LOOK_PLAN.md` §20). **Hard's description on the difficulty screen is left as it is:**
"Faster spread, tighter caps" is true of what the table shows.


## 117. At 200% zoom a long disease name in the log ran past its sheet, and the result's log scrolled sideways — FIXED inline 2 October 2026

**Found 2 October 2026**, by the Gate 1 audit's run on the card of the main differences, in a
screen that card does not touch: *"result, what happened @200% page zoom: scrolls sideways inside
itself: 156 > 148"*.

**What was wrong.** A line of the log is a row: the turn's tag, then the line's words. A part of a
row is never narrower than its longest word unless it is told it may be, and the words were not
told. At 200% zoom the screen is 180 px wide and a line's words have about 84 px. A long disease
name in bold is wider than that, so the line ran past the sheet, and the result's log, which
scrolls down, could be pulled sideways. The same component is the game's Messages.

**Why the audits before had not seen it.** The log shows a game's last eight messages, and which
diseases those name is the dice's. Of ten games idled to their result on the same build, at 180 px
wide, one overflowed as played, by the audit's own 8 px, and nine did not. **Shown by putting a
long name into a line** of a game that had not overflowed: before the change the line's right edge
was 2 px past the sheet's; after it, inside.

**Fixed:** a line's words may break where they must.

**The third time in one day** that what the audit finds on a screen has depended on what its game
happened to deal (#115, and a row's several targets not reached at one zoom). The audit's game is
not seeded. Whether to seed it, as the measuring page's game is, is his to weigh: a seeded walk
measures the same screens every time and would have missed both of these, and an unseeded one
finds them only some of the time.

## 118. Five places where the printed rulebook and the engine differ, or the rulebook is silent — OPEN, the designer's

**Found 2 October 2026**, when the rulebook's table of what changes between the difficulties was
read against the engine, row by row, to build the app's (#116). The app's table says what the
engine does. **The printed board and the app must agree,** and in these they do not, or cannot be
checked to:

| | The engine, and so the app | The printed rulebook |
|---|---|---|
| 1 | On Easy, practice adds 1 antibody AFTER the cap: a Produce can make 4 | "The total is then capped: 3 per action on Easy and Normal" |
| 2 | A hurt organ gets 1 integrity back after 2 turns with its branch clear, on Easy and Normal. On Hard it never does, but its penalty lifts | Says nothing of an organ healing, or of a penalty lifting |
| 3 | On Hard, an uncoated invader at a lymph node copies itself to a linked route on a roll of 1 or 2 | The lymph is a shortcut for cells. Nothing of pathogens using it |
| 4 | Pathogen X is in 2 games of 10 on Easy, 6 on Normal, every game on Hard, and comes in the first half | Says what Pathogen X is. Nothing of when, or how often |
| 5 | A bacterium divides on a roll of 1 or 2 on Easy, 1 to 3 on Normal; on Hard always, and twice on 1 to 3 | "guaranteed on Hard, on a die roll otherwise", with no numbers and no second copy |

**1 is a disagreement.** The engine's own comment says the order is the original's and was kept on
purpose in the port: the cap is applied before the practice bonus. Either the rulebook's sentence
or the engine's order is the intended one.

**2 to 5 are silences.** A table game played from the rulebook has no rule for them, so it plays
differently from the app: organs do not heal at the table, and Hard is gentler there than in the
app.

**Not checked:** the quick reference and the study packet for the same five; the rest of the
rulebook against the engine. This was one table read against one list.

**Why it is filed and not fixed.** The rules are Kartik's, and so are the printed words. Which side
is right in 1, and whether 2 to 5 are printed, is his.

**Ruled 2 October 2026** (`docs/LOOK_PLAN.md` §22), by Shantanu, who rules what was marked as the
designer's:

| | Ruled | Done |
|---|---|---|
| 1 | Keep the engine; change the print | The rulebook says the cap comes before the practice bonus, and that on Easy a practised class can make 4 |
| 2 | He asked for more detail | Open |
| 3 | Print it | Printed |
| 4 | He took a recommendation that had not been made | Open: one was put to him the same day |
| 5 | Print the numbers | Printed |

**So 1, 3 and 5 are closed. 2 and 4 are open.**

**2 and 4 ruled the same day** (`docs/LOOK_PLAN.md` §23): the game is right, and the rulebook and
everything else are brought to it. Organs recovering and how Pathogen X comes are printed, and are
in How to play. **All five are closed.**

## 119. The rulebook's Spread phase advances the invaders first and the engine advances them last; and a damaged Spleen does nothing on Hard — OPEN

**Found 2 October 2026**, while the rules for dividing and for the lymph were being printed
(#118, rulings 3 and 5): to say WHEN the lymph rule happens, the two orders had to be read side by
side.

**1. The order of the Spread phase.** The rulebook's is a numbered list, and so claims an order:

| | The rulebook | The engine |
|---|---|---|
| 1 | Every invader advances; what reaches an organ attacks it | Bacteria divide |
| 2 | Bacteria divide | Hidden pathogens burst |
| 3 | Hidden pathogens may burst | Free viruses hide |
| 4 | Free viruses may hide | Toxin-makers release |
| 5 | Lodged worms chew | Lodged worms chew |
| 6 | Toxin-makers release | On Hard, the lymph |
| 7 | Spent cells recover | **Every invader advances; what reaches an organ attacks it** |
| 8 | Advance the turn marker | Worms lodge; organs recover; spent cells recover; the next turn |

**It changes games.** An uncoated bacterium one step from an organ: at the table it advances,
strikes and is gone, and nothing is left to divide. In the app it may divide first, and then both
advance and both reach the organ. So the app is the harsher of the two there. The rulebook's own
one-line summary of the phase is in the same order as its list. How to play says only that invaders
advance, and claims no order.

**The paragraph printed for the lymph says "before any invader advances",** which is true of the
app whichever way this is ruled, and it stands outside the numbered list for that reason.

**2. The Spleen on Hard.** The rulebook's table of organs says a damaged Spleen makes bacteria
divide more aggressively. In the engine it raises the roll a bacterium divides on by one, on Easy
and Normal. On Hard a bacterium always divides, the roll is not used, and a damaged Spleen changes
nothing at all. The printed sentence for dividing now says "on Easy and Normal", which is what the
app does.

**Why it is filed and not fixed.** Changing the engine's order is a change to the rules, and to
every game the corpus holds; changing the rulebook's is a change to what the table plays. Which is
right is a ruling. Put to Shantanu the same day.

**Not checked:** the study packet's account of the phase; whether any other numbered list in the
rulebook claims an order the engine does not keep.

**Ruled 2 October 2026** (`docs/LOOK_PLAN.md` §23): print the game's order, and it is printed, in
the rulebook's list and its one-line summary; How to play says it in a sentence. A hurt Spleen gets
no penalty of its own on Hard for now, and the question is on `docs/TODO.md`. **Closed,** but for
that.

## 120. One relay test timed out once inside `pnpm verify`: seen three times, explained, and the test rewritten, 2 October 2026

**Seen 2 October 2026**, on the first `pnpm verify` of the change that printed the rulings of §22.
`packages/server/src/node.test.ts`, *"a phone that goes silent is marked away within a few
heartbeats, while a phone that answers stays present"*, failed with *"timed out waiting for: the
silent member is in"*, after its 3 seconds. Nothing the relay runs had changed: the change was a
label in the content pack, the printed texts and documents.

**Not reproduced.** The test alone, three times: passed. Four times with sixteen processes
spinning beside it: passed. The whole `pnpm verify` again: passed, 41 of the relay's 41.

**A guess, not a finding.** The test joins a client that never answers a ping, with a heartbeat of
50 ms, and waits to see that member present before it waits to see it away. If the test's own
process were held up for longer than the few heartbeats that member is present, it would look
after the member had already been marked away and never see it present. That would need the
process stalled for a tenth of a second or more, and the load that was tried did not do it.

**Left as it is.** Changing a test on a guess is how a real fault gets explained away. It is the
same shape as #83. If it is seen again, what else was running is the thing to write down.

**Seen again, twice, and explained: 2 October 2026**, at the battery for the
`serialize-javascript` pin. Three sightings in two days, with three different messages:

| When | Where | What the test said |
|---|---|---|
| 1 October | GitHub's runner, on Dependabot's pull request #136 | `RelayError: closed`, close code 1006, 258 ms in |
| 2 October | `pnpm verify` on the PC, the sighting above | timed out waiting for: the silent member is in |
| 2 October | The battery's first forced run, 13 test tasks at once on the PC | timed out waiting for: the silent member is shown away |

**One cause fits all three, and it is not the guess above: the relay ended the host, the phone
that answers.** Measured with a probe, run once and removed. A relay on the test's 50 ms
heartbeat, phones that answer every ping, and the process held on purpose:

| Heartbeat | The process held | Phones that answer, ended by the relay |
|---|---|---|
| 50 ms | not at all | 0 of 20 |
| 50 ms | 120 ms, at no particular moment | 2 of 20 |
| 50 ms | 120 ms, just after a ping went out | **20 of 20**, close code 1006 |
| 50 ms | 30 ms, just after a ping | 0 of 20 |
| 300 ms | 120 ms, just after a ping | 0 of 10 |
| 300 ms | 330 ms, just after a ping | 10 of 10 |

- **Why.** The relay pings on a timer and ends whoever has not answered by the next tick. A process
  that has been held runs the timers that fell due before it reads what is waiting on its
  connections. So if it is held past the next tick, the tick runs first and ends the connection
  with the answer to its ping still unread.
- **Each message is the host ended at a different moment:** while entering (closed, 1006); before
  the silent member joined (never seen in); after (never seen away, because the host had stopped
  hearing).
- **Shown:** that a stall of one heartbeat ends a phone that answers, with the close code CI
  reported. **Not shown:** that this is what happened each of the three times. The stalls
  themselves were not recorded, and with the whole suite forced beside the probe, 150 phones that
  answer were watched on a 50 ms heartbeat and none was ended: load alone did not reproduce it in
  that run, as the first attempt above did not.

**Not a fault in the relay as it runs.** Its heartbeat is 20 seconds. The same thing there would
need the process stopped for 20 seconds, and would end every connection it has. Nothing in the
relay is changed, and nothing is deployed for this.

**The test is changed, because it was measuring how busy the machine was.** It beats the relay's
heart itself: the relay's interval is on a clock the test moves, and each beat is given only when
the relay has read the answer to the one before. The sockets, and everything else on a timer, are
real. With the process held 150 ms after every ping, six stalls a run, the stall that ended 20 of
20 before: 12 runs of 12 pass. It takes 0.2 seconds where it took 2.

**And the half that could not fail now can.** "A phone that answers stays present" was read from
the host's own picture of the room, which goes on saying "present" after the host has been ended.
A relay that ended everybody would have been reported as a silent member never shown away. The
test now asks the relay for a seat after the last beat, and fails naming a phone that answers.
Controls, each fired: `node-heartbeat-spares-who-answers` (the answer to a ping no longer
recorded: *THE RELAY ENDED A PHONE THAT ANSWERS*), and `node-heartbeat`, narrowed to its own
message (*the silent member is shown away*).

**Closed.** Dependabot's pull request #136 is red on this test and on nothing else.

## 121. Under queue Q15's deck, the fast panel control's verdict on the Brain at integrity 1 became a coin flip — the control now asserts its strength, 2 October 2026

**Found building queue Q15** (Diphtheria and Anthrax as bacteria that release their toxins), when
`metrics-control.test.ts`'s *"the Brain at integrity 1 instead of 2 fails the panel, on more than
one metric"* went red, and stayed red against the bands measured again on the new deck. It is the
same thing as #107, on the other control, and it was handled the same way.

**Measured before changing anything**, each control at five fast-scale sizes on the original as
ruled, under Q15's deck (the four shifts in σ: turns survived, trunk kill share, antibodies made,
organs damaged):

| Arms × batches × games | Brain at 1, Normal | Brain at 1, Hard | One AP fewer, Normal | One AP fewer, Hard | Brain lane 3 → 4 |
|---|---|---|---|---|---|
| 4 × 8 × 50 (the control's) | pass: −4.1 1.1 −1.3 −2.4 | FAIL | pass | FAIL | pass, both |
| 4 × 8 × 60 | pass: −3.3 0.7 −1.8 −3.0 | FAIL | FAIL | FAIL | pass, both |
| 4 × 8 × 70 | FAIL: −4.6 0.6 −1.2 −3.3 | FAIL | FAIL | FAIL | pass, both |
| 8 × 8 × 50 | FAIL: −3.8 −3.4 −1.3 −1.0 | FAIL | pass | FAIL | pass, both |
| 8 × 8 × 70 | FAIL: −4.2 −0.1 −0.2 −3.5 | pass: −4.9 0.3 −2.8 −2.3 | FAIL | FAIL | pass, both |

**On Normal the Brain's verdict at this scale is a coin flip** (3 of 5 sizes). What holds at every
size: turns survived falls 3.3σ to 4.6σ. The second metric past 3σ comes and goes, and is a
different one each time.

**The shipped panel, measured against the bands of queue Q15** (24 arms, at the check's own arm of
20 × 100 games, each mutant on the original as ruled):

| | Normal | Hard |
|---|---|---|
| Unmutated | pass: 0.4 0.5 0.7 −0.7 | pass: −0.4 −1.5 −0.8 0.8 |
| Brain at 1 | **FAIL**: −6.3 0.8 −2.8 −5.8 | **FAIL**: −6.5 −0.3 −4.6 −5.2 |
| One AP fewer | **FAIL**: −4.1 3.4 −14.1 −1.3 | **FAIL**: −2.8 −2.8 −31.8 −1.7 |
| Brain lane 3 → 4 | pass: 2.8 0.2 1.6 0.1 | pass: 1.4 −1.3 0.0 0.1 |

So at the scale that ships, the panel still fails both changes it should on both difficulties, and
the blind spot is where #17 and #34 put it. **The fast control's Normal verdict was the marginal
thing, not the panel.**

**So the control asserts what holds:** the Brain at integrity 1 must move turns survived past 3σ,
downward, on Normal. A control makes it fail on purpose (`balance-normal-brain-strength`: the
mutant keeps the Brain's two points, and the test goes red). An instrument's claim re-measured and
narrowed to the measurement, fixed inline. The probe that measured this was run once and removed.

**Also in the table, and left:** one fast-scale size (8 × 8 × 50) read the UNMUTATED original at
−4.0σ on trunk kill share on Normal. One metric, under the 6σ that fails alone, so it passed. It is
the noise of a small calibration, and why these controls do not assert more than they do.

## 122. The control on invader ids across two rooms fired 15 times in 16 — its test now plays seeded games, 2 October 2026

**Found by the full self-test**, in the battery for the `serialize-javascript` pin:
`room-ids-across-rooms` came back *THE GATE PASSED*. Run again by hand it fired 5 times of 6.

**Measured**, with the two-rooms test's own game played 1,000 times on the page's dice:

| | Held | Caught |
|---|---|---|
| The engine as it is | 1,000 | 0 |
| With the control's change: one counter shared between rooms, restarted by any new game | **63** | 937 |

- **56 of the 63:** the first table, on Hard with nobody playing, lost its game on the very turn
  the second table began. The shared counter is restarted when the second table's first pathogen
  arrives, which was after the first table's last draw. Nothing was left to hand an id to.
- **The other 7:** every id handed out again was one whose first holder had already gone.
- **The test never failed falsely:** 1,000 of 1,000 on the engine as it is.

So the control's verdict was a roll of the dice. Whether that was so from 30 September, when it was
re-aimed for queue Q5, was not measured on the earlier form.

**The test now plays eight seeded pairs of games** (the dice are replaced inside the test and
nowhere else), the same on every run. The second table's pathogens arrive before the first
table's next ones, and an id the first table has not held before must be higher than every id it
has ever held. With the control's change, 7 of the 8 games catch it, on every run; in the eighth
the second table's first turn hands out enough ids to pass the first table's highest. The control
fired 3 of 3. An instrument, fixed inline.

## 123. The control on the board's art in the service worker failed on a different line since the old art was removed, 2 October 2026

**Found by the same full self-test:** `clay-board-art-in-the-worker` failed *without* the message
it is aimed at.

The build test opens with a guard, *THE WORKER LIST WAS NOT READ*, which asked for more than 100
entries. When the art before Clay was removed (commit `6796ea2`), the list fell from 224 entries to
133. The control leaves the board's 39 pictures out, which leaves 94, so the test failed on the
guard and never reached the line that names the board's art. The gate was still red; it was red
for the wrong reason, which is what the self-test is there to tell apart.

**The guard now asks whether the list was read, not how long it is** (more than 20). All four
controls on that test fire with their own messages again. An instrument, fixed inline.

**Why it went unseen for the rest of that day.** What runs on every `pnpm verify` and in CI is
`ci:selftest:inert`, which asks only that each control's change still changes its file. The full
self-test, which runs every gate against every change, takes half an hour (30 minutes in this
battery) and is run by hand. When it was last run in full before this is not recorded. #122 and
this are what it found.

## 124. The 10,000-game property tier had been red or cancelled on 11 of 16 nights, and nobody had read it — 2 October 2026

**Found while reading why Dependabot's pull request was red:** the list of runs showed the nightly
workflow failed on `main` on 1 and 2 October.

| The nightly property leg, 17 September to 2 October | Nights |
|---|---|
| Finished, green (28 to 40 minutes) | 5 |
| Cancelled at its 45-minute limit | 9 |
| Failed | 2 |

**The two failures are one stale invariant.** Queue Q4, on 30 September, made an antivenom kill
teach no memory, in the engine and in the original as ruled. The property suite's `memory-on-kill`
was not brought level: it still required every kill of the last of a disease on Training to record
memory. The 10,000-game tier reaches such a kill in its fourth game (seed 810003, Training, turn
10: antivenom on the last Snake venom) and stops at the first violation. So on both nights 4 games
of 10,002 were played, and the engine was right each time.

- **The 120-game tier that runs on every push stayed green:** none of its games gives the last
  venom antivenom on Training.
- **The invariant now holds an antivenom kill the other way round:** on Training, memory that
  appears across one is the violation. Two controls, each seen to fail against the invariant as it
  was: the invariant's two directions on a hand-built state, and a wrong engine (the antivenom
  clause taken out of the original as ruled) on the nightly's own game, beside the ruled engine on
  the same game, which must pass with something checked.

**The nine cancellations are the limit, not the suite.** The leg takes 28 to 40 minutes when it
finishes, and the job's limit was 45. The workflow's own header said the leg took about 14. The
limit is now 120 minutes: it is there for a job that has hung.

**The tier's 10,002 games, played on the PC with the invariant fixed: no violation. In two runs,
not one.**

| Run | Games | Found |
|---|---|---|
| `tests/property/full-run.ts`, stopped at the 60-minute limit Claude had given it, not by a failure | 7,000 reported: all 3,334 on Easy, all 3,334 on Normal, the first 332 on Hard; 824,805 states | No violation, where it had stopped at 4 |
| The 3,334 games on Hard by themselves, with the tier's own seeds and options, from a script that is not kept | 3,334; 220,876 states, in 21 minutes | No violation. Every one of the ten invariants had something to look at: the fewest, `memory-on-kill`, 10,628 times |

- **What the two runs are not.** The tier's own last lines, which say how often each invariant was
  checked over the whole run and fail it if one checked nothing, were never printed: the first run
  was stopped before them. Those counts are known for Hard alone.
- **On this PC the tier is slower than on GitHub's runner:** an hour for its first 7,000 games,
  with other work running beside it for part of that. Its own run on the nightly, with the new
  limit, is what shows it green there, and that has not happened yet.

**What this says about the instrument, plainly.** For the sixteen nights to 2 October the
10,000-game tier finished five times, the last of them on 29 September. The queue's sixteen
changes to the engine, Q1 to Q16, all came after that, and the tier has checked none of them
beyond its first four games. The nightly recorded the suite as failed on both nights, and the
dashboard is built from that record. Nobody read it, and that includes Claude at the start of each
session.

**Not built here, and put to Shantanu:** the full self-test as a nightly job, so that a control
that stops firing is seen the next morning and not at the next battery; and reading the nightly
run's result at the start of every session.

**Ruled the same day, and built:** *"Will it cost me anything? If not then add the nightly
thing."* It costs nothing on a public repository. The full self-test runs every night from
`.github/workflows/selftest.yml` ([`LOOK_PLAN.md`](LOOK_PLAN.md) §25).

## 125. The self-test kept one megabyte of a gate's output, and cut the rest — found by its first run on GitHub's runner, 2 October 2026

**Found by the nightly self-test's first run,** on the pull request that added it
([`LOOK_PLAN.md`](LOOK_PLAN.md) §25): 205 controls of 206 fired on GitHub's runner, in 18 minutes,
and `queue-q15-diphtheria-is-a-bacterium` *failed, but without* its words. On the PC it fires.

**Measured on the PC,** with that control's change in place and its gate run by hand:

| | stdout | stderr | Where the control's words are |
|---|---|---|---|
| As on the PC | 1,361 characters | 975,464 | In the last 600 characters of stderr |
| With the runner's environment set (`GITHUB_ACTIONS`) | 975,810 | 975,464 | The same |

- **The self-test ran each gate with `execSync` as it comes, which keeps 1,048,576 bytes of each
  stream,** and past that stops the command and throws.
- **The gate prints so much because one changed card fails four tests,** and one of them prints two
  whole games, state by state. The test the control is aimed at is the last to report.
- **On the PC it fits, with 7% to spare. On the runner every path in a stack trace is longer**
  (`/home/runner/work/immunity-wars/immunity-wars/` against the PC's), which took stderr past the
  megabyte and cut the end off. That the runner's output passed the limit is inferred from those
  two facts and the missing words; its length was not read there.

**It was wrong twice over, and the second is the worse.** A cut output loses the words a control
looks for, which is what happened. And the throw for a full buffer looked, to code that only
catches, exactly like the throw for a gate that failed: **a gate that passed while printing more
than a megabyte was called failed.** A mustPass control on such a gate would have gone red with
its gate green, and a mustFail control whose gate had stopped failing would still have been
counted as failed, short only of its words. No control is known to have been judged wrongly that
way: every gate measured prints under a megabyte.

**Fixed, in the instrument.** `tools/ci/run-gate.ts` holds 512 MB a stream, and reaching that is
never a verdict: the run stops and says the output was cut. Its test runs real commands three
megabytes long: one that fails is read to its last words, one that passes is not called failed,
and one over a limit set low on purpose gets no verdict. Control, fired:
`selftest-holds-a-long-gate` (the limit taken off the command again: the test fails saying the
output was cut).

**What this says about running it on the PC only.** The self-test had been run in full there many
times and never on Linux. Its first run anywhere else found a fault in the self-test itself.

**And the fix's own test did the same thing a second time.** It passed on the PC and failed on the
runner: *expected 2265729 to be greater than 3000000*. The command it ran wrote three megabytes
and called `process.exit()` at once. On Linux a write to a pipe is not finished when it returns,
and `process.exit()` drops what is still waiting; on Windows the write is finished first. The fault
was in the test's command and not in what it tests. The commands now set `process.exitCode` and
end by themselves, and the passing case is held to arriving whole as well.

**Shown on the runner, 2 October 2026:** with both changes, the CI test job passed, and the full
self-test fired **207 controls of 207**, in 22 minutes, this control and the new one among them.
**Closed.**

## 126. The web app never looked for a newer version itself, and the update check could not see it — an iPhone played a version from before the look, 3 October 2026

**Found by Shantanu,** who opened the deployed game on his iPhone, played alone, and got the old
screens, days after every screen went to Clay.

**Why it could happen.**

- **The browser looks for a newer service worker when it loads a page from the network:** the link
  opened fresh, or a reload. A Safari tab brought back from memory, or an app on the home screen
  brought back to the front, is not loaded again, and nothing looks.
- **The app never asked.** The title takes a newer version once it has downloaded (#93, ruled
  30 September), and Update now asks when it is pressed, but Update now is offered only under the
  version refusal, which comes from the relay. A game alone never talks to the relay.
- **So a phone that keeps its tab could play the version it first downloaded for as long as it
  kept it.**
- **Which version his iPhone held is not known:** the app shows its version nowhere. A build from
  before 30 September has no title rule either, and keeps the old version until every copy of the
  app is closed.

**Why the update check passed.** `tools/perf/update-check.ts` had two blind spots, and either alone
hid this.

- **Its deploy asked for the newer version itself:** it called the worker's `update()`, standing in
  for the browser, and then held the app only to taking what had been found.
- **It deployed inside the browser's own look.** Chrome asks for the worker's script a moment after
  a page loads. Measured on three phones in the check, 3 October: 1.2 to 1.9 s after the reload
  began. The check deployed as soon as the title was drawn, so Chrome's own look found the newer
  build. With the check's `update()` taken out and the app's new looking taken out too, **the check
  still passed.** On a phone the deploy comes hours or days after the page loaded.

**Fixed, in the product.** `lookForNewer` (`packages/app/src/serviceWorker.ts`), started by
`main.tsx` in the web build: the app asks for a newer version once when it starts, whenever it is
brought back to the screen, and every half hour while it is on it. One question at a time;
offline, the asking fails and is let go. **It only asks.** What it finds downloads while the player
plays, and the title takes it, as ruled on 30 September; nothing reloads in a game. The Android
app has no service worker and does not ask.

**Fixed, in the instrument.** The deploy no longer asks: it switches what the site serves and then
brings the page back to the screen (`visibilitychange`). And a phone is handed to the deploy only
once its worker's script has been asked for since the page loaded, and then not again for 3 s, so
the browser's own look is over first.

**Controls, each fired:** `app-looks-when-it-comes-back` (the asking on coming back taken out: the
test fails saying the app does not look when it comes back) and `update-check-app-looks-itself`
(the call taken out of `main.tsx`: the update check refuses, saying the title did not take the
newer build by itself). `shell-build-registers-no-worker` is re-aimed: the line it changes moved.

**Measured, in headless Chrome on the PC:** the update check passes, the title taking the newer
build 1.3 s after the page comes back.

**Not measured: on an iPhone,** when this was written. That Safari tells a page it is back on the
screen when a tab or a home-screen app returns, and that a page may ask for a newer worker there,
is from the standards and what WebKit supports, not from a run. **Seen on his iPhone, 3 October
2026,** in Chrome on iOS 26.6.2, after the deploys of 13:49 and 15:33: *"Yes that works
perfectly."* Which of the two ways his phone took the newer version, by itself or after the tab
was closed and opened, is not recorded.

**What this cannot reach: a phone already holding an older build,** which does not have this code.
It moves when the browser next loads the page fresh (a reload, the link opened again, or Safari
reloading a tab it had dropped from memory) and, on a build from before 30 September, only once
every copy of the app is closed. Someone opening the game for the first time gets the current
build, and this with it.

**Not done, on purpose:** a newer worker that takes over at once and reloads every open copy. It
would reach old builds sooner, and it would reload a game in progress, which the ruling of
30 September forbids because it drops a game played together.

## 127. On an iPhone the title's picture ran down over the game's name, and nothing run here could see it — 3 October 2026

**Found by Shantanu,** in Chrome on his iPhone, the first time it showed the Clay title: the game's
name and the line under it were drawn over the lower half of the picture.

**What his phone drew, measured from his screenshot** (1179 by 2556, three pixels to a point on a
screen 393 points wide): the board is 364.3 points wide at its widest, with its top 35.3 points
into the page. In the title's picture the board is 0.9222 of the width with its top at 0.1010 of
the height, so **the picture was drawn 393 by 349: its own shape, across the whole width.** Its box
was about 200 points tall, so the picture ran on, over the name.

**Why.** The title is a column at least one screen tall (`min-height`, so that it can grow with
the text at 200%). The picture's box takes the height the words and the buttons leave, by
flexing, and the picture was `height: 100%` of that box. Whether a percentage can use a height
that flexing gave, in a column with no definite height of its own, is where engines have differed.
**His phone's browser did not use it,** and took the picture at its own shape instead.

| Drawn by | Picture at 393 by 664, no saved game | |
|---|---|---|
| Headless Chrome | 393 by 263, in its box, the name at 269 | Clear |
| Headless Chrome, the picture's height made `auto` and not stretched | 393 by 349: what his phone drew, to 0.1 point | 80 px into the name |
| **Real WebKit 26.6** (Playwright's build, on the PC), as an iPhone 15 Pro, at heights 664, 600, 540 and 480 | In its box at every height | Clear |

- **So it is not WebKit as such.** The WebKit on the PC uses the height as Chrome does. *Corrected
  the same day:* this said that WebKit was "newer than what ships on phones". His iPhone runs iOS
  26.6.2, and the PC's is Playwright's WebKit 26.6 for Windows: the same version line, drawing it
  differently. What separates them is Apple's WebKit on a phone against a build of it for another
  system, not its age.
- **Every check here runs in Chrome,** and the S25 is Chrome. None could see it, and a WebKit 26.6
  check would not have either.

**Fixed, in the product.** The picture is laid over its box (`position: absolute`) and not sized by
it, so it is measured against the box as laid out, which does not turn on that question. Measured,
the layout is what it was: in Chrome and in WebKit 26.6 at 393 by 664 the box and the picture are
both 0 to 263 px with the name at 269; in Chrome at 360 by 641, 0 to 240 with the name at 246; in
WebKit at heights 600, 540 and 480 as well.

**Held by:** the title's test, that its picture is placed absolutely in a box placed relatively.
It holds the cause, not the look: control `title-picture-laid-over-its-box` (the placing taken out:
the test fails saying the picture is sized by a flexed box), fired.

**Looked for elsewhere, by reading:** six other parts of the screens are sized as a percentage of
their box (the board, planning's body, three panels). All are inside the play screen, which is
exactly one screen tall (`height`, not `min-height`), where the standard makes the flexed height a
definite one. Not seen on an iPhone.

**The fix on an iPhone:** argued, not shown, when it was made, since no engine on this PC draws the
fault. **Seen on his iPhone, 3 October 2026,** in Chrome on iOS 26.6.2, after the deploy of 15:33:
*"Yes that works perfectly."* **The class is open:** a difference between a
phone's browser and the browsers here is invisible to every instrument here.

## 128. The accessibility audit never measured About — it skipped the step and said nothing, 3 October 2026

**Found by reading what a clean run covered,** not its verdict, after About gained a card for the
version: the run's list of 88 screens had no About in it, in any of its four passes.

- **Why.** The audit's walk reaches the disease library through How to play, and the library's
  last step closes back to How to play's contents. The About step came next and pressed About,
  which is on the title and not there. The step had no other branch, so it wrote nothing: no row,
  and no NOT REACHED.
- **For how long:** the About step was added on 8 September; the library's step began ending in
  How to play on 20 September (commit `9588c27`). From then on, by the walk's own order, no run
  could reach About, and none said so.
- **It was in the instrument,** so it is fixed here: the step goes back to the title first, and
  says NOT REACHED, with where the walk was, when About is not there.

**Measured after the fix,** the full audit alone and together, 3 October 2026: About in all four
passes (89 screens each, 91 in one, up from 88 and 90), nothing not reached, every check at zero,
and its close path, Title to About and back, one of 39, none wrong.

## 129. Every new card said its class's antibodies neutralise it, which the game allows for 29 of its 96 diseases — found by an outside review, 5 October 2026

**Found by a review Shantanu had written by another tool** (Codex, 4 October), read here and checked
against the code: the back of every new card with a known class said *"[class] antibodies
neutralise it"*, one sentence for every kind.

**What the engine allows** (`packages/engine/src/actions.ts`, the `tag` and `neutralise` actions):

| Kind | What matching antibodies do |
|---|---|
| Bacterium, worm, parasite | Coat it, so a cell can swallow or strike it. They cannot neutralise it |
| Virus, toxin, malaria in the blood | Neutralise it |
| Hidden pathogen | Nothing: it is inside your own cells |
| Venom | Nothing: it needs antivenom |
| Fungus | Nothing: cells fight it |

So for a bacterium, a worm, a parasite, a hidden pathogen, a venom and a fungus, the card said what
neither the game nor the biology says, on the first thing a player reads about a disease, and
against what the guided game teaches on its first turn: that a bacterium is coated.

- **Since when:** 20 September 2026 (commit `9588c27`), when the draw became cards turned over; the
  card was redrawn in Clay at L5 with the same sentence. Live since then. Every check here passed
  it: none reads what a sentence claims.
- **Fixed, in the product.** The card says one sentence per kind (`packages/ui/src/play/counters.ts`).
  **Held to the engine:** `tests/session/src/counters.test.ts` puts every card of the deck in a
  game where cells can reach it, with five of every class of antibody, and tries both a coat and a
  neutralise; what the engine accepts must be what the card says. It reads none of the engine's
  source. **And the words to the table:** `packages/ui/src/play/counters.test.ts`, that a sentence
  for a kind that is coated says coat and not neutralise, and so on.
- **The engine's test found one more on its first run:** Sleeping sickness, a parasite that changes
  its coat (queue Q1), may be coated and may also be neutralised, though on each try, on a roll of
  1 to 3, it changes its coat and the antibody is lost. "Coat it" was true of it and not the whole
  of it. It has its own sentence.
- **What the card does not say:** what happens later in a game (a virus that hides in a
  macrophage, malaria in the liver, dengue made worse by antibodies from a second infection). The
  card is read when a disease arrives, and says what is true then; malaria's sentence says the
  liver.
- **Controls, each fired:** `card-counters-are-the-engines` (the bacterium said to be neutralised:
  the engine's test fails saying the engine does not agree) and `card-counter-words-are-the-tables`
  (the bacterium's sentence saying neutralise: the screens' test fails naming it).

**The class is open:** a sentence that states a rule is checked only where a test was written for
it. How to play, the lesson's 63 sentences and the disease library's were not re-read against the
engine for this finding.

## 130. Every spread said a toxin had been released, and nothing had been — found building the why line, 5 October 2026

**Found by reading the engine's spread** (`packages/engine/src/spread.ts`) to write why each of its
beats happens. The engine names a beat *Toxin released* every turn toxins are in the game, released
or not; its own header says so, and the corpus holds it. Toxins are in every game.

- **What a player saw:** while the spread played, *Toxin released* stood over the board for a beat
  in which nothing changed, every turn; and the card at rest, *What just happened*, listed it every
  turn. *The march* too was listed on a turn when nothing was in the body to march.
- **Since when:** the summary at rest was added on 20 September (commit `9588c27`); the playing of
  every beat is older. It is in the screens, not the engine: the engine's beats are what they were.
- **Fixed, in the screens** (`packages/ui/src/play/spreadStory.ts`): a beat is played when it rolled
  dice, changed the body, or always says something (a fever, the game's end); it is listed when it
  changed the body. A bacterium that rolled and did not divide is still played, so the dice can be
  seen, and is not listed as having divided.
- **Found again by its own test, on its first run:** compared whole, an invader changes every turn
  by a count it keeps for itself (the turns a toxin maker has been left alone), so the first version
  still listed *Toxin released* every turn. Only what a player can see of an invader is compared now.
- **Held by** `tests/session/src/spread-story.test.ts`, against spreads the real engine runs. Controls,
  each fired: `spread-story-says-only-what-happened`, `spread-plays-only-what-did-something`,
  `spread-story-sees-what-a-player-sees`.

## 131. A control of the guided game went inert on 5 October, and the nightly said so for ten nights before anyone read it — 16 October 2026

**Found by reading the nightly self-test,** which had failed every night from 6 October to 16
October on one control, `guide-lets-go-when-the-game-parts`: its gate passed with the guide's
check switched off.

- **Why.** The test held the guide at the lesson's very start, on the premise written beside it:
  *"The lesson's first step is to make antibodies."* On 5 October the chapters' change put a told
  step first, the Action Points (`t1.ap`). A stray move during a told step parts the guide for that
  reason, before the line the control switches off is reached, so the test passed either way.
- **What it touched:** only the check. The guide itself let go as it should all along; that is
  what the walk and the guide's other tests show.
- **Why nothing earlier caught it.** Every push runs the check that each control's change still
  changes its file, which it did. Only the full self-test, which runs every night, fires each
  control, and the change that broke it was fired for its own new controls, not for this older one.
  The nightly did its job the next morning; it was not read until 16 October, the next working
  session.
- **Fixed, in the check:** the test now finds the lesson's first step that is done, requires it to
  be the making of antibodies, and strays from there. It also says separately that any action
  during a told step parts the guide. The control fires again.
- **The census:** in each of those nights' runs this was the only control that did not behave.

## 132. Every screen on the stack reserved room for the floating close twice: 88 px of scroll on Settings, the chapters and How to play's index that nothing was under — 24 November 2026

**Found** while making the screens of Gate 2's polish fit one screen ([`LOOK_PLAN.md`](LOOK_PLAN.md)
§33, piece 2). The chapters screen was 805 px tall at 360 by 697, and its rows ended at 625: below
them stood 88 px of the page's own bottom padding, then 88 px more of a spacer the navigation host
puts after any page while the floating close shows. Both were added for the same reason, ruling 8
of [`for-P2.7.md`](for-P2.7.md) §9: the last line must scroll clear of the floating close. The
page's padding came with the Clay screens at stage L5; the host's spacer came with the play
screen's panels at L4, where the game's page has no padding of its own. On every screen drawn from
`screens/chrome.ts` the two stacked.

**What it cost.** 88 px of every stacked screen's height, at every text size: the October survey's
table of screens that scroll (§33) counted it in each row, and Settings' +155 at 697 was more than
half this.

**Fixed inline**, since piece 2 is the change that makes these screens fit: the page keeps a plain
20 px at its foot and the host's spacer is the one reserve. The occlusion check, which is what
found the need for a reserve in the first place, is the audit's; it ran clean on the build with
this change.

**What the audit could not see.** It holds the play screen's stages to no scroll at rest, and
reports every other screen's findings at zero when nothing is clipped or covered: a screen that
scrolls 88 px for no reason has no finding in it. Piece 2 adds the list of screens required to be
one screen (`ONE_SCREEN` in the audit) so that this cannot come back unseen.

## 133. The Hindi review sheet's control could not run on the self-test's runner: openpyxl is not there — 25 November 2026

**Found** by the full self-test on GitHub's runner, which runs on a pull request that changes its own
workflow: Dependabot's bump of `actions/setup-node` (#189). 1 control of the set did not behave:
`hi-review-sheet-refuses-a-lost-placeholder`, whose gate is `pnpm i18n:sheet:check`. It failed, as a
control must, but without its own words, and the gate's last lines said why: `ModuleNotFoundError:
No module named 'openpyxl'`. The PC has openpyxl 3.1.5; the runner's image does not.

**Whose.** The instrument's. The control came with the Hindi edition (24 November, #200), was fired
on the PC, and had never run anywhere else. The last scheduled run, on 24 November, began before
it was merged; none has run since.

**Fixed inline**, because a control that cannot run poisons the night's verdict:

- the self-test's workflow sets up a Python of its own (`actions/setup-python`, pinned) and installs
  the PC's openpyxl into it: a Python of its own, so the install goes into the Python the gate runs,
  however the image's own is set up;
- and, beside the step that requires the browser gates to pass unchanged, a step that requires the
  sheet's gate to pass unchanged: so a runner without what a gate needs says so by name in a minute.

**What is not held, and stays so.** The sheet's gate is in neither `pnpm verify` nor CI's pushes.
What it holds is the review tool, which matters when the sheet is used; the catalogues' own
wholeness and placeholders are held on every push by `i18n-hi.test.ts`. Once this is merged, the
nightly self-test holds it green unchanged, and makes it fail by its control.

## 134. The screen reader walk knew a game's arrival only as "Infection: …", and a worm's is said in another sentence — 25 November 2026

**Found** by the full self-test on GitHub's runner, on Dependabot's `actions/setup-node` bump
(#189), its second run, the first with #133's Python in place. One control did not behave:
`sr-walk-planning-is-folded-alone`. Its gate failed, as it must, but earlier than its own words, at
the walk's check that a game which opens says its arrival first and nothing before it: *"the first
thing said is "Hookworm entered via the Wound and is burrowing into the Bone Marrow. Coat it, t",
where it should be the arrival ("Infection: …")"*.

**Whose.** The walk's (screen reader support, part 2, [`LOOK_PLAN.md`](LOOK_PLAN.md) §38). It
knew an arrival by the words it begins with, the engine's sentence for an infection. A worm's
arrival is another of the engine's sentences, and says the same thing of a worm. The walk plays an
unseeded game, so which arrives is the dice's: on the PC, in the battery's full self-test that day,
every run of it that had to pass this check was dealt an infection; on the runner, this one was dealt Hookworm. The game said
the right thing; the walk read it wrong.

**Fixed inline:** the walk knows the arrival by the disease it names, read from the new cards in
the accessibility tree, and requires the first thing said to name one of them. Its control,
`sr-walk-nothing-is-said-as-a-game-opens`, fails as before, saying a game that opens is said to have
done something; `sr-walk-planning-is-folded-alone` fails on its own words again.

**Not seen:** the walk dealt a worm with the fix in. That it passes then is read from the runner's
log, where the first thing said named Hookworm, which the new card is named for.

## 135. A new card's words were in the phone's own face, not the game's, from 24 November — 4 December 2026

**Found** by looking at the store's new pictures, taken on the S25 and in headless Chrome for the
closed test's next release. On the phone a new card's name, class and way in were drawn in Roboto;
on the tablets' pictures, drawn on the PC, in a serif. Everything else on those screens was in
Nunito. The pictures of 20 October show the card in Nunito.

**Whose.** The play screen's, since Gate 2's polish, piece 1 (24 November, `affaabb`;
[`LOOK_PLAN.md`](LOOK_PLAN.md) §33), when the whole card became the button that opens the full
card. The card's style took the kit card's, which names the game's family, and then
`font: inherit`, so that a button would not draw its words at the browser's own button size. The
shorthand sets the family back to inherit too, and it came last, so it won. The play area round the
cards names no family, so the words fell to the browser's default: Roboto on Android, a serif on a
PC, and on an iPhone whatever Safari's is.

- **Where it was seen by players:** the web app since the deploy of 25 November, 15:07 IST, and the
  store build of 4 December (version 0.9, code 3), sent to the closed test that morning. The
  production build on Google Play, code 2 of 20 October, predates it.
- **Fixed:** `font: inherit` stands first, so the kit card's family comes after it. Naming the
  family again after it, the first fix tried, did nothing: a key written twice in an object keeps
  the place it was first written in, and the card's new test said so before anything was committed.
- **Held:** `packages/ui/src/play/Arrivals.test.ts` reads the face a new card's own style leaves in
  force, on a card that is a button and on one that is not. Control `new-card-in-the-games-face`
  puts the old order back and sees it fail.

**What could not see it.** No check here asks which face text is drawn in, except the guided
game's walk in Hindi, which asks it of the title's one button. A face that does not apply is an
error nowhere: the words are drawn, in something. A check that asked Chrome which faces drew the
text on every screen of the Gate 1 audit, and refused any the page did not bring, would find the
next one. **Not built:** it is his to weigh, with a recommendation put to him.

## 136. A NET catches what is hiding inside your own cells — 4 December 2026

**Found** when the session working on the pitch asked whether "the NET fix (R01)" was live. No such
fix had been made here, and nothing in these records named the defect.

**What the game does.** The Neutrophil's NET clears every invader on its step but toxins and venom,
which are not alive, and worms and parasites, which are too big (`netTargets`,
`packages/engine/src/queries.ts`). So it also clears:

- **a hidden pathogen,** which the game says is inside one of your own cells;
- **a pathogen living inside a macrophage** (`inMac`), where the game's own refusal for antibodies
  says *"antibodies cannot reach inside your cells"*;
- **malaria, in the liver or in the blood,** inside liver cells or red cells, though the NET's own
  refusal says protozoa are far too big for it.

A NET is a web of the neutrophil's DNA thrown out into the tissue. It traps microbes outside cells;
it does not reach into one. The NK Cell and the Killer T-Cell are the game's answer to a pathogen
inside a cell, and the NET lets a player skip them.

**Whose.** Kartik's original engine does the same: its `netTargets` has the same filter
(`tools/legacy/v2_engine.js`), so the port kept it, as the corpus requires. It is not a defect the
rebuild brought in.

**Not fixed.** It changes what the game does, so it is a rule change made the queue's way: a new
rules version, and the relay, the web app and the store build together. **Recommended to
Shantanu:** with transfusion malaria ([`TODO.md`](TODO.md) row 19) in the next store build, on 9 or
10 December, so that everything moves to the new rules once. **Ruled the same day,** as relayed by
the session working on the pitch, which asked him whether it should go out then: *"yes the fix can
go on 9th or 10th"* ([`TODO.md`](TODO.md) row 23). Still his: whether blood-stage malaria counts as
inside a cell for this; the recommendation is that it does, since the parasite lives in the red cell
and the NET's own refusal already names protozoa.

**Fixed 6 December 2026, queue Q17** ([`DEVIATIONS.md`](DEVIATIONS.md) #17). Told that nothing forced
the 9th and asked whether the NET should also miss malaria in the blood, Shantanu answered *"yes do
it now"*, and was told his yes was read as agreeing to both. A NET takes none of the three now: a
hidden pathogen, one inside a macrophage, and malaria at every stage, which is a protozoan as the
NET's own refusal already said. The refusal says a NET holds living microbes outside your cells.
Transfusion malaria went with it, queue Q18 ([`TODO.md`](TODO.md) row 19).

## 137. The lesson told a beginner to tap a button that was not there, in twenty languages

*Found 26 December 2026 by Codex, in the review Shantanu asked it for, on the live app.* On the
lesson's second and third turns the card said *Tap Plan your turn*. Planning was folded away, alone,
on 25 November ([`LOOK_PLAN.md`](LOOK_PLAN.md) §37), and the first turn's sentence was changed with
it; these two were not, and the eighteen languages of 15 December were translated from them. The lit
button said *Command your cells*. **Nothing here saw it:** the lesson's walk presses what is lit and
does not read what the card says about it, so 69 beats of 69 passed every time.

**Fixed in all twenty catalogues**, held by `packages/content/src/i18n-buttons.test.ts` with control
`lesson-names-the-button-that-is-there`. Not in the live app or the Android app until each is next
deployed.

## 138. Most cells could not see a hidden germ they stood with

*Found 26 December 2026, by the test written for Undo ([`LOOK_PLAN.md`](LOOK_PLAN.md) §91).* While the
Eyes are damaged a new infection arrives unseen, until one of your living cells stands where it is
(queue Q28). The engine asked each cell for `alive`, and only the Neutrophil and the Eosinophil carry
it, because only they are ever spent. So the Monocyte, the T-Cells and the NK Cell stood beside a
hidden germ and never saw it.

**Why nothing said so.** The queue's test sent the Neutrophil. The original as ruled, which the engine
is compared with, had the same line, and a comparison cannot see a mistake both sides share.

**Fixed the same day** in both, and tested with every cell that walks; control
`queue-q28-every-cell-sees`. Only a body with the Eyes, or an outbreak, has unseen germs, so nothing a
player outside UAT has met was affected, and the rules version stays 4.3.0.
