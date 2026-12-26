# Deviations — where the port is deliberately not byte-identical to legacy

The Task B contract is a **bug-for-bug port**: `packages/engine/` must reproduce
`tools/legacy/v2_engine.js` exactly, including its defects. That is what makes the
equivalence proof mean anything.

This file is the **standing, complete record of every place that contract is deliberately
broken.** If a behaviour differs from legacy and it is not listed here, it is a bug in the
port, not a decision.

Rules for this file:

- **One entry per deviation.** Nothing lives only in a commit message.
- **Every entry names who decided it**, so the reasoning survives the people.
- **Every entry has a test** that asserts the new behaviour, referenced by name. A deviation
  without a test is a regression waiting to happen.
- Bugs that are *preserved* rather than deviated from belong in
  [`FINDINGS.md`](FINDINGS.md), not here.

---

## 1. `setKnobs({heal})` throws explicitly instead of silently doing nothing

**Legacy behaviour.** `setKnobs` (`v2_engine.js:372`) ends with:

```js
if(k.heal!==undefined) HEALV = k.heal;
```

`HEALV` is **never declared anywhere in the file.** Under CommonJS sloppy mode this silently
creates a stray global that nothing ever reads. So legacy's actual behaviour is a **silent
no-op**.

**Port behaviour.**

```ts
if (k.heal !== undefined) throw new Error("setKnobs: 'heal' is not implemented");
```

**Why not preserve it.** Two options were considered and both rejected:

- *Reproduce the `ReferenceError`.* This was initially proposed on the reasoning that strict
  mode would throw and the port should throw identically. **That reasoning was wrong.** The
  legacy behaviour is a silent no-op; the `ReferenceError` is not preserved behaviour at all,
  it is *new* behaviour that ESM strict mode would impose. Neither faithful nor useful.
- *Reproduce the silent no-op.* Faithful, but actively harmful. During Task E tuning, a
  developer setting `heal` would get unchanged balance numbers and no indication why.

**Why an explicit throw.** `setKnobs` is developer-facing, not player-facing. The incidental
`ReferenceError` would say `HEALV is not defined` — naming an implementation artefact and
sending someone hunting for a variable that was never meant to exist. The explicit message
names the actual situation. Developer-facing surfaces should fail loudly and clearly.

**Blast radius: none.** `setKnobs` is not called anywhere in the repository — only defined,
and inlined verbatim into the six built HTML bundles. The equivalence corpus never invokes
it, so this deviation cannot affect any corpus result.

**Decided by:** Shantanu, 4 Aug 2026.
**Test:** `setKnobs throws a named error for the unimplemented 'heal' knob` — asserts both
that it throws and that the message is exactly `setKnobs: 'heal' is not implemented`.
**Related:** [`FINDINGS.md`](FINDINGS.md) #7 (`SPAWN`, the other dead knob, which *is*
ported as-is because its no-op is silent *by construction* rather than by accident).

---

## 2. Duplicate exports are exported once

**Legacy behaviour.** `module.exports` (`v2_engine.js:1767`) lists 70 names, of which 3 are
repeated: `macrophageEatable`, `snipeTargets`, `rateForFam`. In an object literal the later
binding simply overwrites the earlier one, so the module resolves to 67 unique exports.

**Port behaviour.** Each name is exported exactly once. TypeScript rejects duplicate export
bindings outright, so this is not optional.

**Blast radius: none.** The resolved module shape is identical — 67 names bound to the same
functions. No consumer can observe the difference.

**Decided by:** forced by the language; recorded for completeness.
**Test:** `tests/equivalence/src/exports.test.ts`, `"legacy's module.exports resolves to 67
unique names"` and the two set-comparison cases either side of it.

> **Correction, 6 Aug 2026 (Task C prerequisite).** This entry previously cited a test named
> *"port exports exactly the 67 names legacy resolves to"*. **No such test existed**, and the
> claim it was standing in for was false: the root published **106** runtime names — legacy's 67
> plus 38 module-private data tables and tuning constants, plus the Task A `PACKAGE_NAME`
> scaffold marker. Nothing was missing, so no consumer had broken; the surface had silently
> widened because nothing measured it.
>
> Closed by making the claim true rather than by weakening it: the 38 are module-local again,
> `ALL_ORGANS` — the only one anything outside the engine reached — moved to
> `@immunity-wars/engine/internal`, and `exports.test.ts` now asserts **set equality** in both
> directions with `PACKAGE_NAME` as the single named exemption. A superset test was rejected
> because it would pass on both the broken and the correct state.
>
> Per this file's own rule, entries are not retroactively edited — so the original claim is
> quoted above rather than deleted, and this note is the amendment.

---

## 3. `stats.arrivals` and `stats.gotThrough` no longer accumulate NaN

**Legacy behaviour.** Both counters are initialised with four keys —
`virus`, `hidden`, `bacteriaTagged`, `bacteriaUntagged` — but indexed by `tally()`, which
returns the RAW invader type for everything non-bacterial. So `arrivals.worm`, `arrivals.toxin`,
`arrivals.venom`, `arrivals.fungus`, `arrivals.malaria` and `arrivals.parasite` are created by
`undefined + 1` and are **NaN for the rest of the game**. Recorded as
[`FINDINGS.md`](FINDINGS.md) #3.

**Port behaviour.** `(g.stats.arrivals[k] ?? 0) + 1`.

**Why this was not done during the port.** It is a behaviour change, and a bug-for-bug port is
what makes the equivalence proof mean anything. It was carried through B1–B7 unchanged, and
landed only after the full corpus was clean.

**Evidence that the change is confined.** `tests/equivalence/confined-change.ts` runs the corpus
and records every JSON path that differs. Over 1,500 games:

```
games identical to legacy : 445
games that changed        : 1055

PATHS THAT CHANGED (allowed):
    467x  stats.arrivals.worm        411x  stats.arrivals.venom
    411x  stats.gotThrough.venom     383x  stats.arrivals.fungus
    383x  stats.gotThrough.fungus    356x  stats.arrivals.toxin
    356x  stats.gotThrough.toxin     129x  stats.arrivals.parasite
    115x  stats.gotThrough.parasite   26x  stats.arrivals.malaria

CHANGE IS CONFINED
```

**Nothing outside those two counters moved** — not a single organ, cell, invader, log line or
die roll. Note `arrivals.worm` appears but `gotThrough.worm` does not, which is itself a
consistency check: worms are spliced out of `arrivals` when they lodge, before `gotThrough` is
counted.

**Blast radius: none in play.** `viewState()` does not expose `stats`, so no UI ever saw the
NaN. The counters exist for balance measurement, which makes this a prerequisite for Task E
rather than a gameplay change.

**Decided by:** Shantanu — port bug-for-bug, then fix after equivalence, as its own commit with
corpus evidence.
**Test:** the rig's `DELIBERATE_DIVERGENCES` list in `tests/equivalence/src/rig.ts` excludes
exactly these two paths from the comparison hash, so the corpus stays meaningful. That list is a
liability and is kept short — everything on it is a place the corpus has stopped watching.

## 4. `returnAP` validates its pid, so it can no longer write NaN into the AP budget

**Legacy behaviour.** `allocateAP` checks its target is a real player. `returnAP` does not. An
unknown or stale pid therefore reached the arithmetic with no budget entry, and the guard let it
through whenever `amount` was 0:

```js
if((g.apBudget[from]||0) < amt) return err("You don't have that much AP to return.");
//  (undefined || 0) < 0  is  false   -> falls through
g.apBudget[from] -= amt;                //  undefined - 0  ->  NaN
```

**Port behaviour.** The same check `allocateAP` has always had, down to the error string:

```ts
if (!g.players || !g.players.includes(from)) return err('Unknown player.');
```

**Why this one was fixed and not merely recorded.** It is reachable in shipped multiplayer,
where pids arrive from the **relay** rather than from trusted local code — a reconnecting client
with a regenerated pid, or a stale client retrying after the turn moved on. The NaN lands in
`apBudget`, which `viewState()` broadcasts to every client. Recorded as
[`FINDINGS.md`](FINDINGS.md) #20.

**Evidence that the change is confined.** The equivalence corpus is single-player, so it never
issues `returnAP` — its silence is not evidence. `tests/equivalence/src/returnap.test.ts`
supplies the missing half: eight legal allocation sequences × 5 seeds compared against legacy
byte for byte, covering give-and-take-back, return-everything, **return-zero for a real player**
(the exact shape that used to poison the map), return-more-than-held, captain-returns-to-self,
out-of-phase, and through to `confirmAllocation`. All identical.

Exactly one path differs:

| | legacy | port |
|---|---|---|
| `returnAP{pid:'ghost', amount:0}` | `{ok:true}`, `apBudget.ghost = NaN` | `{ok:false, error:'Unknown player.'}`, no entry |
| `returnAP{pid:'ghost', amount:3}` | already refused | refused, different string |
| `allocateAP{toPid:'ghost'}` | refused | **unchanged** |

The non-zero case was already refused by the old guard, so the behavioural change is narrower
than "unknown pids are now rejected" — only the zero-amount case changes outcome. The error
*string* changes on both, from "You don't have that much AP to return." to "Unknown player.",
which is the one legacy already used for the same condition in `allocateAP`.

**Decided by:** Shantanu — fix it, own commit, after the #3 fix, with evidence.
**Test:** `tests/equivalence/src/returnap.test.ts`, four cases including an explicit assertion
that `allocateAP` is untouched.

---

## 5. `famOf` classes a novel antigen by DECLARATION, not by a lookup miss

**Legacy behaviour.**

```js
return iv.novel ? 'X' : (FAMILY[iv.disease] || "EXB");
```

`Pathogen X` is the only card in `DECK_MASTER` with no `FAMILY` entry, so the **`novel` flag was
the only thing** keeping it out of the `EXB` antibody pool. Lose the flag anywhere — a JSON round
trip dropping a falsy field, a content loader, a future refactor — and the novel pathogen became
an ordinary extracellular bacterium. An `EXB` antibody the player happened to be holding for
something unrelated would destroy it outright, clonal selection would never happen, and the card
would still appear while the lesson it exists to teach silently did not.

**Every test still passed**, and `noUncheckedIndexedAccess` was silent, because the miss was
**handled** and its handling was wrong for exactly one card. Recorded at length as
[`FINDINGS.md`](FINDINGS.md) #13.

**Port behaviour.** The content declares the exemption, and the schema requires it:

```ts
// packages/content/src/rules/families.json
"NOVEL_ANTIGENS": ["Pathogen X"]

// packages/engine/src/primitives.ts
if (iv.novel || NOVEL_ANTIGENS.has(iv.disease)) return 'X';
return FAMILY[iv.disease] ?? 'EXB';
```

`RulesPackS` now fails the build if any card has neither a `FAMILY` entry nor a `NOVEL_ANTIGENS`
exemption — and equally if a disease has both, or is exempted without being a card.

**Why not `"Pathogen X": "EXB"` in FAMILY.** Because it would be false. Pathogen X is not an
extracellular bacterium. A novel antigen has no class *by definition* — that is the entire point
of the card — and inventing a seventh class would make the other six mean less. `FAMILY` is
therefore left **byte-identical to legacy**, which is also why the 22-table comparison in
`data.test.ts` still passes unchanged.

**Why the `?? 'EXB'` fallback stays.** It is not a guard against an impossible state
([`FINDINGS.md`](FINDINGS.md) #22). It is legacy's documented answer for an unknown disease, it
is pinned by `data.test.ts`, and it is genuinely reachable: the engine mints **nine disease names
that are not cards at all** — three toxins from `TOXIN_MAKERS`, a bursting liver-stage malaria,
and five rare-event pathogens — so a schema scoped to `DECK_MASTER` could not make it dead even
in principle. Listed in [`CONTENT_REACHABILITY.md`](CONTENT_REACHABILITY.md) §5 and §6.

### Evidence — and read the two halves in the right order

**The corpus result is a VACUOUS PASS, and that was predicted before it was run.**

```
CONFINED-CHANGE CHECK — 1500 games
allowed to differ: stats.arrivals, stats.gotThrough
games identical to legacy : 445
games that changed        : 1055
CHANGE IS CONFINED
```

Those figures are **byte-identical to deviation #3's**, path counts included, which is the actual
content of the result: this change contributed **exactly zero** additional divergence. In real
play Pathogen X always carries `novel: true`, set by `makeInvader` from the card, so the modified
branch is never taken.

**So the corpus proves "no side effect on reachable play" and NOTHING MORE.** It does not prove
the fix works. It could not — the path it fixes is one the corpus cannot reach, which is the same
reason the defect survived Task B in the first place. Anyone citing this run as evidence the fix
is correct has misread it.

**The load-bearing evidence is the direct test.** `tests/equivalence/src/pathogen-x.test.ts` was
rewritten from pinning the defect to asserting the correction, and demonstrates the consequence
rather than the mechanism: with the `novel` flag **deliberately stripped**, a player holding 3
EXB antibodies is refused with *"BRAND NEW … run CLONAL SELECTION"*, where legacy on the same
state classes it `EXB` and destroys it. Both arms are run, so the difference is shown rather than
described.

> **Note for the next deviation.** `confined-change.ts` compares raw states and does **not** apply
> the rig's `normalise()`, so its allow-list must include **every previously accepted deviation**,
> not just the new one. Run with only `famOf` allowed it reports `NOT CONFINED — 10 unexpected
> paths`, all of them deviation #3's counters. That is the tool working correctly and the
> invocation being wrong.

**Decided by:** Shantanu — fix it at the content boundary rather than with a fallback that
guesses; own commit, after the extraction was green, with the vacuous-pass caveat stated up
front rather than discovered afterwards.
**Test:** `tests/equivalence/src/pathogen-x.test.ts` (8 cases, including both arms of the
flag-stripped experiment), plus five schema-rejection cases in
`packages/content/src/load.test.ts`.
**Related:** [`FINDINGS.md`](FINDINGS.md) #13 (the defect), #22 (the pattern),
#23 (the mirror), [`CONTENT_REACHABILITY.md`](CONTENT_REACHABILITY.md) (the generated evidence).

---

## 6. An unknown cell key errs in the port and CRASHES legacy

**Legacy behaviour.** `moveDestinations` (`v2_engine.js`, the `brainSlow` helper it calls) reads
`cell.zone` with no guard. An action whose `cell` is not a roster key — `{action: 'move', cell:
'zzz', …}` — therefore **throws a `TypeError` out of `applyAction`** instead of returning an
error result.

**Port behaviour.** `packages/engine/src/queries.ts` opens `moveDestinations` with
`if (!c || ck === 'bcell') return [];`, so the same action flows to the `!d` guard in `move` and
returns `err('Illegal move.')` like every other rejected action.

**Why not preserve it.** The contract is bug-for-bug, but this bug is UNREACHABLE through the
proof: the corpus's action vocabulary — the bot's and the fuzzer's — never contains an unknown
cell key, so no recorded game can distinguish the engines here, and `noUncheckedIndexedAccess`
forces the port to write *something* for the miss. Reproducing a crash that nothing can reach
would mean hand-writing a `throw` the compiler otherwise forbids, to be faithful to behaviour no
test can observe. An engine boundary that errs beats one that throws, and Phase 3 puts network
input behind this exact surface.

**How it was found** — worth recording because nothing was looking for it: a rule-B
demonstration at the v4-provider reconciliation ([`FINDINGS.md`](FINDINGS.md) #46) exhibited the
port's guard by replaying the action against legacy, and legacy crashed. The demonstration was
rewritten to exhibit the port and the crash became this entry.

**Decided by:** Shantanu — "leave it recorded and unfixed; it is legacy behaviour and the port's
is better", at the P2.2 board session.
**Test:** `tests/equivalence/src/queries.test.ts`, `deviation #6` describe block — both
directions asserted: the port errs `'Illegal move.'`, legacy throws `TypeError`.

---

## 7. `handOverCaptaincy`: the engine can be told the room has a new captain

**Legacy behaviour.** No such action. The captain is set once, by `newGame`, and nothing can change
it; `applyAction` answers the unknown name with a refusal. `tools/legacy/server.js` moves its ROOM'S
captain in `ensureCaptain()` and never the game's, so a captain dropping mid-game left the table
unable to allocate, begin command or end the turn until they came back. It was never hit on a LAN
table, where the captain rarely drops.

**Port behaviour.** One new action, inside the multiplayer block of `applyAction`:

```ts
{ action: 'handOverCaptaincy', pid: <current captain>, toPid: <new captain> }
```

- **Only the current captain may send it** — the room sends it on behalf of one who has dropped — so
  no player can use it to seize the captaincy. The room also refuses it from every client, a second
  and independent guard.
- `toPid` must be a player in the game, as `allocateAP` already requires, with the same error.
- **During allocation, the unallocated pool moves with the captaincy**, because "unallocated AP sits
  with the captain" is the engine's own rule (`allocateAP`) and a new captain with an empty pool
  would have nothing to hand out. **In command, budgets are left alone**: a player's budget is theirs
  to spend, the old captain's included.
- Handing it to the captain already holding it is a no-op and a success.

**Why an engine change, in a phase whose definition of done said the engine is unchanged.**
[`FINDINGS.md`](FINDINGS.md) #78 set out the two fixes. The other was for the room to write
`g.captain` and move the pool itself — but where the pool lives is a rule, and a rule re-implemented
outside the engine is the exact failure the architecture exists to prevent. **The rule stays in the
engine, and the cost is stated rather than hidden:** [`PHASE3_BRIEF.md`](PHASE3_BRIEF.md) v1.1
amends the phase's "engine unchanged" line to say so.

**Evidence that the change is confined.** The corpus is single-player and never sends the action,
so its silence is not evidence — the argument #4 makes. `tests/equivalence/src/captaincy.test.ts`
supplies both halves: legacy refuses the action and the port hands over; and **six other multiplayer
paths × 5 seeds stay byte-identical to legacy** — plain allocation, give and return, confirm then
end the turn, and a non-captain trying to confirm or begin. The addition answers to its own action
name and nothing else.

Exactly one path differs:

| | legacy | port |
|---|---|---|
| `handOverCaptaincy` from the captain | refused (no such action) | the captaincy moves; in allocation, so does the pool |
| `handOverCaptaincy` from anyone else | refused | refused: *"Only the captain can hand over the captaincy."* |

The new error string is in the engine catalogue (`actions.onlyTheCaptainCanHandOver`), regenerated by
`tests/equivalence/i18n-extract.ts` and held there by the drift test — which is how its absence was
found: the drift test failed until it was added.

**Decided by:** Shantanu, 21 September 2026 — *"For the ruling happy to go with your recommendation."*
**Test:** `tests/equivalence/src/captaincy.test.ts`, seven cases including the confinement check; and
in the room, `packages/room/src/wire.test.ts`, *"captain succession reaches the engine"*. Mutation
controls `engine-captaincy-holder-only`, `room-captain-reaches-engine` and `room-only-action`.

## 8. Undo gives a player's Action Points back in a game played together

**Legacy behaviour.** `pushUndo` (`v2_engine.js`) snapshots the undoable slice of the state, and the
Action Points it holds are `g.ap`, single player's. Played together a player spends from their own
budget (`spendAP` charges `g.apBudget[pid]`), which the snapshot does not hold, so an undo returned
the piece and **kept its point spent**. Measured on 27 September 2026 in a two-player game: a budget
of 2, 1 after a move, and still 1 after the undo, with the piece back in the bloodstream. Legacy's
relay (`tools/legacy/server.js`) let an undo through from any player, since its seat check names no
seat for one, and its table display had a "director undo" as well: either took back whatever was
last on the table's one stack, whoever had done it, and kept the point spent. This relay refused undo
in a room until v4 ([`FINDINGS.md`](FINDINGS.md) #79).

**Port behaviour.** The snapshot also holds the budgets, **in a game played together only**, and an
undo restores them with everything else it restores:

```ts
...(g.multiplayer ? { apBudget: clone(g.apBudget) } : {}),   // pushUndo
if (u.apBudget !== undefined) g.apBudget = u.apBudget;       // undo
```

Alone the key is never written, so a single-player snapshot is legacy's to the byte.

**Why an engine change.** Undo together was ruled on 27 September 2026, after the P3.6 session, where
an accidental tap cost a player points (*"an accidental touch wastes precious APs"*). The room allows
an undo only for a player's own moves while nobody else has acted since, which it can decide without
the engine; but refunding the points is a rule about the state, and a rule re-implemented in the room
is what the architecture exists to prevent (the argument #7 makes). Of three ways offered, this one
was ruled: *"Go with A"*. [`PHASE3_BRIEF.md`](PHASE3_BRIEF.md) v1.9 amends "the engine unchanged" to
name it beside #7.

**Evidence that the change is confined.** The corpus is single-player, so its silence is not
evidence, the argument #4 makes; it stays green (400 of 400, run uncached on the change).
`tests/equivalence/src/undo-budget.test.ts` supplies both halves:

- **What changed:** after a move and an undo, legacy's budget is one short and the port's is back,
  the piece back in both, on three seeds.
- **What did not:** alone, a snapshot never holds the budgets, and a move and its undo are
  byte-identical to legacy on five seeds. Together, with the snapshots' budgets set aside, every path
  without an undo (moves, repeated moves, the end of the turn) is byte-identical to legacy on five
  seeds. The snapshots themselves are the one other place the change shows, and they are where it
  was made.

| | legacy | port |
|---|---|---|
| a snapshot, alone | no budgets | no budgets |
| a snapshot, together | no budgets | the budgets |
| an undo, together | the piece back, the point spent | the piece back, the point back |

**Decided by:** Shantanu, 27 September 2026 — *"Go with A"*.
**Test:** `tests/equivalence/src/undo-budget.test.ts`, four cases including the confinement checks;
in the room, `packages/room/src/room.test.ts`, *"undo, played together"*; over real sockets,
`packages/server/src/relay.test.ts`. Mutation controls `engine-undo-refunds-budget`,
`engine-undo-budget-together-only`, `room-undo-own-moves-only` and `room-undo-ends-when-others-act`.

---

## 9. `spendAP` for no player writes nothing, where legacy writes a budget named "null"

**Legacy behaviour.** `spendAP` (`v2_engine.js:852`), played together, charges whichever player it is
given and does not check that it was given one:

```js
g.apBudget[pid] = Math.max(0, (g.apBudget[pid]||0) - n);
```

Given no player, JavaScript makes `null` the key `"null"`, and a budget of 0 for nobody appears in the
state.

**Port behaviour.** Played together, it returns first:

```ts
if (pid == null) return;
```

Alone, both charge single player's points before either reaches this line, so nothing changes there.

**Why an entry only now.** The guard has been in the port since Task B4 (5 August 2026) with no entry
here, so by this file's own rule it was a bug in the port until it was ruled on. It was found on 28
September 2026, holding the multiplayer arms Phase 3 owed to legacy's own functions
([`FINDINGS.md`](FINDINGS.md) #98). It is kept because it keeps a budget for nobody out of the game's
state, and keeping it changes no code.

**This is not an engine change.** No line of the engine moved for it. The Phase 3 brief's "the engine
unchanged but for `handOverCaptaincy` and undo's Action Points together" (#7, #8) still holds: this
records a difference the port has had since Task B4, not a new one.

**Evidence that it is confined.** No game reaches it. `spendAP` is internal to legacy and on the port's
`./internal` entry only, and its callers pass the acting player, which played together is never
missing: the room gives every action the player who sent it (`packages/room/src/room.ts`,
`pid: pidOfMember(me)`). A hand-built action with no player does reach it, in a state given a free
action by hand, which no game has, since nothing grants one ([`FINDINGS.md`](FINDINGS.md) #99, #29).
`tests/equivalence/src/multiplayer-arms.test.ts` holds everything around it to legacy: `spendAP` for
real players, never below 0; five paths through `applyAction` on five seeds, byte-identical; and that
hand-built action on five seeds, byte-identical but for the budget named "null".

| | legacy | port |
|---|---|---|
| `spendAP`, alone | single player's points charged | the same |
| `spendAP` for a player, together | their budget charged, never below 0 | the same |
| `spendAP` for no player, together | `apBudget.null = 0` | nothing written |

**Decided by:** Shantanu, 30 September 2026 — *"I will go with your suggestion"*, which was to keep
the guard.
**Test:** `tests/equivalence/src/multiplayer-arms.test.ts`, two cases: *"spendAP for no player: legacy
writes a budget named "null", the port writes nothing"*, and *"an action with no player reaches it, let
through by another cell's free action"*. Mutation control `engine-spendap-no-player`, which removes
the guard and sees both fail.

---

## 10. The engine change queue: nine ruled changes, and the oracle becomes "the original, as ruled"

**What changed, and why an entry.** The queue ([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md))
ran on 30 September 2026, as its own piece between Phase 3 and Phase 4 ([`FINDINGS.md`](FINDINGS.md)
#101). Nine of its ten changes make the port differ from `tools/legacy/v2_engine.js` as it stands,
so by this file's own rule each is listed here, below. The tenth, Q8, changed how five log lines are
written in the source and not a byte of what the engine writes, so it is not a deviation.

**The oracle.** A deliberate rule change breaks the corpus by design, and the obvious repair,
comparing the port with a snapshot of itself, is a test that cannot fail. Each change was instead
made twice, independently: in the port, and as an edit to the original's source applied in memory by
the harness (`tests/equivalence/src/ruled.ts`; the file in `tools/legacy/` is never touched). **The
corpus now compares the port with the original as ruled**, over every recorded game. Each edit must
match exactly once or the harness refuses it, so an edit made stale by any later change is caught
rather than silently skipped (`ruled.test.ts`). The untouched original stays loadable
(`loadOriginalLegacy`), and every rule change below is also run against it as a CONTROL, which must
show the OLD rule: that is what shows each test looks where its rule changed.

**Decided by:** the method, Shantanu, 30 September 2026 (*"1. Yes"*, to the oracle; *"Do it one
shot please"*, one PR with a commit per change). Each change's own ruling is in its row.

### 10.1 to 10.9, one per change

| # | Change | Legacy | Port | Decided by | Test, and control |
|---|---|---|---|---|---|
| 10.1 | **Q1** antibodies may attempt a trypanosome | `neutralise` and `canNeutralise` refuse every parasite, so the coat-change roll on its only `variant` card never fires | a parasite carrying a `variant` may be neutralised, and the roll can fire | Kartik, 5 September 2026, option (a); [`FINDINGS.md`](FINDINGS.md) #4 | `queue-rules.test.ts`, Q1; `reachability.test.ts`, *"SINCE QUEUE Q1, the same real play makes the coat change"*. Control `queue-q1-antigenic-variation-reachable` |
| 10.2 | **Q2** the Helper T-Cell's free-action slot removed | `g.free`, `hasFree`, `spend`'s free branch and the `free` view key, which nothing ever grants | none of them | Kartik, 5 September 2026; #29, #99 | `multiplayer-arms.test.ts`, *"queue Q2 closes FINDINGS #99"*. Control `queue-q2-no-free-actions` |
| 10.3 | **Q3** Pathogen X's tropism declared | no `TROPISM` entry; `rollOrgan` falls through its `!declared` branch | `"Pathogen X": "any"` | Kartik, 5 September 2026; #13, whose other lookup miss is #5 above | `pathogen-x.test.ts`, *"Q3: declaring Pathogen X a generalist changes no play"*: the same organ in the original, the original as ruled and the port, on 120 seeds. Control `queue-q3-no-play-change` |
| 10.4 | **Q4** an antivenom kill teaches no memory | on Training, a kill by antivenom grants memory of the venom, which its own log line denies | it does not | Kartik, option (a); #55 | `queue-rules.test.ts`, Q4. Control `queue-q4-antivenom-no-memory` |
| 10.5 | **Q5** the invader id counter kept in the game | a module counter, reset at `newGame`, absent from the state, so a resumed game reuses ids | `g.idCounter`; a save from before carries forward, its counter worked out from its own ids | queued at P2.5; the carrying forward, Shantanu, 30 September 2026 (*"3. Ok"*); #56 | `resume-ids.test.ts`, on real saves from the original. Control `queue-q5-old-save-carried-forward` |
| 10.6 | **Q6** a resident's Recall, a new action | no such action: a resident walks back one step at a time | `resrecall` returns it to its organ box in one move for one Action Point, undoable | Kartik, ruling 1, 5 September 2026; its words approved by Shantanu, 30 September 2026; #5 | `queue-rules.test.ts`, Q6; `resident-reasons.test.ts`; `offered.test.ts`. Controls `queue-q6-recall-undoable`, `queue-q6-recall-in-the-move-class`, `queue-q6-recall-offered-where-accepted` |
| 10.7 | **Q7** the actions' numbers moved into content | six literals in the engine: neutralise's toxin cost, the antivenom dose, degranulate's cost and damage, strike's damage, the memory response on Hard | the same six values, read from `tuning.json` | Shantanu, at CP2, widened 6 September 2026; #52 | no change in play: the corpus holds it to the original with no edit made for it. Control `queue-q7-engine-reads-content` |
| 10.8 | **Q9** degranulate burns the organ only where the fight is | the organ burns when the target is anywhere on its branch | only at step 0, in the organ | Shantanu, S25 pass, 5 September 2026; #57 | `queue-rules.test.ts`, Q9. Control `queue-q9-burn-where-the-fight-is` |
| 10.9 | **Q10** the inert `science` field removed | set from a config flag, copied into the view, read nowhere | gone from the state, the view, `newGame`'s config and the session's | Shantanu, 6 September 2026 | `construct.test.ts`, *"projects identically across the whole B2 state corpus"*. Control `queue-q10-science-gone` |

**What the reference bot sees.** Under the balance panel, Normal and Hard play identically before
and after, to the fourth decimal of every metric, and only Training moved, by about 1σ
([`ENGINE_CHANGE_QUEUE.md`](ENGINE_CHANGE_QUEUE.md), "How it ran"). That is a statement about the
bot as much as the rules: it plays about six of the fourteen seats (`CLAUDE.md`, Known issues).

---

## 11. A venom is never remembered: no vaccine against one, and no memory response to one (queue Q11)

**Legacy behaviour.** `vaccinate` accepts any disease the body has seen, a venom included, and a
completed vaccine gives memory of it; on a later arrival the draw marks a remembered venom, and the
memory response destroys it, free on Normal and for 1 Action Point on Hard. A game from before
queue Q4 can also remember a venom killed by antivenom on Training.

**Port behaviour.** `vaccinate` refuses a venom: *"There is no vaccine against venom: it acts in
minutes, and even a remembered response takes days. Only antivenom works."* The draw never marks a
venom remembered, whatever memory the game carries. Toxins keep their vaccines, because toxoid
vaccines are real (diphtheria's); the three venoms are the deck's Snake venom, Russell's viper venom
and Red scorpion sting.

**Why.** It is the biology. Venom acts in minutes; a memory response makes new antibodies in days;
no vaccine against a venom is licensed for people. The game's own texts already said so: passive
immunity leaves no memory, and a second bite needs a second dose. This answers the second question
of [`FINDINGS.md`](FINDINGS.md) #55, which Kartik's ruling of 5 September had not taken up.

**The oracle.** As for #10: made twice, in the port and as two edits to the original in
`tests/equivalence/src/ruled.ts`, which the corpus compares.

**What the reference bot sees.** It vaccinated against venom on Normal: with Q11, Normal failed the
old bands, its trunk kill share falling from 0.9771 to 0.9668 (−6.5σ), since it never uses
antivenom. Training cannot show it, having no vaccines. The bands were recalibrated with the rules
version, 4.1.0.

**Decided by:** Shantanu, 30 September 2026, on #55's second question: *"No I don't think it should
right? Do whatever is scientifically accurate."*
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q11 cases: *"a venom cannot be vaccinated
against"*, *"a toxin still can"* and *"a venom a game already remembers meets no memory response on
arrival"*, each in the port and the original as ruled, with the untouched original, which
vaccinated and remembered, as the control. Mutation controls `queue-q11-no-venom-vaccine` and
`queue-q11-no-memory-response-to-venom`. The screens' vaccine lab no longer offers a venom, held by
the offered-subset-of-accepted harness, which caught the offer on recorded Normal games before the
fix.

## 12. The gentlest difficulty is called Easy, in the one message where the engine names it (queue Q12)

**Legacy behaviour.** A vaccine asked for on the gentlest difficulty is refused with: *"On Training,
immunity comes from SURVIVING an infection — beat a disease and your body remembers it. Vaccines
come into play on Normal and Hard."*

**Port behaviour.** The same refusal, on the same condition, at the same cost of nothing: *"On
Easy, immunity comes from SURVIVING an infection — beat a disease and your body remembers it.
Vaccines come into play on Normal and Hard."* **One word differs.** Nothing plays differently, and
the difficulty's key is `training` in both engines, in the content pack, in a saved game and in a
room, as it always was: only what a player reads has changed.

**Why.** Shantanu ruled on 1 October 2026 that Training is renamed Easy
([`LOOK_PLAN.md`](LOOK_PLAN.md) §1, ruling 5, and §6: *"The word changes on the screens, in the
engine's own messages, and in the printed rulebook, quick reference and study packet, in one change,
so the table and the app keep agreeing"*), and on 2 October, asked whether it should wait for the
guided game: *"Now"*. This is the engine's part of that one change. It is the only message of the
engine's 196 that said Training. (*Corrected the same day:* this read "the only message that names
a difficulty to a player". Two do; the other names Hard, in the refusal of a memory response for
want of an Action Point, and is untouched.)

**It is an engine text change, and CLAUDE.md says such a thing is refused as a matter of style and
made only as a deliberate, isolated change measured against the corpus.** This is that: it was
ruled, it is one string, and it was made the queue's way.

**The oracle.** As for #10 and #11: made twice, in the port and as one edit to the original in
`tests/equivalence/src/ruled.ts`, which the rig applies in memory and the corpus compares. The
original's file is not touched.

**The rest of the one change, which is not the engine's:** the seven sentences of the screens'
catalogue and the one cell label that said Training; and the printed texts, where the word was
replaced 9 times in the rulebook, twice in the quick reference and 4 times in the study packet. The
study packet's sentence about how T cells are trained (*"When that training fails in one
direction you get autoimmune disease"*) is about the immune system and was left alone.

**The rules version** moves from 4.1.0 to 4.1.1 with it, and the content from 1.2.0 to 1.3.0. The
rules play as they did; the version moves because the two ends of a game played together must not
be on different wordings without being told, and the relay refuses any other version exactly. The
balance bands were measured again for the new version, on 24 arms and 150,000 games: every number
in the file is what it was, to the last digit, and only the versions, the commit and the time
differ.

**Decided by:** Shantanu, 1 and 2 October 2026.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q12 cases: *"a vaccine is refused there
by name, as Easy, in the port and the original as ruled"*, with the untouched original, which still
says Training, as the control. Mutation control `queue-q12-the-engine-says-easy`.

## 13. A game may be handed its first turns, written (queue Q13)

**Legacy behaviour.** Every turn's arrivals are dealt. A die says how many. For each, a roll says
whether it is a disease the body has met before; if not, it is the top card of the shuffled deck. A
worm past its cap is swapped for the next card that is not one.

**Port behaviour.** The same, for every game that is handed nothing. A game may instead be handed
`written`: the diseases that arrive on its first turns, turn by turn, by name. On such a turn
**exactly those arrive, in their order: no die for how many, none for a disease met before, the
deck not touched, the worm cap swapping nothing.** The draw that places the last written turn
removes the field, and from the next turn the game is dealt as ever. A name no card carries is
refused when the game is made.

**Why.** Shantanu ruled on 2 October 2026 that the guided game scripts everything
([`LOOK_PLAN.md`](LOOK_PLAN.md) §18), and the same day ruled its seven turns as listed (§19). A real
game cannot be made to show them: measured on 800 seeded Easy games, all nine kinds of invader
arrive in one game in 1 of 100, and in none by turn 12.

**What it does not change.**

- **No rule.** What an arrival does, once it has arrived, is what it always did. Pathogen X still
  breaks in on its own turn, on top; a remembered disease is still marked; a written worm still
  counts toward the game's cap.
- **No game that is not handed the writing.** Its state is what it was, key for key, and it draws
  the same random numbers in the same order. The corpus hands no game the writing, so it is
  unchanged and still compares the two engines byte for byte.
- **No game played together.** A room makes its game from a message that carries a difficulty and
  nothing else, so a room cannot hand a game the writing.
- **The rules version: it stays 4.1.1,** by ruling the same day (*"Agree"*). No rule changed, and
  nothing two phones send each other changed.

**The dice are not part of it.** The guided game fixes them with a seed, outside the engine, as the
measuring page does.

**The oracle.** As for #10 to #12: made twice, in the port and as five edits to the original in
`tests/equivalence/src/ruled.ts`, which the rig applies in memory. The original's file is not
touched.

**Decided by:** Shantanu, 2 October 2026.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q13 cases: a written turn brings exactly
what is written and rolls nothing, in the port and the original as ruled; the two hold the same game
after every action of it, compared as the corpus compares; the last written turn's draw removes the
writing and the next is dealt by the dice; a written turn is exact where the worm cap would swap; a
name no card carries is refused in the same words; a game handed nothing carries no writing and
rolls as it always did; and the untouched original, handed the same turns, deals by the dice all
the same, which is the control. Mutation controls `queue-q13-a-written-turn-rolls-nothing` and
`queue-q13-a-written-turn-brings-what-is-written`.

## 14. An antibody coats: the engine no longer says "tagged" (queue Q14)

**Legacy behaviour.** One action, `tag`, spends an antibody on a bacterium, a worm or a parasite and
marks it. Three of the engine's sentences call that "tagged":

- the log, for a bacterium or a parasite: *"Antibody **tagged** Whooping cough."*
- the refusal of the action on anything else: *"Pick an untagged bacterium, worm or parasite."*
- a resident with nothing to eat: *"Nothing to engulf where it stands — move it onto a virus or a
  tagged bacterium first."*

Six others call the same thing a coat: *"Coat it with an antibody first"* (twice), *"Antibodies
**coated** the Roundworm"*, *"Memory antibodies coated …"*, *"Complement coated …"*, *"Coat it,
then the Eosinophil strikes"*.

**Port behaviour.** The same action, on the same things, at the same cost, with the same mark. The
three sentences say *coated*, *uncoated* and *a coated bacterium*. **Three words differ.** Nothing
plays differently.

**Why.** The screens had followed the log: a bacterium's button said Tag, a worm's and a
parasite's said Coat, and How to play and the printed rulebook said Coat of all three. A newcomer
met two words for one thing, and the guided game had to say that a tag coats. Asked which it should
be, Shantanu asked back on 2 October 2026: *"Which all pathogens does this apply to? Bacteria and
worms? Anythibg else? Is it scientifically differnt for different pathogens? If it is then keep the
name what makes sense scientifically for those pathogens. If it is the same then I guess coat is
better."*

**It is the same, so it is coat.**

- **What it applies to:** a bacterium, a worm and a parasite, and nothing else. A virus, a toxin
  and malaria in the blood are neutralised, which is a different act: there the antibody alone
  stops the thing. A fungus cannot be coated in this game, and a virus hiding in a cell cannot be
  reached.
- **What the antibody does is one thing.** Its arms bind the pathogen's surface and its stem is
  left pointing outward, for a cell's receptors to hold. That is what the Clay piece of a coated
  microbe shows.
- **What differs is what a cell then does, and that has its own word already.** A phagocyte
  swallows a coated bacterium: opsonisation in the strict sense, and the game's Engulf. A worm is
  too large to swallow, so the eosinophil holds on by the antibodies and empties its granules
  against it: the game's Strike and Degranulate.
- **The printed rulebook names the action "Coat (tag)"** and says of all three: *"Spend one
  antibody cube of the matching class to coat a bacterium, worm or parasite"*.
- **A limit, said plainly:** against worms the body mostly uses another class of antibody than
  against bacteria. The game's antibody classes follow the antigen and not that, and this change
  claims nothing about it either way.

**It is an engine text change,** refused as a matter of style and made only as a deliberate,
isolated change measured against the corpus. This is that: it was ruled, it is three sentences, and
it was made the queue's way.

**The oracle.** As for #10 to #13: made twice, in the port and as three edits to the original in
`tests/equivalence/src/ruled.ts`, which the rig applies in memory and the corpus compares. The
original's file is not touched.

**The rest of the one change, which is not the engine's:** the row's word for the action is Coat
on every target, where it was Tag on a bacterium; two sentences about what a resident eats say
coated; and the lesson's two sentences that said "then Tag" say "then Coat". **The printed texts
are not changed:** they say Coat. The rulebook's heading *"Coat (tag)"* and the word *untagged*,
once in the rulebook and once in the study packet, are Kartik's to keep or change. *(Corrected the
same day: "untagged" was four times in the rulebook and once in the study packet. Shantanu ruled
them changed, and they are: `LOOK_PLAN.md` §22.)*

**The engine's own names are not changed:** the action is still `tag` and the mark still
`tagged`, in both engines, in a saved game and in a room. Only what a player reads has changed.

**The rules version** moves from 4.1.1 to 4.1.2 with it, and the content from 1.3.0 to 1.4.0, for
the reason #12 gives: the rules play as they did, and the two ends of a game played together must
not be on different wordings without being told. The balance bands were measured again for the new
version, at commit `11aba72`, on 24 arms and 150,000 games: every number in the file is what it
was, to the last digit, and only the versions, the commit and the time differ.

**Decided by:** Shantanu, 2 October 2026.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q14 cases: a coated bacterium logged as
coated and both refusals, in the port and the original as ruled, with the untouched original, which
still says tagged, as the control. Mutation control `queue-q14-the-engine-says-coated`.

## 15. Diphtheria and Anthrax are bacteria that release their toxins (queue Q15)

**Legacy behaviour.** The deck's Diphtheria and Anthrax cards are toxins: not alive, 2 steps a
turn, stopped only by antitoxin. The tables also carry a record for *Diphtheria toxin*, with a
class and a target, that nothing in the game can produce ([`FINDINGS.md`](FINDINGS.md) #23). Three
bacteria release a toxin if left uncoated for 3 turns: Tetanus, Cholera and Gas gangrene.

**Port behaviour.** Five do. **Diphtheria** is a bacterium of the extracellular class, entering by
the nose and heading for the lungs; left uncoated for 3 turns it releases Diphtheria toxin, which
heads for the heart, as that record always said. **Anthrax** is a bacterium of the same class,
entering by a wound and heading for the lungs as before, at the 2 steps a turn it moved as a
toxin; left uncoated for 3 turns it releases Anthrax toxin, which heads for the heart or the liver.
Botulism and Shiga toxin stay toxin cards.

**Why.** Diphtheria is an infection: a bacterium growing in the throat, whose toxin does the
killing. The card called it a toxin and its text said the toxin "is pre-formed", which is not
true of diphtheria. Shantanu, 2 October 2026: *"this must be corrected asap, it should be a
bacterium thay releases toxins"*, and of the proposal that followed, *"Agree with everything.
Wherever any doubt in this take your own call for whatever works best."* The proposal:

| Put to him | Built |
|---|---|
| Diphtheria: a bacterium, extracellular class, by the nose, for the lungs; its toxin, after 3 turns uncoated, for the heart | So |
| Its card text, which said the toxin is pre-formed, reworded | "Left alone, the bacteria release a TOXIN that attacks the heart", and how to beat it |
| Anthrax is the same case and goes with it | So. Its toxin is new to the pack |
| The guided game's fifth turn used Diphtheria as its toxin: Botulism instead | So. Its seed still plays it |

**Taken as Claude's own call, on his word:**

- **Anthrax keeps its speed.** The original's list of fast diseases has a note where Anthrax would
  be: *"Anthrax is a toxin and is already speed 2."* So it was meant to be fast, and as a
  bacterium it is on that list at 2.
- **Where Anthrax toxin heads: the heart or the liver.** The toxin's lethal part acts on the heart
  and the blood vessels and its other part on the liver; the pack had no record, so one was
  written, with five short sentences for its card.
- **Botulism stays a toxin.** What makes a person ill from food is toxin already made in the food,
  with no infection. **Shiga toxin** is a card named for the toxin itself, and stays.

**It is a change to the deck, not to a rule's working.** No line of the engine's code changed:
what changed is five of its tables, in the content pack and, as eight ruled edits, in the
original. The schema, the pack's own test and the library no longer allow a record with no
parent, since there is none.

**The oracle.** As for #10 to #14. The queue's tests show a Diphtheria and an Anthrax that arrive
as bacteria of the extracellular class and, left for three spreads, release their toxins, in the
port and the original as ruled, the two in the same state to the last field; and the untouched
original, where each is a toxin card and no such toxin appears, as the control.

**What it does to the printed game.** The rulebook, the quick reference and the lists of what each
class covers say so. **The printed cards for the two cannot change:** the rulebook now carries a
note telling a player how to play them.

**The rules version** moves from 4.1.2 to 4.2.0 and the content from 1.4.0 to 1.5.0: the deck
plays differently, so this is a step of the middle number, where the wording changes before it
were steps of the last. The relay refuses any other version exactly. **The balance bands were
measured again** at commit `f3f0ce7`, on 24 arms and 150,000 games, and this time they moved, as a
changed deck should make them:

| The reference bot's games, 24 arms of 2,000 | Before | On the new deck |
|---|---|---|
| Normal: turns survived | 11.04 | 10.79 |
| Normal: antibodies made | 19.48 | 19.18 |
| Hard: turns survived | 8.85 | 8.63 |
| Hard: antibodies made | 15.09 | 14.82 |
| Easy: every metric | | within 1.3 band widths of where it was |

Two cards that an antibody used to stop outright are now bacteria that divide and release a toxin,
and the reference bot's games on Normal and Hard end a little sooner. **That is the bot's games
changing, not a measure of how hard the game is:** the bot plays about six of the game's fourteen
seats. The win rate under the reference bot v1, at 48,000 games per difficulty, reported and not
gated: Easy 54.5% to 52.0%, Normal 0.30% to 0.15%. A held-out arm passes the new bands on all
three difficulties. One of the panel's own fast controls lost its verdict at its small scale and
was narrowed to what holds ([`FINDINGS.md`](FINDINGS.md) #121).

**Decided by:** Shantanu, 2 October 2026.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q15 cases. Mutation controls
`queue-q15-diphtheria-is-a-bacterium` and `queue-q15-anthrax-releases-its-toxin`.

## 16. The Killer T-Cell is told of a hidden pathogen, not a hidden virus (queue Q16)

**Legacy behaviour.** A snipe with nothing in range is refused with *"No hidden virus in range."*

**Port behaviour.** The same refusal, on the same condition: *"No hidden pathogen in range."*
**One word.** Nothing plays differently.

**Why.** What the Killer T-Cell snipes is anything hiding inside one of your cells, and two of the
thirteen diseases of that kind are protozoa, Toxoplasmosis and Chagas disease. The kind's name on
the screens was "Hidden Virus" and is "Hidden Pathogen" by ruling (2 October 2026,
[`LOOK_PLAN.md`](LOOK_PLAN.md) §22), and this sentence was held for the next version of the rules,
which queue Q15 is.

**The oracle.** Made twice, as #12 and #14 were. Test: the Q16 cases, with the untouched original,
which still says virus, as the control. Mutation control
`queue-q16-the-engine-says-hidden-pathogen`.

**Decided by:** Shantanu, 2 October 2026.


## 17. A NET holds only what is outside cells (queue Q17)

**Legacy behaviour.** The Neutrophil's NET clears every invader on its step but toxins and venom,
which are not alive, and worms and parasites, which are too big. So it also clears a hidden
pathogen, a pathogen inside a macrophage, and malaria at every stage ([`FINDINGS.md`](FINDINGS.md)
#136).

**Port behaviour.** It clears none of those three. With nothing on its step that it may take, it
is refused with *"Nothing here a NET can catch — a NET holds living microbes outside your cells, but
toxins and venom are not alive, and worms and protozoa are far too big."* The dash is the
original's: engine text is changed only where its meaning must change.

**Why.** A NET is the neutrophil's own DNA thrown out into the tissue. It traps microbes outside
cells and does not reach into one. The game's answer to a pathogen inside a cell is the Killer
T-Cell and the NK Cell, and the NET let a player skip them.

- **Malaria at every stage, the travelling one included.** The original already keeps protozoa out
  of the NET: the parasite kind, and its refusal's own words. Malaria is a protozoan, and in the
  liver and for most of its blood stage it is inside a liver cell or a red cell. The smaller rule
  is the one the original already had, applied to the one protozoan it missed. Shantanu was asked
  whether blood-stage malaria counts, with a recommendation that it does, and answered *"yes do it
  now"*; he was told that was read as yes to both.
- **Inside a macrophage.** Only Kala-azar hides in one today, and it is a parasite, which the NET
  already left. The rule is written so that a later card that hides there cannot be netted.

**What a player reads.** Two sentences of the screens said a NET traps every living microbe on its
space: the Neutrophil's hint and the guided lesson's NET step. They say the ones outside your cells,
in English and Hindi. The Neutrophil's cell card already said *"nothing hiding inside one of your
own cells"*.

**The guided lesson.** Its one NET is cast on Candida on the third turn, after the two hepatitis
viruses are gone. Its seed, 37, still plays it whole.

**The reference bot** never moves the Neutrophil off the bloodstream, so it never casts a NET, and
this change does not reach its games.

**The oracle.** Made twice, in the port and as two edits to the original applied in memory. The
queue's tests stand the Neutrophil on a step with a bacterium and a hidden pathogen, a travelling
malaria, or a malaria in the blood: the NET takes the bacterium and leaves the other, in the port
and the original as ruled, the two in the same state to the last field. With the other alone it is
refused in the new words and costs nothing. The untouched original takes both: the control.
Mutation controls `queue-q17-the-net-leaves-a-hidden-pathogen`, `queue-q17-the-net-leaves-malaria`
and `queue-q17-the-net-says-outside-your-cells`.

**Printed.** The rulebook's NET section, the quick reference and the study packet say so.

**Decided by:** Shantanu, 4 December 2026 (to be made on 9 or 10 December, as relayed by the
session working on the pitch), and 6 December 2026 (made now, blood-stage malaria included).

## 18. Transfusion malaria arrives in the blood, with no liver stage (queue Q18)

**Legacy behaviour.** The card plays as the mosquito's malaria does: it travels the Blood route as
a sporozoite, heads for the liver, hides inside liver cells for 3 turns, bursts into three
blood-stage parasites, and marks the game so that malaria may relapse later. Its card said it goes
directly to the liver.

**Port behaviour.** It arrives already in the blood stage and heads for the spleen or the brain,
which is where blood-stage malaria heads in the original's own table (*Malaria (blood)*). It never
hides in the liver and never marks the game for a relapse. What reaches it is what reaches
blood-stage malaria: antibodies and the Monocyte, and since queue Q17, no NET. Its card says: *"It
SKIPS the mosquito and the liver. The parasites arrive already inside red blood cells, so there is
no liver stage and nothing hides there to come back later."* In Hindi too.

**Why.** Parasites in transfused blood are already inside red blood cells: there is no sporozoite
and no liver stage, so nothing in the liver can wake later, as the medical students said
([`LOOK_PLAN.md`](LOOK_PLAN.md) §41). The card alone could not be changed: it would have said one
thing while the board did another.

**How.** One new optional field of a card in the content pack, `bloodStage`, set on that one card;
the engine starts a malaria card so marked in the blood stage. Its target is a row of the pack's
table. The engine names no disease.

**A game saved before this** is carried forward, as every older save is. A transfusion malaria
already in it, or its card still in its saved deck, has no mark and travels as a sporozoite, but it
heads for the spleen or the brain, and a sporozoite that reaches an organ other than the liver is
in the blood stage from there, by a rule the original already had. Every difficulty has both
organs in play, so it does not reach the liver either.

**The oracle.** Made twice, in the port and as three edits to the original applied in memory. The
queue's tests show it arriving in the blood stage, and, left alone for fifteen spreads on five
seeds, heading for the spleen or the brain and never hiding in the liver, the port and the original
as ruled in the same state to the last field. The untouched original, where it arrives as a
sporozoite and hides in the liver, is the control. Mutation controls
`queue-q18-transfusion-malaria-arrives-in-the-blood` and
`queue-q18-transfusion-malaria-heads-for-the-spleen-or-brain`.

**Printed.** The rulebook's malaria section, the quick reference and the study packet say so; a
printed Transfusion malaria card is played this way, whatever organ it names.

**The rules version** moves from 4.2.0 to 4.3.0 and the content from 1.5.0 to 1.6.0, with #17: the
game plays differently. The relay refuses any other version exactly. **The balance
bands were measured again** at commit `862d925`, on 24 arms and 150,000 games. Every metric moved by
less than one sd(arm) on every difficulty, the most being Normal's antibodies made, 19.18 to 19.27:
for the reference bot, one card of 97 plays differently, and it never casts a NET. A held-out arm
passes the new bands on all three. Win rate under the reference bot v1, 2,000 games per difficulty,
reported and not gated: Easy 52.0% to 51.95%, Normal 0.15% as it was.

**Decided by:** Shantanu, 26 November 2026 (left for the next store build), 4 December 2026 (9 or
10 December) and 6 December 2026 (now).

## 19. A game may be handed what is already in the body (queue Q19)

**Legacy behaviour.** Every game begins with an empty body. Nothing is in it until turn 1's draw.

**Port behaviour.** The same, for every game that is handed nothing. A game may instead be handed
`placed`: invaders already in the body when it begins, each by its card's name, made as the draw
makes it, and for anything but a worm standing at a given step of its own route. They carry the
marks a draw leaves (the disease met, the body infected) and no line in the log. The deck is not
touched. A name no card carries, Pathogen X, a step off the route and a step given to a worm are
refused when the game is made.

**Why.** Scenarios, the second of the four foundations of the build plan Shantanu agreed on
17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §52): a set starting position. With Q13's written
arrivals, it is all a scenario needs from the engine; its goals and stars are read off the game
when it ends, outside the engine.

**What it does not change.**

- **No rule.** What a placed invader does is what any invader does.
- **No game that is not handed it.** Its state is what it was, key for key, and draws the same
  random numbers. The corpus hands no game a placing, so it still compares the engines byte for
  byte.
- **No game played together.** A room makes its game from a difficulty and a mode, and refuses
  every mode but the standard game.
- **The rules version: it stays 4.3.0.** By the precedent of Q13; **not yet ruled by him.**

**The oracle.** Made twice, in the port and as one edit to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** not yet ruled; built under the build plan's agreement of 17 December 2026.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q19 cases: what is placed is in the body
from the start, where it was put, in the port and the original as ruled; the two hold the same game
after every action; what cannot stand there is refused in the same words; a game handed nothing
begins empty; and the untouched original, handed the same, begins empty, which is the control.
Mutation control `queue-q19-placed-stands-where-put`.

## 20. A game may be handed what it is made of (queue Q20)

**Legacy behaviour.** Every game deals from the whole deck and plays every organ its difficulty
plays.

**Port behaviour.** The same, for every game that is handed nothing. A game may instead be handed a
`pool`: the diseases that may be dealt and the organs in play, by name. The deck holds only the
diseases named, and the organs only those named, each in the tables' own order, so a pool that
names everything is the very game no pool makes. A pool that leaves no organ or nothing to deal is
refused when the game is made. The session resolves a mode's packs to its pool (`poolFor`).

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §53): new organs are added
*"one by one. In the backend first"*, and nothing built now may block a new way in or a mode played
together. The core pack holds everything today; a new organ comes in a pack of its own, and is in a
game only when a mode plays that pack, so today's game does not change when one is added.

**What it does not change.**

- **No rule,** and **no game that is not handed it**: the corpus hands no game a pool.
- **Scenarios** are handed their mode's pool, which is the core's, the whole game; their test still
  makes each one in the real engine.
- **Not yet:** the routes. A pool limits what is dealt, so a route no dealt disease uses carries
  nothing; the lymph's hops still name every route. A pack that brings a new way in moves this.
- **The rules version: it stays 4.3.0,** as for Q13 and Q19. **Q19's was ruled so on 17 December
  2026** (*"Agree"*, item 1, [`LOOK_PLAN.md`](LOOK_PLAN.md) §53); this follows it, not yet ruled
  on its own.

**The oracle.** Made twice, in the port and as two edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu's direction of 17 December 2026; the change itself not yet ruled.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q20 cases: a pool that names everything
deals the game no pool deals, in both engines; a smaller pool deals and plays only what it names;
the two engines hold the same game after every action; a pool that leaves nothing is refused in the
same words; and the untouched original deals everything, which is the control. Mutation control
`queue-q20-pool-limits-the-deal`.

## 21. Skin, the first organ beyond today's seven (queue Q21)

**Legacy behaviour.** The body has seven organs. Every germ, whatever way it comes in, starts at
the outer end of its route and walks the blood before it reaches an organ's branch.

**Port behaviour.** The same, for every game that is not handed Skin. Skin is an organ of its own,
health 3, a branch of 3 steps, in a game only when its pool names it, so only in a mode that plays
the `skin` pack. With Skin in play:

- **Its branch is fed straight from the Contact and Wound ways in.** A germ by Contact or a Wound
  whose card heads for the Skin starts on the Skin's branch, at its outer step, and never passes
  through the blood. No die is rolled for it.
- **While the Skin is damaged, every germ by Contact or a Wound starts one step further in,** in
  every mode: on its route, or on the Skin's branch, never past step 1.
- **On Hard, while the Skin is damaged,** one more infection may arrive each turn new infections
  come: on a roll of 1, with a line in the log.
- **Its resident is a dermal macrophage.**

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §54): health 3 and branch 3
(S1); both penalties, the first in all modes and the second on Hard and up (S2); fed straight from
Contact and Wound, so skin germs never pass through the blood (S3). The skin is the body's first
barrier, and broken skin lets germs in faster and deeper, which is why burns so often become
infected.

**What it does not change.**

- **No game that is not handed Skin:** the corpus hands none, and the seven organs, their order
  and the dice are what they were. The difficulty's organ sets are unchanged.
- **No card yet heads for the Skin** in today's deck: the cards on a stand-in organ (Ringworm,
  Scabies and the rest) move when ruling S4 is built ([`TODO.md`](TODO.md) row 35). Until then a
  game with Skin in play deals germs that never land on it, and the test hands one its card.
- **The board does not draw Skin.** A mode offered to a player may not play an organ the board
  does not draw; the content refuses one when it loads. The one mode that plays Skin is not
  offered.
- **Not yet:** a seat for Skin's resident when played together ([`TODO.md`](TODO.md) row 34).
- **The rules version: it stays 4.3.0,** as for Q13, Q19 and Q20: nothing changes for a game that
  is not handed Skin. Not yet ruled on its own.

**The oracle.** Made twice, in the port and as six edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, rulings S1 to S3; the roll of 1 and the resident's name
are Claude's, not yet ruled.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q21 cases: Skin is in a game only
through the pool; a germ for the Skin by Contact lands on its branch, by the nose walks its route;
a damaged Skin lets Contact and Wound in one step further and the nose not; on Hard one more
infection arrives in some games and never on Easy or Normal; the two engines hold the same game
on every difficulty, Skin whole or broken; and the untouched original has no Skin, which is the
control. Mutation controls `queue-q21-skin-is-fed-from-its-way-in` and
`queue-q21-broken-skin-lets-in-further`.

## 22. A card goes to its real organ where it is in play (queue Q22)

**Legacy behaviour.** A card heads for the organs its TROPISM row names. Seventeen cards name a
stand-in, because their real organ is not on the board: Ringworm the lungs, Scabies the marrow,
and so on ([`TODO.md`](TODO.md) row 35).

**Port behaviour.** The same, in every game that does not play the real organ. A new table,
`TROPISM_REAL` beside `TROPISM`, names where a card really goes. When every organ in its row is
in play the engine uses that row, and the stand-in otherwise. Its first rows are the cards whose
real organ is the Skin:

| Card | Way in | Stand-in | Real |
|---|---|---|---|
| Ringworm | Contact | Lungs | Skin: a fungus that lives in the skin's keratin |
| Scabies | Contact | Marrow | Skin: a mite that burrows in it |
| Molluscum contagiosum | Contact | Lungs | Skin |
| Impetigo | Contact | Heart, kidneys | Skin |
| Cellulitis | Wound | Marrow, heart | Skin: the deeper layers of it |
| Guinea worm | Wound | Marrow | Skin: the worm comes out through a blister |
| Leprosy | Nose | Brain | Skin and brain: it damages skin and nerves, and the brain stands for the nerves |

So with the Skin in play, a skin disease by Contact or a Wound lands on the Skin's branch (queue
Q21), a Guinea worm burrows toward the Skin, and Leprosy goes from the blood to the Skin or the
brain.

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §54, ruling S4): *"where all
organs are avialable [...] they attack the real organs. Where the real organs are not available
they go for stand in organs."*

**What it does not change.**

- **No game of today's board.** Every real row names an organ only a pack brings, and the content
  refuses a row that does not; so a game without the Skin reads `TROPISM` as before, and its dice
  are what they were. The corpus is untouched.
- **The ten other stand-in cards** wait for their organs: the eyes (Conjunctivitis, Trachoma), the
  reproductive organs (HPV, Trichomoniasis, Chlamydia, Gonorrhoea, Genital herpes), the gut
  (Whipworm, Tapeworm, Giardia) and muscle (Gas gangrene). Each gets its row when its organ is
  built.
- **What the cards say.** A pathogen's card on the screens names its stand-in, as before: no mode
  a player is offered plays the Skin.
- **The rules version: it stays 4.3.0,** as for Q19 to Q21. Not yet ruled on its own.

**The oracle.** Made twice, in the port and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, ruling S4. Which cards go to the Skin, and Leprosy's
brain as the nerves, are Claude's, not yet ruled.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q22 cases: each skin disease by
Contact or a Wound lands on the Skin with it in play and walks its route without it; a Guinea worm
goes to the Skin and, without it, to the marrow; Leprosy reaches the Skin and the brain, and the
brain alone without the Skin; the two engines hold today's game byte for byte; and the untouched
original sends Ringworm to its stand-in, which is the control. `packages/content/src/load.test.ts`
refuses a row for no card and a row of board organs alone. Mutation controls
`queue-q22-a-card-goes-to-its-real-organ` and `queue-q22-real-row-leaves-todays-board`.

## 23. A pack may bring cards beyond today's deck (queue Q23)

**Legacy behaviour.** The deck is `DECK_MASTER`, and every game deals from all of it.

**Port behaviour.** The same in every game that is not handed a pool (queue Q20). A second table,
`DECK_MORE`, holds cards a pack brings beyond today's deck; a game handed a pool deals from both,
and the pool chooses which of them are in play. Every place the engine looks a card up by its name
(a written arrival, a placed one, a reinfection, a forced one, the venom vaccine refusal) looks in
`DECK_MASTER` first and `DECK_MORE` after it. Its first ten cards are the pack `diseases1`, played
only by the mode `fullBody`, which is not offered:

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Kyasanur forest disease | Virus | Bite (a tick) | Liver, brain | ENV |
| Chandipura encephalitis | Virus | Bite (a sandfly) | Brain | ENV |
| MERS | Virus | Nose | Lungs, kidneys | ENV |
| Human metapneumovirus | Virus | Nose | Lungs | ENV |
| Fifth disease | Virus | Nose | Marrow | NAK |
| Walking pneumonia | Bacterium | Nose | Lungs | EXB |
| Q fever | Bacterium | Nose | Lungs, liver, heart | ICB |
| Melioidosis | Bacterium | Wound | Lungs, liver, spleen | ICB |
| Epidemic typhus | Bacterium | Bite (a louse) | Brain, heart | ICB |
| Chinese liver fluke | Worm | Gut | Liver | EUK |

Each is one of today's kinds, by one of today's ways in, to one of today's organs: no rule is new.
Each has its card's five sentences and its fact in all twenty languages, and is in the library.

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §53, item 8): new cards with no
rule change, in batches; item 13, the library first.

**What it does not change.**

- **Today's game.** A game with no pool deals `DECK_MASTER` alone, and `DECK_MORE` is not read by
  it; its state and dice are what they were. The corpus is untouched.
- **The engine's root surface:** it does not export `DECK_MORE`, and is still legacy's 67 names.
- **The rules version: it stays 4.3.0,** as for Q19 to Q22. Not yet ruled on its own.

**The oracle.** Made twice, in the port and as eleven edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, items 8 and 13. The choice of the ten, and their
classification, are Claude's, not yet ruled.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q23 cases: a pooled game deals the new
cards in both engines alike; a game with no pool deals none, and its deck is today's; a new card
may be written and placed; today's game is byte for byte the same in both; and the untouched
original's deck lacks them even with a pool, which is the control. `packages/content/src/packs.test.ts`
refuses a new card also in today's deck, one marked novel and one with no route. Mutation controls
`queue-q23-a-pack-deals-its-cards` and `queue-q23-todays-deck-has-no-new-card`.

---

*Entries are appended as they are decided, never retroactively edited — if a decision is
reversed, add a new entry saying so.*

## 24. The Gut, the second organ beyond today's seven (queue Q24)

**Legacy behaviour.** The body has seven organs. A germ that comes in by the Gut walks its route
and the blood to the organ its card heads for: the kidneys for Cholera, Dysentery, Food poisoning,
Rotavirus and Norovirus, standing in for dehydration; the liver for Giardia and the stomach ulcer;
the marrow for Whipworm, standing in for anaemia; and the liver, forced, for Amoebiasis.

**Port behaviour.** The same, for every game that is not handed the Gut. The Gut is an organ of
its own, built as the Skin was (#21): health 3, a branch of 3 steps, in a game only when its pool
names it, so only in a mode that plays the `gut` pack. With the Gut in play:

- **Its branch is fed straight from the Gut way in.** A germ by the Gut whose card heads for the
  Gut starts on the Gut's branch, at its outer step, and never passes through the blood.
- **While the Gut is damaged, every germ by the Gut starts one step further in,** in every mode.
- **On Hard, while the Gut is damaged,** one more infection may arrive each turn new infections
  come: on a roll of 1, as for the Skin, and one roll whichever barrier is broken. The log says
  which barrier let it in: the skin when the Skin is damaged, and otherwise the gut.
- **Its resident is an intestinal macrophage.**
- **The gut diseases go to their real organ** (#22): Cholera, Dysentery, Food poisoning,
  Rotavirus, Norovirus, Giardia, Whipworm and the stomach ulcer to the Gut; Amoebiasis to the Gut
  and the liver; Typhoid to the Gut, the liver and the spleen. A disease the gut is only the door
  for keeps its organ: Polio, Listeria, Botulism, Tapeworm, Toxoplasmosis, Hepatitis A and E, and
  Shiga toxin.
- **A card's real organs overrule the organ it is forced to.** Amoebiasis is forced to the liver
  on today's board; with the Gut in play its real row applies, and it lands on the Gut.

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §57), *"Looks good"* to rulings
G1 to G4: health 3 and branch 3; both penalties, as for the Skin; fed straight from its way in;
and the cards above. A damaged gut lining stops being a barrier: germs get through faster, and the
body's own gut bacteria can leak into the blood, a real cause of sepsis.

**What it does not change.**

- **No game that is not handed the Gut:** every real row names the Gut, and the corpus hands no
  game the Gut. Amoebiasis is still forced to the liver.
- **A germ with several real organs that include its door lands on the door.** Typhoid and
  Amoebiasis, with the Gut in play, always start on the Gut, as Leprosy always starts on the Skin
  by Contact. They reach the liver and the spleen no other way yet.
- **The blood may still carry a germ to the Gut** when the card is sent from the hub (Candida and
  Pathogen X, which may go anywhere), as it may to the Skin. Both are noted for when the way in
  from the body's own flora is built.
- **The mechanic of an organ fed from its way in, `surfaceEntry`, moves to the core pack,** where
  the Skin's pack brought it: it is an engine rule that both the Skin and the Gut use, and it does
  nothing in a game without one of them.
- **The board does not draw the Gut,** and no mode a player is offered plays it.
- **The rules version stays 4.3.0,** ruled for this change.

**The oracle.** Made twice, in the port and as six edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, rulings G1 to G4, the resident's name and the rules
version.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q24 cases: the Gut is in a game only
through the pool; each gut disease lands on the Gut with it in play and walks its route without
it; Amoebiasis goes to the Gut with it and is forced to the liver without it; Whipworm starts on
the Gut; a disease the gut is only the door for keeps its organ; a damaged Gut lets its germs in
one step further and no others; on Hard a damaged Gut lets one more in, in some games, says so in
its own words, and never on Easy or Normal; the two engines hold the same game with the Gut, whole,
damaged, or damaged with the Skin; and the untouched original has no Gut, which is the control.
Mutation controls `queue-q24-real-organs-overrule-forced` and `queue-q24-the-gut-says-it-let-one-in`.

## 25. The urinary and reproductive tract, the third organ beyond today's seven (queue Q25)

**Legacy behaviour.** The body has seven organs. The sexually transmitted cards come in by Contact
and walk to a stand-in organ: the kidneys for Chlamydia and Trichomoniasis, the kidneys and the
heart for Gonorrhoea, the liver for Human papillomavirus, the brain for Genital herpes, and the
brain and the heart for Syphilis.

**Port behaviour.** The same, for every game that is not handed the tract. The tract is an organ of
its own, built as the Gut was (#24): health 3, a branch of 3 steps, in a game only when its pool
names it, so only in a mode that plays the `tract` pack. With the tract in play:

- **Its branch is fed straight from the Contact way in.** A germ by Contact whose card heads for
  the tract starts on the tract's branch, at its outer step, and never passes through the blood. A
  Contact card for the Skin still goes to the Skin.
- **While the tract is damaged, every germ by Contact starts one step further in,** in every mode.
  Contact feeds the Skin too, so a damaged Skin or a damaged tract each does this.
- **On Hard, while the tract is damaged,** one more infection may arrive each turn new infections
  come, on a roll of 1, one roll whichever barrier is broken. The log names the barrier: the skin
  if it is damaged, else the gut, else the tract.
- **Its resident is a mucosal macrophage.**
- **The sexually transmitted cards go to their real organ** (#22): Gonorrhoea, Chlamydia,
  Trichomoniasis and Human papillomavirus to the tract; Genital herpes to the tract and the brain;
  Syphilis to the tract, the brain and the heart. Mumps, Schistosomiasis, Zika and Leptospirosis
  keep their organs: for them the tract is a complication, not where the disease lives.

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §58), *"Agree with all of it"*
to rulings U1 to U5: one organ for the urinary and reproductive tract, fed straight from Contact,
the Gut's penalties, the cards above, and its resident. An inflamed or sore lining lets other germs
through more easily, which is why one sexually transmitted infection raises the risk of another.

**What it does not change.**

- **No game that is not handed the tract:** every new real row names it, and the corpus hands no
  game the tract.
- **A germ with several real organs that include its door lands on the door,** as for the Gut:
  Genital herpes and Syphilis start on the tract and reach the brain and the heart no other way yet.
- **An infection climbing from a damaged tract to the kidneys,** as bladder infections do, is not
  built: ruled for when bladder infections arrive with the way in from the body's own flora.
- **The board does not draw the tract,** and no mode a player is offered plays it.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as four edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, rulings U1 to U5.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q25 cases: the tract is in a game only
through the pool; each of the six cards lands on the tract with it in play and walks its route
without it; a Contact card for the Skin still goes to the Skin; a damaged tract lets Contact germs
in one step further and no others; on Hard a damaged tract lets one more in, in some games, in its
own words, and never on Easy or Normal; the two engines hold the same game with the tract, whole
and damaged alone or with the Skin or the Gut; and the untouched original has no tract, which is
the control. Mutation controls `queue-q25-a-tract-card-lands-on-the-tract` and
`queue-q25-the-tract-says-it-let-one-in`.

## 26. The lymph nodes as places (queue Q26)

**Legacy behaviour.** A lymph node is a crossing, not a place. At step 3 of every way in but the
blood a cell may cross along the lymph to the paired way in (nose and gut, contact and wound and
bite as the board pairs them); on Hard an uncoated germ there may copy itself across; Filariasis
blocks the crossings. Plague, Glandular fever, HIV and Filariasis walk their route to a stand-in
organ like any other card.

**Port behaviour.** The same, for every game that is not handed the nodes. The nodes are a mechanic,
`lymphNodes`, in a game only when its pool brings it, so only in a mode that plays the `lymph` pack.
With the nodes in play:

- **Five nodes,** one at the crossing of each way in that has one: nose, gut, contact, wound and
  bite. The blood has none. Each has health 2.
- **Only the node diseases lodge:** Plague, Glandular fever, HIV and Filariasis, the four the
  content's `LYMPH_NODES.lodges` names. Each arrives at step 3 of its way in, in the node, and the
  log says it settled there and the node swells. A node holds two; with two in it, or wrecked, the
  next one walks its route as it always did.
- **One germ swells a node, with no penalty.** A node holding two, or a filarial worm, or wrecked,
  is **closed**: nothing crosses the lymph through it, from it or to it, and a germ in it does not
  copy itself along the lymph on Hard. Filariasis in the bite node closes the bite node alone; the
  nose crossing stays open.
- **A germ in a node does not march.** It wears the node down instead: 1 health every 2 turns while
  anything lives in it. At 0 the node is **wrecked**: what lived in it spills out onto its route and
  marches on from the next spread, the node holds nothing and closes its crossing. Losing a node
  never ends the game.
- **A wrecked node recovers like an organ:** 1 back after 2 clear turns in a row, on Easy and
  Normal; never on Hard.
- **Each node has its own macrophage,** a lymph node macrophage. Once a turn, free, it engulfs a
  free virus or a coated bacterium lodged in its own node (`nodeengulf`). It never leaves the node,
  never eats a hidden pathogen, and is gone while the node is wrecked. A bacterium that dies there is
  presented, as any engulfed one is.
- **A bacterium that divides in a node, or a virus that bursts out of a cell there,** stays in the
  node, so a node can hold more than two by growth; it is closed then.

- **A filarial worm's arrival is said as any other's.** *Corrected 26 December 2026:* the draw's
  line for a worm names the organ it burrows into, and one in a node has none, so drawing Filariasis
  stopped the game in every mode of the whole body, on UAT only. Rough bots found it.

**Why.** Shantanu, 17 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §59), *"Agree with all as long
as they are the options closest to real science."* A lymph node is where germs carried in the lymph
are caught and where the immune response starts: it swells when it is fighting (a swollen gland),
some germs live in it (the plague's bubo, glandular fever, HIV in the lymph tissue), a node that is
full or scarred lets less lymph through, and a filarial worm blocks the vessels, which is
elephantiasis. A node is not an organ the body dies without.

**What it does not change.**

- **No game that is not handed the nodes:** the corpus hands no game the mechanic, and `lymphBlocked`
  and the crossings read as before without it.
- **Tuberculosis, Syphilis and Chlamydia also live in nodes,** in some of their forms; they do not
  lodge here. Their node forms would be cards of their own, later.
- **The screens do not draw a node,** and the session's and the room's lists of moves do not offer
  `nodeengulf` yet. No mode a player is offered plays the nodes.
- **`nodeengulf` cannot be undone,** like every kill.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as twelve edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 17 December 2026, rulings N1 to N6 with the truer N3, N4 and N5.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q26 cases: the nodes are in a game only
through the pool; each node disease settles in the node of its way in, and nothing else does; a
node holds two and a full or wrecked one turns the next away; a full or worm-blocked node closes its
crossing and the others stay open; a node is worn down every 2 turns and spills what it held when
wrecked; its macrophage eats once a turn, free, never a hidden virus; a wrecked node recovers on
Normal and never on Hard; the two engines hold the same game with the nodes after every action, on
every difficulty; and the untouched original has no nodes, which is the control. Mutation controls
`queue-q26-a-node-disease-settles-in-its-node` and `queue-q26-a-full-node-closes-its-crossing`.

## 27. The body's own flora (queue Q27)

**Legacy behaviour.** Every infection comes in from outside, through one of the six ways in, and
walks its route to its organ. Endocarditis arrives in the blood and Candida by contact. Nothing in the
game lives on the body and turns on it.

**Port behaviour.** The same, for every game that is not handed the flora. Own flora is a mechanic,
`ownFlora`, in a game only when its pool brings it, so only in a mode that plays the `flora` pack,
which needs the Skin, the Gut and the tract. With the flora in play:

- **A germ of the body's own flora comes through no door.** The content's `FLORA` table names each
  card's home: the Gut, the Skin, the tract, or the mouth. Dealt as a card, it starts on its home
  organ's branch, at the step furthest from the organ, and moves out from there; the log says it got
  out of place and lives harmlessly on your own body. A broken barrier does not move it further in:
  it was already inside.
- **Six cards,** in the pack: a urinary infection from E. coli and an Enterococcal infection, a
  Klebsiella pneumonia and an abdominal abscess, all from the Gut; a line infection from Staph
  epidermidis, from the Skin; and endocarditis from mouth bacteria. Each is fought as the bacterium it
  is once it is out.
- **Today's Endocarditis and Candida come from own flora** where it is in play: Endocarditis from the
  Skin, Candida from the Gut.
- **A damaged home leaks.** In each spread, for each organ below full health that is home to some
  flora, a die is rolled; on a 1 one of its germs gets out, taken from the deck if one is left there,
  otherwise from the discard. The log says which.
- **A germ left uncoated in the tract climbs to the kidneys.** When an own-flora germ reaches the
  tract uncoated, it hurts the tract and is not spent: it starts again on the kidneys' branch, and the
  log says it climbed. A coated one is spent as any arrival is.

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §60), F1 to F6, *"agree with
all"*. Many infections are not caught from anyone: they are the body's own bacteria and yeasts in the
wrong place. E. coli from the gut is the commonest cause of urinary infection; a bladder infection left
alone climbs to the kidneys; skin bacteria ride a drip line into the blood; mouth bacteria reach a
damaged heart valve through bleeding gums; and a damaged gut or skin lets its own germs through.

**What it does not change.**

- **No game that is not handed the flora:** the corpus hands no game the mechanic, today's deck
  carries none of the six cards, and Endocarditis and Candida enter as before.
- **The mouth is not an organ** in the game, so endocarditis from mouth bacteria starts in the blood.
  Candida from the Gut goes by the bloodstream, its tropism being any organ.
- **The three turns before a germ climbs** are the tract's branch, three steps long: a germ climbs
  when it reaches the tract uncoated.
- **The new card still says *via* its way in** on the screens. No mode a player is offered plays the
  flora, and the screens do not draw the Skin, the Gut or the tract yet.
- **C. difficile and acne are left out.** C. difficile needs antibiotics in the game; acne is not an
  infection the immune cells here fight.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as nine edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, rulings F1 to F6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q27 cases: an own germ starts on its home's
branch, and only with the mechanic; the draw says it got out of place; an uncoated germ in the tract
climbs to the kidneys and a coated one does not; a damaged home lets its germs out; the two engines
hold the same game with the flora after every action, on every difficulty; and the untouched original
has no flora, which is the control. Mutation controls `queue-q27-an-own-germ-comes-through-no-door`
and `queue-q27-an-own-germ-climbs-to-the-kidneys`.

## 28. The Eyes (queue Q28)

**Legacy behaviour.** The body has seven organs, and none of them is the eye. Trachoma and
Conjunctivitis are aimed at the brain, a stand-in, and Toxoplasmosis at the brain alone.

**Port behaviour.** The same, for every game that is not handed the Eyes. The Eyes are an organ in
the tables, of a kind of their own, `sense`, brought by the locked `eyes` pack and in a game only when
its pool carries them, so only in the hidden mode `fullBody`. With the Eyes in play:

- **An organ of health 2 and a branch of 2**, fed straight from Contact, a Bite and a Wound, with an
  *Ocular macrophage* as its resident.
- **Damaged, the Eyes are no barrier.** The Skin, the Gut and the tract let germs in one step
  further, and on Hard one more infection may arrive; the Eyes do neither.
- **Damaged, the Eyes do not see.** While they are below full health, a new infection arrives
  unseen: the invader and the drawn card are marked `unseen`, and the log says an unseen infection
  entered without naming it. A disease the body remembers is never unseen: memory needs no eyes.
  After any action, an unseen invader standing where one of your living cells stands is seen, and
  the log names it.
- **Immune privilege.** A granule blast that lands on the Eyes' branch, or a NET cast there, costs
  the Eyes 1 health, and the log says the inflammation scarred them. Coating, engulfing and the
  Killer T-Cell stay free.
- **Trachoma and Conjunctivitis go to the Eyes, and Toxoplasmosis to the brain and the Eyes**, where
  the Eyes are in play (queue Q22's real rows).
- **Three cards of their own,** in the pack: River blindness, a worm by a Bite; Fungal keratitis, a
  fungus by a Wound; and Acanthamoeba keratitis, a parasite by Contact.

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §62), E1 to E6, *"yes to all"*.
The eye is kept clear by holding inflammation back there, which is called immune privilege, because
inflammation scars the cornea and a scarred eye sees less: that is how trachoma and river blindness
blind people. A damaged eye does not let a germ through to the rest of the body as broken skin or a
broken gut lining does; what it costs is sight, which the game draws as not seeing what arrives.

**What it does not change.**

- **No game that is not handed the Eyes:** the corpus hands no game the organ, today's deck carries
  none of the three cards, and Trachoma, Conjunctivitis and Toxoplasmosis go where they went.
- **An invader in the bloodstream is seen at once,** since your cells start there.
- **The screens are told nothing of an unseen invader's disease** (22 December 2026,
  [`LOOK_PLAN.md`](LOOK_PLAN.md) §83): the session hands it over as the unknown pathogen.
- **A disease met only unseen is met but not identified** (22 December 2026, found while hiding it
  from the screens): the draw records it in `seen` as `false`, so it may come back as a reinfection
  but cannot be vaccinated against, and a cell that sees it up close records it as `true`. Before,
  the draw recorded it as identified, and the vaccine list named what the player could not see.
  Ruled with Q28's *"yes to all"*, as following from the Eyes not seeing; made in the
  original by two of its twelve edits, with a case in the Q28 tests.
- **Losing the Eyes loses the game,** as losing any organ does.
- **Cytomegalovirus retinitis and a newborn's eye infection are left for later:** the first needs the
  weakened body, the second the way in from mother to baby.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as twelve edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, rulings E1 to E6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q28 cases: the eye diseases land on the
Eyes, and Trachoma on its stand-in without them; damaged Eyes are no barrier; with the Eyes damaged a
new infection arrives unseen, and whole Eyes or memory see it; a cell that stands with it sees it; a
NET or a granule blast in the Eyes scars them, and a NET on the Skin costs it nothing; the two engines
hold the same game with the Eyes after every action, on every difficulty; and the untouched original
has no Eyes, which is the control. Mutation controls `queue-q28-damaged-eyes-hide-an-arrival` and
`queue-q28-inflammation-scars-the-eyes`.

## 29. Bones and joints (queue Q29)

**Legacy behaviour.** The body has seven organs, and none of them is a bone or a joint. Chikungunya
is aimed at the heart and the liver, Lyme disease at its stand-ins, and Brucellosis at the spleen and
the liver.

**Port behaviour.** The same, for every game that is not handed the bones. Bones and joints are an
organ in the tables, of a kind of their own, `structure`, brought by the locked `bones` pack and in a
game only when its pool carries them, so only in the hidden mode `fullBody`. With them in play:

- **An organ of health 3 and a branch of 3,** separate from the Marrow, fed from the blood as every
  organ is and straight from a Wound, with an *Osteal macrophage* as its resident.
- **Slow to heal.** An organ recovers 1 health after 2 clear turns in a row; the bones after 4. On
  Hard, where no organ recovers, the bones' penalty stops after 4 clear turns and not 2. The number is
  the organ's own, `healAfter` in the content, and the engine reads it; every other organ keeps 2.
- **No other penalty.** Damaged bones are no barrier: only an organ of kind `defence` (the Skin, the
  Gut and the tract) lets germs in further when damaged. The barrier rule now asks for that kind,
  where it asked for any kind but `sense`.
- **Chikungunya goes to the bones, Lyme disease to the bones, the brain and the heart, and
  Brucellosis to the bones, the spleen and the liver,** where the bones are in play (queue Q22's real
  rows).
- **Three cards of their own,** in the pack: Septic arthritis, a bacterium by the blood; Osteomyelitis,
  a bacterium by a Wound; and Mycetoma, a fungus by a Wound.

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §63), B1 to B6, *"yes to all"*.
Bone and the inside of a joint have a poor blood supply, so defences reach them slowly and an
infection there is hard to clear, and bone mends over weeks or months. A damaged bone does not let a
germ through to the rest of the body, so it costs nothing else.

**What it does not change.**

- **No game that is not handed the bones:** the corpus hands no game the organ, today's deck carries
  none of the three cards, and Chikungunya, Lyme disease and Brucellosis go where they went.
- **Brucellosis is a Wound card,** and the bones are fed from a Wound, so where they are in play it
  lands on them straight from its door. In life bone brucellosis comes through the blood after the
  germ is eaten or drunk. That is for when a card can name more than one way in.
- **Spinal tuberculosis is left for later.**
- **Losing the bones loses the game,** as losing any organ does.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as nine edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, rulings B1 to B6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q29 cases: a Wound card lands on the
bones, and Septic arthritis and Chikungunya walk their routes; the real rows reach the bones, and
without them Chikungunya goes where it went; damaged bones are no barrier; with every germ cleared
each turn the lungs recover after 2 clear turns and the bones after 4; on Hard the bones' penalty
stops after 4; the two engines hold the same game with the bones after every action, on every
difficulty; and the untouched original has no bones, which is the control. Mutation controls
`queue-q29-bones-heal-slowly` and `queue-q29-bones-are-no-barrier`.

## 30. From mother to baby (queue Q30)

**Legacy behaviour.** Every germ comes in by one of the six ways in, or from the body's own flora
where that is in play (queue Q27). No game is a newborn, and no germ is passed from a mother.

**Port behaviour.** The same, for every game that is not handed the newborn. Mother to baby is a
mechanic, `newborn`, brought by the locked `newborn` pack, which needs the Skin and the Eyes, and in a
game only when its pool carries the mechanic, so only in the hidden mode `newborn`: the full body as
a baby just born. In such a game:

- **The baby carries its mother's antibodies.** Every antibody store starts at its cap, as the
  Passive antibodies crisis fills it.
- **Her cards arrive on its first three turns,** one a turn, written as the lesson's arrivals are, so
  the deck is not touched and nothing else arrives on those turns. Which three is drawn at random from
  the mother's cards in the pool, each at most once. A game handed turns of its own keeps them.
- **Across the placenta** (Rubella, Cytomegalovirus, Toxoplasmosis, Syphilis, Zika, Listeria), the
  germ is in the bloodstream when the baby is born, and heads for the organs it harms in a newborn:
  Rubella the heart, the brain and the eyes; Cytomegalovirus the brain, the liver and the eyes;
  Toxoplasmosis and Zika the brain and the eyes; Syphilis the bones, the liver, the skin and the brain;
  Listeria the brain and the lungs.
- **During birth** (HIV, Hepatitis B, Gonorrhoea, Chlamydia, and the three new cards), the germ comes
  by Contact: onto the Eyes or the Skin where it goes there and they are in play; into the lymph node
  of Contact where it settles in one (HIV, where the nodes are places); and otherwise onto the Contact
  route. Hepatitis B heads for the liver, Gonorrhoea for the eyes, Chlamydia for the eyes and the lungs.
- **Three cards of their own,** which come only from the mother and are never dealt: Group B strep
  sepsis, a bacterium, for the lungs and the brain; Neonatal herpes, a hidden pathogen, for the skin,
  the eyes and the brain; and Newborn eye infection, a bacterium, for the eyes.
- **Where a mother's card goes is the content's `MOTHER` table,** beside `TROPISM`; the content
  refuses a card in it the deck does not have, an organ that is not one, and a placenta card with no
  organ.

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §64), M1 to M6, *"yes to all"*.
A baby is protected by its mother's IgG, which crosses the placenta in the last weeks of pregnancy,
and is put at risk by what she carries: some germs cross the placenta and harm the baby before it is
born, and others meet it in the birth canal.

**What it does not change.**

- **No game that is not handed the mechanic:** the corpus hands no game the newborn, the three new
  cards are never in a deck, and every mother's card that is in today's deck is dealt and goes where
  it went.
- **A newborn's own defences are not made weaker.** In life a newborn's cells are slower and its
  first antibodies come late; that goes with the weakened body.
- **Her cards are written with no regard to the difficulty's draw:** on Hard, where a turn may bring
  up to three, the first three turns bring one each.
- **Losing an organ loses the game,** as in any game.
- **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as twelve edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, rulings M1 to M6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q30 cases: a newborn's stores start full;
the mother's cards arrive on the first three turns and the writing ends there; a placenta card is in
the blood and a birth card on the Eyes, or on the Contact route where the Eyes are not in play;
Rubella from the mother heads for the heart, the brain or the eyes; her own cards are never dealt,
and a game that is not a newborn is not one; turns handed to a newborn are kept; the two engines hold
the same newborn game after every action, on every difficulty; and the untouched original has no
newborn, which is the control. Mutation controls `queue-q30-a-newborn-catches-from-its-mother` and
`queue-q30-the-mother-passes-her-antibodies`.

## 31. The weakened body (queue Q31)

**Legacy behaviour.** Every body starts healthy: its defences are what its difficulty gives it, and
only a crisis or an invader weakens them, for a while.

**Port behaviour.** The same, for every game that is not handed the weakened body. It is a mechanic,
`weakened`, brought by the locked `weakened` pack, and in a game only when its pool carries the
mechanic, so only in the hidden mode `weakened`: the full body, on Hard. In such a game the body
starts with one or two long-term conditions, drawn at random and said in the log on the first turn,
and each lasts the whole game:

| Condition | What it weakens | Dealt a second time |
|---|---|---|
| Chemotherapy | The Neutrophil is spent twice as long after a NET | Aspergillosis, Candida |
| Advanced HIV | The Helper T-Cell helps no one, as when HIV has destroyed it; the Killer T-Cell reaches one step less | Pneumocystis pneumonia, Cryptococcus, Toxoplasmosis, Cytomegalovirus, Tuberculosis |
| Transplant medicines | Each Produce makes one fewer antibody; no memory forms, and a vaccine will not take | Cytomegalovirus, Aspergillosis |
| No working spleen | The Spleen starts damaged and never recovers; on Hard, where a damaged Spleen otherwise does nothing, a bacterium divides a second time on 1 to 4, not 1 to 3 | Pneumonia (the pneumococcus), Meningitis (the meningococcus) |
| Diabetes | Organs take twice as long to recover; a germ by Contact or a Wound starts one step further in | Mucormycosis |
| Malnutrition | One fewer Action Point every turn; each antibody store holds one fewer | None |
| Old age | One fewer Action Point every turn; no memory forms | Listeria, Tuberculosis |

- **What each does is data,** in the content's `CONDITIONS` table, beside `EVENTS`; the engine reads
  it through four small questions (`conditionHas`, `conditionLess`, `conditionTimes`,
  `conditionFurtherIn`). The content refuses an opportunist that is no card.
- **A card dealt a second time** is added to the deck only where it is in the game's pool.
- **Nothing falls below one:** an Action Point, a store, an antibody from a Produce.

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §65), W1 to W6, *"yes to all"*.
Most of the pathogens that harm people are opportunists: they harm a body whose defences are already
down. Each condition takes away the part of the immune system it takes away in life: chemotherapy
the neutrophils; HIV the helper T-cells, and with them the killer T-cells' help; transplant drugs the
T-cell help that makes antibodies and memory; a missing spleen the filter for bacteria in the blood;
diabetes healing and the skin's defence; malnutrition and age the whole response.

**What it does not change.**

- **No game that is not handed the mechanic:** the corpus hands no game a condition, and the
  standard game has no way to.
- **The mode's difficulty is written on the mode** (`difficulty: "hard"`); nothing yet makes a game
  from a mode but a scenario, so the screens that would are later.
- **Losing an organ loses the game,** as in any game. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as sixteen edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, rulings W1 to W6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q31 cases: a weakened body starts with one
or two conditions, each said, its Action Points lowered and its opportunists in the deck again, and
the Spleen damaged for good where it is missing; malnutrition's store and transplant medicines'
Produce; advanced HIV's helper and the Killer T-Cell's reach; chemotherapy's Neutrophil; no memory
and a vaccine refused; diabetes letting a germ in further, and a missing Spleen never recovering; no
condition without the mechanic; the two engines hold the same weakened body after every action, on
every difficulty and under each condition alone; and the untouched original has none, which is the
control. Mutation controls `queue-q31-a-weakened-body-starts-with-a-condition`,
`queue-q31-a-condition-weakens-the-body` and, for the screens, `condition-said-in-the-language`.

## 32. The food and water pack (queue Q32)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Twenty
more cards are in `DECK_MORE`, brought by the free pack `food`, which needs the Gut; it is played
by every hidden mode of the whole body (`fullBody`, `newborn`, `weakened`) and by no mode offered,
so today's game deals today's deck. Each card is one of today's kinds, by one of today's ways in,
to organs the whole body has, so **no rule changed**: only three tables, the deck, where each
heads for and its antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Salmonella food poisoning | bacterium | Gut | the Gut | ICB |
| Campylobacter | bacterium | Gut | the Gut | EXB |
| Yersiniosis | bacterium | Gut | the Gut | EXB |
| Seafood poisoning (Vibrio) | bacterium | Gut | the Gut | EXB |
| C. difficile colitis | bacterium | Gut | the Gut | EXB |
| Cryptosporidiosis | hidden pathogen | Gut | the Gut | EUK |
| Cyclosporiasis | hidden pathogen | Gut | the Gut | EUK |
| Adenovirus diarrhoea | virus | Gut | the Gut | NAK |
| Astrovirus diarrhoea | virus | Gut | the Gut | NAK |
| Pinworm | worm | Gut | the Gut | EUK |
| Hydatid disease | worm | Gut | the liver, the lungs | EUK |
| Sheep liver fluke | worm | Gut | the liver | EUK |
| Lung fluke | worm | Gut | the lungs | EUK |
| Anisakiasis | worm | Gut | the Gut | EUK |
| Strongyloidiasis | worm | Wound | the Gut, the lungs | EUK |
| Fish tapeworm | worm | Gut | the Gut | EUK |
| Rat lungworm meningitis | worm | Gut | the brain | EUK |
| Brain-eating amoeba | parasite | Nose | the brain | EUK |
| Balantidiasis | parasite | Gut | the Gut | EUK |
| Giant intestinal fluke | worm | Gut | the Gut | EUK |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §66), filling the deck, D1 to
D6, *"agree with all (for now)"*: one card for each named disease, in themed packs, Food and water
first. Each card's organ, kind and way in was checked against what WHO and CDC say of it; two
were left out, *Bacillus cereus*, whose harm is a toxin made in the food before it is eaten, and
Trichinellosis, which needs the muscles, an organ the game does not have.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Strongyloidiasis comes in by a Wound because its larvae go through the skin of a bare foot; the
brain-eating amoeba by the Nose because it climbs the nerve from the nose to the brain. **The rules
version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q32 cases: the pack is twenty cards the
engine has; a whole body deals every one, in both engines; each arrives when written, on every
difficulty, the two engines holding the same game after; and Q23's cases hold that a game handed
no pool deals none. `packages/content/src/packs.test.ts` holds the pack free, needing the Gut, and
dealt by every hidden mode of the whole body and by no mode offered. Mutation controls
`queue-q32-both-engines-deal-the-food-pack` and `food-pack-dealt-by-every-whole-body`.

## 33. The ticks and mosquitoes pack (queue Q33)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Twenty
more cards are in `DECK_MORE`, brought by the free pack `bites`, which needs the Skin, the Eyes and
the bones and joints, the organs its cards head for; it is played by every hidden mode of the whole
body (`fullBody`, `newborn`, `weakened`) and by no mode offered, so today's game deals today's deck.
Every card comes in by a Bite, is one of today's kinds, and heads for organs the whole body has, so
**no rule changed**: only three tables, the deck, where each heads for and its antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Rocky Mountain spotted fever | bacterium | Bite | the Skin, the brain | ICB |
| Indian tick typhus | bacterium | Bite | the Skin, the liver | ICB |
| Ehrlichiosis | bacterium | Bite | the marrow, the liver | ICB |
| Anaplasmosis | bacterium | Bite | the marrow, the spleen | ICB |
| Babesiosis | hidden pathogen | Bite | the spleen, the kidneys | EUK |
| Tick-borne encephalitis | virus | Bite | the brain | ENV |
| Tick-borne relapsing fever | bacterium | Bite | the brain, the spleen | EXB |
| Tularemia | bacterium | Bite | the Skin, the lungs | ICB |
| Powassan virus disease | virus | Bite | the brain | ENV |
| Eastern equine encephalitis | virus | Bite | the brain | ENV |
| St. Louis encephalitis | virus | Bite | the brain | ENV |
| La Crosse encephalitis | virus | Bite | the brain | ENV |
| Ross River fever | virus | Bite | the bones and joints | ENV |
| Mayaro fever | virus | Bite | the bones and joints | ENV |
| Cutaneous leishmaniasis | parasite | Bite | the Skin | EUK |
| Sandfly fever | virus | Bite | the brain | ENV |
| Murine typhus | bacterium | Bite | the brain, the liver | ICB |
| Trench fever | bacterium | Bite | the bones and joints, the heart | ICB |
| Loiasis | worm | Bite | the Eyes, the Skin | EUK |
| Oropouche fever | virus | Bite | the brain | ENV |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §67), filling the deck, D1 to
D6, *"agree with all (for now)"*: the second themed pack, Ticks and mosquitoes, after Food and
water. Each card's organ, kind and way in was checked against what WHO and CDC say of it. Left
out: O'nyong-nyong fever, whose name the original's tables cannot carry as written, and which is
Chikungunya's near twin; and the bite-borne diseases already in the deck.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Babesiosis is a hidden pathogen, because it lives inside red blood cells, and it heads for the
spleen, which clears them, and the kidneys, which its burst cells harm. Tick-borne relapsing fever is
a bacterium of class EXB: it changes its coat at each relapse, which the game does not play. **The
rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q33 cases: the pack is twenty cards the
engine has, each by a Bite; a whole body deals every one, in both engines; each arrives when
written, on every difficulty, the two engines holding the same game after. `packages/content/src/packs.test.ts`
holds the pack free, needing the Skin, the Eyes and the bones, and dealt by every hidden mode of the
whole body and by no mode offered. Mutation controls `queue-q33-both-engines-deal-the-bites-pack`
and `bites-pack-dealt-by-every-whole-body`.

## 34. The breathing pack (queue Q34)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Twenty
more cards are in `DECK_MORE`, brought by the free pack `breathing`, which needs the Skin and the Eyes, the
organs its cards head for beyond today's body; it is played by every hidden mode of the whole body
(`fullBody`, `newborn`, `weakened`) and by no mode offered, so today's game deals today's deck.
Every card is breathed in, by the Nose, is one of today's kinds, and heads for organs the whole body has, so **no rule changed**: only three tables, the deck, where each heads for and its
antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Croup | virus | Nose | the lungs | ENV |
| Bird flu (H5N1) | virus | Nose | the lungs | ENV |
| SARS | virus | Nose | the lungs | ENV |
| Hantavirus pulmonary syndrome | virus | Nose | the lungs, the heart | ENV |
| Psittacosis | bacterium | Nose | the lungs | ICB |
| Hib disease | bacterium | Nose | the brain, the lungs | EXB |
| Valley fever | fungus | Nose | the lungs | EUK |
| Blastomycosis | fungus | Nose | the lungs, the Skin | EUK |
| Enterovirus D68 | virus | Nose | the lungs, the brain | NAK |
| Scarlet fever | bacterium | Nose | the Skin, the heart | EXB |
| Glanders | bacterium | Nose | the lungs, the Skin | ICB |
| Lymphocytic choriomeningitis | virus | Nose | the brain | ENV |
| Roseola | virus | Nose | the Skin, the brain | ENV |
| Hendra virus | virus | Nose | the lungs, the brain | ENV |
| Paracoccidioidomycosis | fungus | Nose | the lungs, the Skin | EUK |
| Pontiac fever | bacterium | Nose | the lungs | ICB |
| Adenovirus pneumonia | virus | Nose | the lungs, the Eyes | NAK |
| Parechovirus infection | virus | Nose | the brain | NAK |
| Meningococcal septicaemia | bacterium | Nose | the heart, the kidneys, the Skin | EXB |
| C. pneumoniae infection | bacterium | Nose | the lungs | ICB |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §68), filling the deck, D1
to D6, *"agree with all (for now)"*: the third themed pack, Breathing. Left out: the breathed-in diseases already in the deck, among them Influenza, Tuberculosis, Legionnaires' disease, MERS, Q fever and Melioidosis. Each card's organ, kind and way in was checked
against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Scarlet fever heads for the Skin, where its rash is, and the heart, which rheumatic fever after it can harm. Meningococcal septicaemia heads for the heart, the kidneys and the Skin, where its shock and its rash are; Meningitis, already in the deck, is the same germ in the brain. Hantavirus pulmonary syndrome, the American form, heads for the lungs and the heart; the Asian and European forms, which harm the kidneys, are in the haemorrhagic fevers pack. Enterovirus D68, Adenovirus pneumonia and Parechovirus infection are naked viruses, class NAK; Psittacosis, Glanders, Pontiac fever and C. pneumoniae infection live inside cells, class ICB. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q34 cases: the pack is twenty cards the
engine has; a whole body deals every one, in both engines; each arrives when written, on every
difficulty, the two engines holding the same game after. `packages/content/src/packs.test.ts` holds
the pack free, needing the Skin and the Eyes, and dealt by every hidden mode of the whole body and by no mode
offered. Mutation controls `queue-q34-both-engines-deal-the-breathing-pack` and `themed-packs-dealt-by-every-whole-body`.

## 35. The skin and touch pack (queue Q35)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Twenty
more cards are in `DECK_MORE`, brought by the free pack `touch`, which needs the Skin and the bones and joints, the
organs its cards head for beyond today's body; it is played by every hidden mode of the whole body
(`fullBody`, `newborn`, `weakened`) and by no mode offered, so today's game deals today's deck.
Every card comes in by a touch or a wound, by Contact or a Wound, is one of today's kinds, and heads for organs the whole body has, so **no rule changed**: only three tables, the deck, where each heads for and its
antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Mpox | virus | Contact | the Skin | ENV |
| Sporotrichosis | fungus | Wound | the Skin | EUK |
| Chromoblastomycosis | fungus | Wound | the Skin | EUK |
| Yaws | bacterium | Contact | the Skin, the bones and joints | EXB |
| Buruli ulcer | bacterium | Wound | the Skin | EXB |
| Erysipelas | bacterium | Wound | the Skin | EXB |
| Necrotising fasciitis | bacterium | Wound | the Skin, the heart | EXB |
| Staphylococcal scalded skin syndrome | bacterium | Contact | the Skin | EXB |
| Orf | virus | Contact | the Skin | ENV |
| Common warts | virus | Contact | the Skin | NAK |
| Herpetic whitlow | virus | Contact | the Skin | ENV |
| Cat-scratch disease | bacterium | Wound | the Skin | ICB |
| Rat-bite fever | bacterium | Wound | the Skin, the bones and joints | EXB |
| Erysipeloid | bacterium | Wound | the Skin | EXB |
| Fish tank granuloma | bacterium | Wound | the Skin | ICB |
| Cutaneous larva migrans | worm | Contact | the Skin | EUK |
| Hot tub folliculitis | bacterium | Contact | the Skin | EXB |
| Vibrio wound infection | bacterium | Wound | the Skin, the heart | EXB |
| Toxic shock syndrome | bacterium | Contact | the heart, the kidneys, the Skin | EXB |
| Pasteurella bite infection | bacterium | Wound | the Skin, the bones and joints | EXB |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §69), filling the deck, D1
to D6, *"agree with all (for now)"*: the fourth themed pack, Skin and touch. Left out: the skin diseases already in the deck, among them Ringworm, Scabies, Impetigo, Cellulitis, Leprosy and Molluscum contagiosum. Each card's organ, kind and way in was checked
against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Cat-scratch disease and Fish tank granuloma live inside cells, class ICB. Cutaneous larva migrans is a worm of class EUK; it never grows up in a person, which the game does not play. Common warts is a naked virus, class NAK. Necrotising fasciitis, Vibrio wound infection and Toxic shock syndrome head for the heart too, for the shock that kills; Toxic shock syndrome also heads for the kidneys. Toxic shock syndrome comes by Contact, the commonest way in being a tampon left in too long, though it can follow a wound. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q35 cases: the pack is twenty cards the
engine has; a whole body deals every one, in both engines; each arrives when written, on every
difficulty, the two engines holding the same game after. `packages/content/src/packs.test.ts` holds
the pack free, needing the Skin and the bones and joints, and dealt by every hidden mode of the whole body and by no mode
offered. Mutation controls `queue-q35-both-engines-deal-the-touch-pack` and `themed-packs-dealt-by-every-whole-body`.

## 36. The haemorrhagic fevers pack (queue Q36)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Nineteen
more cards are in `DECK_MORE`, brought by the free pack `haemorrhagic`, which needs the Eyes, the
organs its cards head for beyond today's body; it is played by every hidden mode of the whole body
(`fullBody`, `newborn`, `weakened`) and by no mode offered, so today's game deals today's deck.
Every card is a virus, one of today's kinds, by one of today's ways in, heading for organs the whole body has, so **no rule changed**: only three tables, the deck, where each heads for and its
antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Lassa fever | virus | Contact | the liver, the kidneys | ENV |
| Marburg virus disease | virus | Contact | the liver, the spleen | ENV |
| Crimean-Congo haemorrhagic fever | virus | Bite | the liver | ENV |
| Rift Valley fever | virus | Bite | the liver, the Eyes, the brain | ENV |
| Haemorrhagic fever with renal syndrome | virus | Nose | the kidneys | ENV |
| Nephropathia epidemica | virus | Nose | the kidneys | ENV |
| Seoul virus infection | virus | Nose | the kidneys, the liver | ENV |
| Omsk haemorrhagic fever | virus | Bite | the lungs, the brain | ENV |
| Alkhurma haemorrhagic fever | virus | Bite | the liver, the brain | ENV |
| Argentine haemorrhagic fever | virus | Nose | the liver, the brain | ENV |
| Bolivian haemorrhagic fever | virus | Nose | the liver, the brain | ENV |
| Venezuelan haemorrhagic fever | virus | Nose | the liver | ENV |
| Brazilian haemorrhagic fever | virus | Nose | the liver | ENV |
| Chapare haemorrhagic fever | virus | Contact | the liver, the brain | ENV |
| Lujo haemorrhagic fever | virus | Contact | the liver | ENV |
| Severe fever with thrombocytopenia syndrome | virus | Bite | the marrow, the liver | ENV |
| Sudan virus disease | virus | Contact | the liver, the spleen | ENV |
| Bundibugyo virus disease | virus | Contact | the liver, the spleen | ENV |
| Taï Forest virus disease | virus | Contact | the liver | ENV |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §70), filling the deck, D1
to D6, *"agree with all (for now)"*: the fifth themed pack, Haemorrhagic fevers. It has nineteen cards and not twenty: they are the named haemorrhagic fevers not already in the deck, which has Ebola, Dengue, Yellow fever and Kyasanur forest disease. Hantavirus pulmonary syndrome is in the breathing pack. Each card's organ, kind and way in was checked
against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Every one is an enveloped virus, class ENV. A rodent virus caught by breathing the dust of droppings comes by the Nose; one caught from a patient's body fluids, or from a rodent's urine on food and floors, by Contact; one carried by a tick or a mosquito, by a Bite. Rift Valley fever heads for the Eyes, which it can blind, so the pack needs the Eyes. Severe fever with thrombocytopenia syndrome heads for the marrow, where platelets are made. The bleeding these viruses cause is not played: the game has no rule for it, and each card harms the organs it heads for, as every card does. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q36 cases: the pack is nineteen cards the
engine has; a whole body deals every one, in both engines; each arrives when written, on every
difficulty, the two engines holding the same game after. `packages/content/src/packs.test.ts` holds
the pack free, needing the Eyes, and dealt by every hidden mode of the whole body and by no mode
offered. Mutation controls `queue-q36-both-engines-deal-the-haemorrhagic-pack` and `themed-packs-dealt-by-every-whole-body`.

## 37. The sexual and urinary pack (queue Q37)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Fifteen
more cards are in `DECK_MORE`, brought by the free pack `sexual`, which needs the tract and the Skin,
the organs its cards head for beyond today's body; it is played by every hidden mode of the whole
body (`fullBody`, `newborn`, `weakened`) and by no mode offered, so today's game deals today's deck.
Every card is one of today's kinds, by one of today's ways in, heading for organs the whole body has,
so **no rule changed**: only three tables, the deck, where each heads for and its antigen class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Chancroid | bacterium | Contact | the tract | EXB |
| Lymphogranuloma venereum | bacterium | Contact | the tract | ICB |
| Donovanosis | bacterium | Contact | the tract, the Skin | ICB |
| Mycoplasma genitalium infection | bacterium | Contact | the tract | EXB |
| Bacterial vaginosis | bacterium | Contact | the tract | EXB |
| Genital thrush | fungus | Contact | the tract | EUK |
| Genital warts | virus | Contact | the tract, the Skin | NAK |
| Pubic lice | parasite | Contact | the Skin | EUK |
| HTLV-1 infection | hidden pathogen | Contact | the marrow, the brain | ENV |
| Urogenital schistosomiasis | worm | Wound | the tract, the kidneys | EUK |
| Urinary infection (Staph saprophyticus) | bacterium | Contact | the tract | EXB |
| Urinary infection (Proteus) | bacterium | Gut | the tract, the kidneys | EXB |
| Genitourinary tuberculosis | bacterium | Nose | the tract, the kidneys | ICB |
| Puerperal fever | bacterium | Wound | the tract | EXB |
| Haemorrhagic cystitis (adenovirus) | virus | Nose | the tract | NAK |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §71), filling the deck, D1 to
D6, *"agree with all (for now)"*: the sixth themed pack, Sexual and urinary. It has fifteen cards and
not the twenty to forty ruled: they are the named infections of the genitals and the urinary tract
not already in the deck, which has Gonorrhoea, Chlamydia, Syphilis, Trichomoniasis, Genital herpes,
Human papillomavirus, HIV, Hepatitis B and the E. coli urinary infection. Padding it with second forms
of those would break D1, one card for each named disease. Each card's organ, kind and way in was
checked against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
A card caught during sex comes by Contact. HTLV-1 hides inside the T cells it infects, so it is a
hidden pathogen, heading for the marrow, where the leukaemia it causes begins, and the brain, for the
damage to the spinal cord. Urogenital schistosomiasis comes by a Wound, the larva boring through the
skin. Genitourinary tuberculosis comes by the Nose, breathed in years before. The Proteus urinary
infection comes from the Gut, its home; it is dealt as a card and not by the body's own flora,
which is its own pack. Puerperal fever comes by a Wound, the womb after a birth. **The rules version
stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q37 cases: the pack is fifteen cards the
engine has; a whole body deals every one, in both engines; each arrives when written, on every
difficulty, the two engines holding the same game after. `packages/content/src/packs.test.ts` holds
the pack free, needing the tract and the Skin, and dealt by every hidden mode of the whole body and
by no mode offered. Mutation controls `queue-q37-both-engines-deal-the-sexual-pack` and
`themed-packs-dealt-by-every-whole-body`.

## 38. The locked hospital pack (queue Q38)

**Legacy behaviour.** The deck is today's cards and no other, and a weakened body's conditions
deal the opportunists queue Q31 named.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Fifteen
more cards are in `DECK_MORE`, brought by the **locked** pack `hospital`, which needs the Skin, the Gut,
the tract and the Eyes. It is played by the hidden mode `weakened` **and no other**: these are germs
that harm a body whose defences are down, so a whole body with nothing wrong with it is not dealt
them. Three of the weakened body's conditions deal some of them a second time:

| Condition | Deals a second time, besides queue Q31's |
|---|---|
| Chemotherapy | Fusariosis, Candida auris infection, Pseudomonas pneumonia |
| Advanced HIV | Talaromycosis, Mycobacterium avium complex, Progressive multifocal leukoencephalopathy, Kaposi sarcoma, CMV retinitis, Cystoisosporiasis, Microsporidiosis, Bacillary angiomatosis |
| Transplant medicines | BK virus nephropathy, Nocardiosis, Progressive multifocal leukoencephalopathy |

A card two conditions name is dealt once more for each. Acinetobacter infection and Mycobacterium
abscessus infection are named by no condition: they come with the hospital itself, not with one
weakness. Every card is one of today's kinds, by one of today's ways in, heading for organs the
whole body has, so **no rule changed**: four tables, the deck, where each heads for, its antigen
class and the conditions' opportunists.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Pseudomonas pneumonia | bacterium | Nose | the lungs | EXB |
| Acinetobacter infection | bacterium | Wound | the lungs, the Skin | EXB |
| Candida auris infection | fungus | Contact | any organ | EUK |
| Fusariosis | fungus | Wound | the Skin, the lungs | EUK |
| Talaromycosis | fungus | Nose | the lungs, the Skin, the liver | EUK |
| Mycobacterium avium complex | bacterium | Gut | the marrow, the liver, the lungs | ICB |
| Progressive multifocal leukoencephalopathy | hidden pathogen | Gut | the brain | NAK |
| BK virus nephropathy | hidden pathogen | Nose | the kidneys, the tract | NAK |
| Kaposi sarcoma | hidden pathogen | Contact | the Skin, the Gut, the lungs | ENV |
| CMV retinitis | hidden pathogen | Blood | the Eyes | ENV |
| Cystoisosporiasis | hidden pathogen | Gut | the Gut | EUK |
| Microsporidiosis | hidden pathogen | Gut | the Gut, the Eyes | EUK |
| Nocardiosis | bacterium | Nose | the lungs, the brain | ICB |
| Bacillary angiomatosis | bacterium | Wound | the Skin, the liver | ICB |
| Mycobacterium abscessus infection | bacterium | Wound | the Skin, the lungs | ICB |

**Why.** Shantanu, 18 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §72), filling the deck, D3:
opportunists only in a locked hospital pack, dealt by the weakened body. It has fifteen cards: the
named opportunists not already in the deck, which has Aspergillosis, Candida, Pneumocystis pneumonia,
Cryptococcus, Toxoplasmosis, Cytomegalovirus and Mucormycosis. Each card's organ, kind and way in
was checked against what WHO and CDC say of it, and each condition's list against the infections
that condition is known for.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool.
Candida auris infection heads for any organ, as a germ in the blood of a very sick person can.
Progressive multifocal leukoencephalopathy comes by the Gut and BK virus nephropathy by the Nose:
how each JC and BK virus is first caught in childhood is not settled, and these are the likeliest.
Kaposi sarcoma is a hidden pathogen, its herpesvirus living inside the cells it turns to cancer; its
damage to the organs it heads for stands for the cancer. CMV retinitis comes by the Blood, the virus
already in the body, and heads for the Eyes. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as six edits to the original in
`tests/equivalence/src/ruled.ts`: the three tables, and one for each condition's list.

**Decided by:** Shantanu, 18 December 2026, D1 to D6.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q38 cases: the pack is fifteen cards the
engine has; a whole body deals every one, in both engines; each arrives when written; the pack is
locked and played only by the weakened body; every card but the two is named by a condition; and on
twelve seeds a weakened body deals each new opportunist of its conditions once more for each, the
two engines holding the same game. `packages/content/src/packs.test.ts` holds the pack locked,
needing what it needs, and played only by the weakened body. Mutation controls
`queue-q38-both-engines-deal-the-hospital-pack`, `queue-q38-a-condition-deals-its-new-opportunists`
and `hospital-pack-only-for-the-weakened-body`.

## 39. Conditions the body picks up in play (queue Q39)

**What changed.** In a game whose pool brings the mechanic `acquired`, brought by the locked pack
`acquired`, what is in play can weaken the body for the rest of the game:

| What happens | What the body picks up |
|---|---|
| An HIV is in the body, out of its way in, as four spreads in a row begin | **Advanced HIV**, the weakened body's condition: the Helper T-Cell is lost, and its opportunists are dealt into the deck |
| Measles reaches an organ | Half the diseases the body remembers, rounded up and chosen at random, are forgotten: measles' immune amnesia |
| The Spleen falls to 0 | **No working spleen**: the game goes on, the Spleen stays at 0 for good, and the bacteria a body without a spleen clears worst are dealt again |

The numbers are content: `ACQUIRED` in `events.json` (after 4 spreads; half; which conditions).

**Why.** Shantanu, 19 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §74): *"yes build those 3"*,
put to him as the natural link between the weakened body and the diseases already in the game.
Untreated HIV destroys Helper T-cells until the body has advanced HIV; measles wipes out a large
share of the antibodies the body had made against other germs (Mina and others, *Science* 2019,
found 11 to 73% lost); and people live without a spleen, at a higher risk from encapsulated bacteria.

**What it does not change.** No game that is not handed the pack: the corpus hands no game a pool,
and the standard game keeps its own measles rule, which resets antigen presentation and keeps the
memory. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the port and as seven edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: four spreads; half,
rounded up, at random; that a failed Spleen ends nothing in these modes.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q39 cases. Mutation controls
`queue-q39-uncontrolled-hiv-advances`, `queue-q39-a-failed-spleen-is-no-loss` and
`queue-q39-measles-forgets-half`.


## 40. The rare pack: cards that need no new part of the body (queue Q40)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards.
Thirty-three more cards are in `DECK_MORE`, brought by the free pack `rare`, which needs the Skin,
the Gut and the Eyes. It is played by the three hidden modes of the whole body, `fullBody`, `newborn`
and `weakened`. Every card is one of today's kinds, by one of today's ways in, heading for organs the
whole body has, so **no rule changed**: three tables, the deck, where each heads for and its antigen
class.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Oroya fever | bacterium | Bite | the marrow, the Skin | ICB |
| Borrelia miyamotoi disease | bacterium | Bite | the spleen, the brain | EXB |
| Louse-borne relapsing fever | bacterium | Bite | the spleen, the liver, the brain | EXB |
| Sennetsu fever | bacterium | Gut | the marrow | ICB |
| Capnocytophaga infection | bacterium | Wound | the heart, the brain | EXB |
| Chromobacterium infection | bacterium | Wound | the liver, the lungs | EXB |
| Cronobacter infection | bacterium | Gut | the brain | EXB |
| Aeromonas infection | bacterium | Gut | the Gut | EXB |
| Strep zooepidemicus infection | bacterium | Gut | the brain, the heart | EXB |
| African tick-bite fever | bacterium | Bite | the Skin | ICB |
| Balamuthia encephalitis | parasite | Wound | the brain, the Skin | EUK |
| Banna virus encephalitis | virus | Bite | the brain | NAK |
| Borna disease virus encephalitis | virus | Contact | the brain | ENV |
| Bourbon virus disease | virus | Bite | the marrow | ENV |
| Bunyamwera fever | virus | Bite | the brain | ENV |
| Colorado tick fever | virus | Bite | the marrow, the brain | NAK |
| Coxsackie B virus infection | virus | Gut | the heart, the brain | NAK |
| Heartland virus disease | virus | Bite | the marrow, the liver | ENV |
| Herpes B virus encephalitis | hidden pathogen | Wound | the brain | ENV |
| Human bocavirus infection | virus | Nose | the lungs | NAK |
| Louping ill | virus | Bite | the brain | ENV |
| Murray Valley encephalitis | virus | Bite | the brain | ENV |
| Sapovirus diarrhoea | virus | Gut | the Gut | NAK |
| Usutu virus infection | virus | Bite | the brain | ENV |
| Venezuelan equine encephalitis | virus | Bite | the brain | ENV |
| Western equine encephalitis | virus | Bite | the brain | ENV |
| Alveolar echinococcosis | worm | Gut | the liver | EUK |
| Coenurosis | worm | Gut | the brain, the Eyes | EUK |
| Dirofilariasis | worm | Bite | the lungs, the Skin, the Eyes | EUK |
| Giant kidney worm infection | worm | Gut | the kidneys | EUK |
| Hepatic capillariasis | worm | Gut | the liver | EUK |
| Lancet liver fluke | worm | Gut | the liver | EUK |
| Opisthorchiasis | worm | Gut | the liver | EUK |

**Why.** Shantanu, 19 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §75): *"we should do the 75
now then build the new body parts and then the 95"*. Of the about 75 diseases the catalogue left that
need no new part of the body, 33 are named diseases with a cause of their own and are made cards
here; the others are umbrellas of many diseases (a library line, by ruling D1), already in the deck
under another name, or too little known to say how they reach and harm the body. Three were dropped
for that: Pentastomiasis, lung capillariasis and Mammomonogamiasis. Each card's organ, kind and way
in was checked against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack. Carrion's disease is named by its
first stage, Oroya fever, since the name the card holds cannot carry an apostrophe in the original.
Strep zooepidemicus comes by the Gut, as it does from unpasteurised milk. Herpes B virus is a hidden
pathogen, from a monkey's bite or scratch. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: the choice of the 33 and
each card's kind, way in, organs and class.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q40 cases. Mutation control
`queue-q40-both-engines-deal-the-rare-pack`.

## 41. The locked opportunists pack (queue Q41)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards. Ten
more opportunists are in `DECK_MORE`, brought by the **locked** pack `opportunists`, which needs the
Skin and the tract. Like the hospital pack, it is played by the hidden mode `weakened` **and no
other**. No condition deals them a second time: they come with the hospital and its lines and
machines, not with one weakness. **No rule changed**: three tables.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Stenotrophomonas infection | bacterium | Blood | the lungs | EXB |
| Serratia infection | bacterium | Blood | the lungs, the tract | EXB |
| Enterobacter infection | bacterium | Blood | the lungs, the tract | EXB |
| Burkholderia cepacia infection | bacterium | Nose | the lungs | EXB |
| Rhodococcus equi pneumonia | bacterium | Nose | the lungs | ICB |
| Corynebacterium jeikeium line infection | bacterium | Blood | the heart | EXB |
| Scedosporiosis | fungus | Wound | the lungs, the brain, the Skin | EUK |
| Trichosporonosis | fungus | Blood | the Skin, the kidneys | EUK |
| Emergomycosis | fungus | Nose | the lungs, the Skin | EUK |
| Mycobacterium kansasii lung disease | bacterium | Nose | the lungs | ICB |

**Why.** The same ruling as #40: the opportunists among the diseases that need no new part of the
body go to a locked pack of their own, as ruling D3 put opportunists only in a locked pack dealt by
the weakened body. Several come by the Blood: they reach it through a line or a machine.

**What it does not change.** No game that is not handed the pack. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as three edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: the choice of the ten and
each card's kind, way in, organs and class; that no condition deals them again.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q41 cases. Mutation controls
`queue-q41-both-engines-deal-the-opportunists-pack` and `opportunists-pack-only-for-the-weakened-body`.


## 42. Mouth and teeth (queue Q42)

**Legacy behaviour.** The body has no mouth.

**Port behaviour.** The same, for every game that is not handed a pool that names it. **Mouth and
teeth** is an organ in the tables, of kind `defence`, health 3 and a branch of 2, fed straight from
the Gut way in, with an *Oral macrophage* as its resident. While it is damaged, Gut germs start one
step further in, and on Hard one more infection may arrive, as the Gut's barrier does. It is a home
of the body's own flora, so where the `flora` pack is in play its bacteria may leak while it is
damaged, 1 in 6 a spread. Brought by the **locked** pack `mouth`, played by the hidden modes of the
whole body.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Tooth decay | bacterium | Gut | the mouth | EXB |
| Gum disease | bacterium | Gut | the mouth | EXB |
| Trench mouth | bacterium | Gut | the mouth | EXB |
| Oral thrush | fungus | Gut | the mouth | EUK |
| Actinomycosis | bacterium | Gut | the mouth, the lungs | EXB |
| Noma | bacterium | Gut | the mouth | EXB |

Where the mouth is in play, Mumps heads for the mouth, the brain and the tract; Cold sore for the
mouth and the brain; Hand, foot and mouth for the mouth and the Skin.

**Why.** Shantanu, 19 December 2026, *"Yes please go ahead"*, to rulings R1 to R4.

**What it does not change.** No game that is not handed the pack. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and as edits to the original in
`tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: the six cards and each
one's way in, organs and class; the three real rows.
**Test:** `tests/equivalence/src/queue-rules.test.ts`, the Q42 cases. Mutation control
`queue-q42-a-mouth-card-lands-on-the-mouth`.

## 43. The Ears (queue Q43)

**Legacy behaviour.** The body has no ears.

**Port behaviour.** The same, for every game that is not handed a pool that names them. **The Ears**
are an organ of kind `sense`, health 2 and a branch of 2, fed from the Nose and from Contact, with an
*Ear macrophage* as their resident. **Losing them never ends the game** (`nonFatal`): deafness is
not death. **An uncoated bacterium that reaches them settles there**, and if it is still uncoated 3
spreads later it moves on to the brain, as a middle ear infection becomes mastoiditis and
meningitis. Brought by the **locked** pack `ears`, played by the hidden modes of the whole body.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Middle ear infection | bacterium | Nose | the Ears | EXB |
| Outer ear infection | bacterium | Contact | the Ears | EXB |
| Mastoiditis | bacterium | Nose | the Ears | EXB |
| Otomycosis | fungus | Contact | the Ears | EUK |

**Why.** Shantanu, 19 December 2026, *"Yes please go ahead"*, to rulings R5 to R8.

**What it does not change.** No game that is not handed the pack. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: that only a bacterium
settles and moves on, a fungus in the ear staying where it is; the four cards.
**Test:** the Q43 cases. Mutation controls `queue-q43-a-germ-left-in-the-ears-reaches-the-brain` and
`queue-q43-losing-the-ears-is-no-loss`.

## 44. Lice and fleas (queue Q44)

**Legacy behaviour.** No card carries another.

**Port behaviour.** The same, for every game that is not handed the mechanic `vectors`. A louse or
a flea is a parasite card that heads for the Skin and, on reaching it, **settles there instead of
hurting it**. While it is uncoated, every 3 spreads it lets in one germ it carries, by a Bite, taken
from the deck or else the discard, and only while new infections still arrive. What each carries is
the content's `VECTORS` table. Brought by the **free** pack `lice`, which needs the Skin, played by
the hidden modes of the whole body.

| Card | Kind | Way in | Carries | Class |
|---|---|---|---|---|
| Head lice | parasite | Contact | nothing | EUK |
| Body lice | parasite | Contact | Epidemic typhus, Trench fever, Louse-borne relapsing fever | EUK |
| Rat fleas | parasite | Contact | Plague, Murine typhus | EUK |
| Tungiasis | parasite | Contact | nothing | EUK |

Pubic lice, already a card of the `sexual` pack, is a carrier that carries nothing.

**Why.** Shantanu, 19 December 2026, *"Yes please go ahead"*, to rulings R9 and R10.

**What it does not change.** No game that is not handed the mechanic. **The rules version stays
4.3.0.**

**The oracle.** Made twice, in the content and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: every 3 spreads; that a
carrier passes germs on only while new infections arrive; that Head lice, Pubic lice and Tungiasis
carry nothing; that Cat-scratch disease is not made flea-borne.
**Test:** the Q44 cases. Mutation control `queue-q44-a-louse-passes-on-what-it-carries`.

## 45. The cards the parts already built can hold (queue Q45)

**Legacy behaviour.** The deck is today's cards and no other.

**Port behaviour.** The same, for every game that is not handed a pool that names these cards.
Forty-one more cards are in `DECK_MORE`, brought by the free pack `extra`, which needs the Skin, the
Gut, the tract, the Eyes, the bones and joints, the mouth and the body's own flora. It is played by
the three hidden modes of the whole body, `fullBody`, `newborn` and `weakened`. Every card is one of
today's kinds, by one of today's ways in, heading for organs the whole body has, so **no rule
changed**: four tables, the deck, where each heads for, its antigen class, and, for four of them, the
body's own flora.

| Card | Kind | Way in | Heads for | Class |
|---|---|---|---|---|
| Vesicular stomatitis | virus | Contact | the mouth, the Skin | ENV |
| Gongylonemiasis | worm | Gut | the mouth | EUK |
| Lemierre syndrome | bacterium | Gut | the lungs | EXB |
| Strep anginosus abscess | bacterium | Gut | the brain, the liver, the lungs | EXB |
| Brazilian purpuric fever | bacterium | Contact | the Eyes, the Skin, the kidneys | EXB |
| Microsporidial keratitis | hidden pathogen | Contact | the Eyes | EUK |
| Thelaziasis | worm | Bite | the Eyes | EUK |
| Toxocariasis | worm | Gut | the Eyes, the liver, the brain | EUK |
| Newcastle disease conjunctivitis | virus | Contact | the Eyes | ENV |
| Dermatophilosis | bacterium | Contact | the Skin | EXB |
| Erythrasma | bacterium | Contact | the Skin | EXB |
| Pinta | bacterium | Contact | the Skin | EXB |
| Rickettsialpox | bacterium | Bite | the Skin | ICB |
| Black piedra | fungus | Contact | the Skin | EUK |
| Tinea nigra | fungus | Contact | the Skin | EUK |
| Entomophthoromycosis | fungus | Wound | the Skin | EUK |
| Lobomycosis | fungus | Wound | the Skin | EUK |
| Pityriasis versicolor | fungus | Contact | the Skin | EUK |
| Mucocutaneous leishmaniasis | parasite | Bite | the Skin, the mouth | EUK |
| Cowpox | virus | Contact | the Skin | ENV |
| Pseudocowpox | virus | Contact | the Skin | ENV |
| Tanapox | virus | Bite | the Skin | ENV |
| Vaccinia infection | virus | Contact | the Skin | ENV |
| Gnathostomiasis | worm | Gut | the Skin, the brain, the Eyes | EUK |
| Mansonellosis | worm | Bite | the Skin | EUK |
| Sparganosis | worm | Gut | the Skin, the brain, the Eyes | EUK |
| Cercarial dermatitis | worm | Contact | the Skin | EUK |
| B. cereus food poisoning | bacterium | Gut | the Gut | EXB |
| Whipple disease | bacterium | Gut | the Gut, the heart, the brain | ICB |
| Dientamoebiasis | parasite | Gut | the Gut | EUK |
| Sarcocystosis | hidden pathogen | Gut | the Gut | EUK |
| Intestinal capillariasis | worm | Gut | the Gut | EUK |
| Oesophagostomiasis | worm | Gut | the Gut | EUK |
| Thorny-headed worm infection | worm | Gut | the Gut | EUK |
| Trichostrongyliasis | worm | Gut | the Gut | EUK |
| Mycoplasma hominis infection | bacterium | Contact | the tract | EXB |
| Ureaplasma infection | bacterium | Contact | the tract, the lungs | EXB |
| Barmah Forest fever | virus | Bite | the bones and joints, the Skin | ENV |
| Sindbis fever | virus | Bite | the bones and joints, the Skin | ENV |
| Onyong-nyong fever | virus | Bite | the bones and joints, the Skin | ENV |
| Kingella kingae infection | bacterium | Gut | the bones and joints, the heart | EXB |

Four live harmlessly on the body and come from its own flora where that is in play: Lemierre
syndrome, the Strep anginosus abscess and the Kingella kingae infection from the mouth, Pityriasis
versicolor from the Skin.

**Why.** Shantanu, 19 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §80): *"we should do the 75 now
then build the new body parts and then the 95"*. Of the about 95 diseases the catalogue left that
needed a part of the body not yet built, these 41 go to the parts built since. The rest need the
muscles, the throat and sinuses or the pancreas, which are not built; are umbrellas or other names of
cards already in the deck; have no proven disease; or need a new kind. Each card's organ, kind and
way in was checked against what WHO and CDC say of it.

**What it does not change.** No game that is not handed the pack. Milker's nodule is named
Pseudocowpox, the name of its virus, since the name a card holds cannot carry an apostrophe in the
original. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 19 December 2026. Unruled, and his to overrule: the choice of the 41 and
each one's kind, way in, organs and class; which four come from the body's own flora.
**Test:** the Q45 cases. Mutation control `queue-q45-both-engines-deal-the-extra-pack`.

## 46. The Muscles (queue Q46)

**What changed.** The Muscles are an organ, of kind structure, health 3 and a branch of 3, fed from
the blood as every organ is and straight from a Wound. Muscle that is damaged breaks down and spills
myoglobin, which clogs the kidneys: so each time the Muscles are damaged, the kidneys lose 1 health
too on a roll of 1 or 2, where the kidneys are in play. Losing the Muscles never ends the game. Its
resident is a Muscle macrophage. It is a locked pack `muscles`, played by the hidden modes of the
whole body.

| Card | Kind | Way in | Organs | Class |
|---|---|---|---|---|
| Trichinosis | worm | Gut | the Muscles | EUK |
| Tropical pyomyositis | bacterium | Wound | the Muscles | EXB |
| Clostridium sordellii infection | bacterium | Wound | the Muscles | EXB |
| Muscle microsporidiosis (locked opportunists pack) | hidden pathogen | Gut | the Muscles | EUK |
| Taenia crassiceps infection (locked opportunists pack) | worm | Gut | the Muscles, the Skin | EUK |

Where the Muscles are in play, Gas gangrene goes to the Muscles and the kidneys; Necrotising
fasciitis to the Skin and the Muscles; Sarcocystosis to the Gut and the Muscles; the Coxsackie B
virus infection to the heart, the Muscles and the brain.

**Why.** Shantanu, 22 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §81): *"Muscles, then throat"*,
then *"will go with your recommendations on each"* to rulings M1 to M6.

**What it does not change.** No game that is not handed the pack. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 22 December 2026. Unruled, and his to overrule: Tropical pyomyositis by a
Wound, where in life it comes through the blood, often after a small injury; Muscle microsporidiosis
by the Gut, where how it is caught is not known; Clostridium sordellii not drawn as a toxin maker;
that a card by a Wound whose real organs include the Muscles always lands on the Muscles, its door,
so Gas gangrene never reaches the kidneys straight; that only the Muscles hurt another organ.
**Test:** the Q46 cases. Mutation controls `queue-q46-muscle-damage-hurts-the-kidneys`,
`queue-q46-losing-the-muscles-is-no-loss`.


## 47. The throat and sinuses (queue Q47)

**What changed.** The throat and sinuses are one organ, of kind defence, health 3 and a branch of 2,
fed straight from the Nose. A germ by the Nose that heads for it lands on its branch. While it is
damaged, germs by the Nose start one step further in, in all modes, and on Hard one more infection
may arrive on a roll of 1, as for the Gut. Losing it ends the game: a throat that swells shut stops
a person breathing. Its resident is a Tonsil macrophage. It is a locked pack `throat`, played by the
hidden modes of the whole body.

| Card | Kind | Way in | Organs | Class |
|---|---|---|---|---|
| Halzoun | parasite | Gut | the throat | EUK |
| Arcanobacterium sore throat | bacterium | Nose | the throat | EXB |
| Lagochilascariasis | worm | Gut | the throat | EUK |
| Throat fluke infection | worm | Gut | the throat | EUK |

Where the throat is in play, Strep throat goes to the throat, the heart and the kidneys; Scarlet
fever to the throat, the Skin and the heart; Diphtheria, Croup and the Common cold to the throat;
Mucormycosis to the throat and the brain; Glandular fever to the throat, the spleen and the liver.

**Found on the way, and fixed.** The line that names the barrier that let in Hard's extra infection
said *"The inflamed tract"* for a damaged mouth, since queue Q42. It says *"The sore mouth"* now,
in both engines, with the new sentence in all twenty catalogues.

**Why.** Shantanu, 22 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §82): *"agree with all"* to
rulings T1 to T6.

**What it does not change.** No game that is not handed the pack. **The rules version stays 4.3.0.**

**The oracle.** Made twice, in the content and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 22 December 2026. Known, and left: the three Gut cards reach the throat
through the blood, where in life they are swallowed and cling on the way down, because the throat is
fed from the Nose alone; where the lymph nodes are in play Glandular fever lodges in a node first.
**Test:** the Q47 cases. Mutation controls `queue-q47-a-throat-card-lands-on-the-throat`,
`queue-q47-the-throat-says-it-let-one-in`.

## 48. An outbreak (queue Q48)

**What changed.** A new game may be handed an outbreak: for each of its diseases a chance of
arriving on each turn, a background chance that an ordinary card arrives, events on set turns, and
the turn the game ends. Each slot of a turn's draw is then one of the outbreak's diseases by its
chance this turn, or an ordinary card by the background chance, or nothing. Its diseases are taken
out of the deck, so they arrive only as the outbreak brings them. Until an event `reveal` names it
(or a cell has seen it), an outbreak's disease arrives as an **unknown infection**: unseen, marked
unknown, and logged as *"An unknown infection entered. Nobody yet knows what it is."* On the event's
turn it is identified, and every one in the body is named. From an event `stop`, it arrives no more:
the chain of infection is cut. An outbreak has no crisis and no Pathogen X.

**Why.** Shantanu, 22 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §86): *"let's do outbreak
scenarios, let's build one and see if it comes out right, then build all the rest"*, under the six
provisional rulings of 18 December on the scenario mechanism (the body is one real kind of person,
scheduled events only, real figures each with a source).

**What it does not change.** No game that is not handed an outbreak: the corpus hands none. **The
rules version stays 4.3.0,** as for Q13 and Q19. A room cannot hand a game an outbreak.

**The oracle.** Made twice, in the port and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, 22 December 2026, provisional, with its shape left open for player
choices, medicines, a map layer and random bodies. **Test:** the Q48 cases. Mutation controls
`queue-q48-outbreak-arrives-unknown-until-named`, `queue-q48-stopped-disease-arrives-no-more`.

## 49. A disease new to the body, in an outbreak (queue Q49)

**What changed.** An outbreak's disease may be marked `novel`, and `noVaccine`. A `novel` one
arrives as a germ this body has never met: no class of antibody fits it until the B-Cells have found
the matching clone (the clonal selection Pathogen X already asks for), and in such an outbreak the
search goes **one step a turn**, so the clone is found on the third turn at the soonest. It still
hides inside cells, as any virus does (Pathogen X never does). A `noVaccine` one cannot be
vaccinated against: *"There is no vaccine against Nipah yet."* Nipah in Kerala, 2018, carries both,
and is played on Hard, where the body remembers a disease only by a vaccine.

**Why.** Shantanu played the first outbreak on UAT, 22 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md)
§87): *"it is too easy"*, and ENV antibodies neutralised Nipah on the first turn, after which the body
remembered it and killed every later one for free. "Unknown" (Q48) had only hidden the disease's name
on the screens: nothing in the rules stopped antibodies fitting it, and on Easy one kill gave memory.
A real body meeting a new virus makes no fitting antibody for days, and there is no licensed Nipah
vaccine.

**What it does not change.** No game that is not handed such an outbreak; the standard game's clone
search still allows several steps a turn. **The rules version stays 4.3.0,** as for Q48.

**The oracle.** Made twice, in the port and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Claude, on the coordinator's brief to make it properly harder with the science right,
provisional and his to overrule. **Test:** the Q49 cases. Mutation controls
`queue-q49-the-search-goes-a-step-a-turn`, `queue-q49-no-vaccine-is-refused`,
`queue-q49-a-new-virus-still-hides`.

## 50. An outbreak the player responds to (queue Q50)

**What changed.** An outbreak's disease may arrive **on top** of the turn's other infections, by its
own roll, **at a step of an organ's branch** in place of its way in, and **already inside cells**:
Nipah in Kerala, 2018, arrives at step 2 of the brain's branch, hidden. An outbreak may carry a
**response**, the player's four choices, each paid in this body's Action Points:

| Choice | Cost | What it does |
|---|---|---|
| Name the germ | 1 | One of four suspects (Nipah, Japanese encephalitis, herpes encephalitis, cerebral malaria), once a turn. Right, it is named; wrong, that suspect is ruled out |
| The lab | 2 | It is named at the next turn's draw |
| Protect the hospital | 2 | Once named: its chance of arriving is halved |
| Trace contacts | 3 | Once named: it arrives no more from two turns later |

Otherwise it is named on turn 5. Naming it does not hurry the B-Cells' search for its clone. **For a
germ new to the body in an outbreak, the Killer T-Cell, like an antibody, needs that clone found
first; the NK Cell does not.** Until it is named the screens say *fever*. What the choices spared is
kept as an expected count, which rolls no die.

**Why.** Shantanu, 23 December 2026 ([`LOOK_PLAN.md`](LOOK_PLAN.md) §88): the outbreak worked and was
*"not very interesting"*. Measured first: Nipah was no threat to the reference bot where it arrived,
so choices that cost Action Points only made the game worse. Arriving near the brain, as after its
nine-day incubation, and inside cells, as a virus that has infected the body does, makes it the
danger. The Killer T-Cell needs a matching clone to recognise any antigen; a body that has never met
the virus has none yet.

**What it does not change.** No game that is not handed such an outbreak. **The rules version stays
4.3.0,** as for Q48 and Q49.

**The oracle.** Made twice, in the port and in `tests/equivalence/src/ruled.ts`.

**Decided by:** Shantanu, *"Yes please all good now. Please build."*; that it arrives inside cells,
by the coordinator, explained to him and unruled. **Test:** the Q50 cases. Mutation controls
`queue-q50-the-killer-t-cell-needs-the-clone`, `queue-q50-a-wrong-guess-rules-it-out`,
`queue-q50-tracing-stops-it`, `queue-q50-protecting-cuts-the-chance`.
