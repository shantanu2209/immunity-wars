# The Immunity Wars — App

## What this is

A cooperative immunology board game that teaches real biology through play.

**Designed by Kartik Chaudhary (age 13)** — the rules, the immunology, the board, the cards,
the balance of roles are his. Won 3rd at the KVRSS awards; presented at a University of
Hyderabad grant showcase, August 2026.

**Built with his father Shantanu**, who directs the engineering and holds the line on
scientific accuracy. Code is written with Claude under that direction — see README credits.
Repository is on Shantanu's account; Kartik does not have one.

Being rebuilt as a mobile-responsive web app, packaged to Android and iOS via Capacitor.

**Current phase: Phase 2** — the app people see, **RESUMED 1 October 2026 as "the look"**: the screens
are replaced so the game looks like the best modern mobile games, before Phase 4.
Spec: @docs/PHASE2_BRIEF.md (v2.5). **The plan its stages follow is @docs/LOOK_PLAN.md**, ruled by
Shantanu the same day: style frames first and nothing built before he picks one; then a measured
prototype, the kit, the play screen, the other screens, the guided game and the rename of Training
to Easy, and Gate 2. **Stage L1 is done: he picked the Clay direction on 1 October** (pieces and
board modelled in Blender; the plan's §11 has the pictures and what they do not settle). **L2 is done:** a
prototype drew Clay three ways and was measured on the S25 (`docs/LOOK_L2_MEASUREMENT.md`), and **he
ruled the board is drawn as pictures on the page**, Blender's renders moved as page elements, with no
GPU canvas and no live 3D; 60 frames a second is the target (120 is unmeasured) and the phone's tap
test was waived, not met. On that measurement Capacitor holds, to be confirmed at L7. The prototype
and its two libraries were removed once the play screen had been measured in its place.
**Stage L3 is done: he approved the kit on his phone on 1 October** (*"Tested. It's perfect."*; plan
§13). **Stage L4, the play screen, is done** (plan §14): played on his phone, the Gate 1 audit
re-aimed at it and clean, and **measured on the S25 at 60 frames a second**
(`docs/LOOK_L4_MEASUREMENT.md`: 6 frames of 2,324 missed one refresh; measured from `/measure.html`,
`packages/app/src/measure.tsx`, which `pnpm look:frames` opens on the PC).
The board is drawn in Clay (`packages/ui/src/board/ClayBoard.tsx`, laid out by `board/clay.ts` and
`board/clayLayout.ts`, over the same model in `board/Board.tsx`), from a picture
`tools/art-pipeline/clay/board.py` renders; the frame round it (`play/Frame.tsx`) and everything the
play screen opens are drawn from the kit, and a redrawn file may name no colour of its own
(`play/clayColours.test.ts`); the new cards and planning stand on a sheet of the old paper
(`OldPaper`) until L5. The board plays what changed between one picture and the next, with one sound
for it (`board/changes.ts`), and the camera moves in on it (`board/camera.ts`: the board drawn
larger, one transform). **The hints and the first-game coach are removed** (2 October): the guided
game replaced them. **He ruled the look deployed on the night of 1 October, as a mix of two
looks** (the play screen in Clay, every other screen as it was), replacing the earlier ruling that
kept it off the server until L6, **and it was deployed on 2 October** (the app only, from `main` at
`3299bfe`; the relay untouched); **his review of the whole app follows**, and the
improvements are his to name then. **L5, the other screens, is built for that review** (plan §15:
the title from the picture he picked, with `tools/art-pipeline/clay/hero.py`; every other screen
from `packages/ui/src/screens/chrome.ts`; the new cards and planning in Clay, the body drawn in code
in `play/AnatomyView.tsx`). It was built without a proposal round, on his word that what could be
built before the review would be reviewed with the rest, so **every choice in it is unruled**.
**Training is called Easy** (2 October, ruled *"Now"*; plan §16, queue Q12): on the screens, in the
printed texts, and in the one engine message that names a difficulty; the key in the code is still
`training`; rules 4.1.1. **The guided game is not built.** His direction is a game scripted for the
fewest turns that explain everything and then the player's to finish, and on 2 October he ruled
that the script covers **everything** (plan §18): the nine kinds of invader, the seven cells, the
residents, memory, a crisis. That needs the engine to accept a written order of cards. **He ruled the
lesson's seven turns as listed, and the engine's part is built** (plan §19; queue Q13,
`docs/DEVIATIONS.md` #13): a new game may be handed the diseases that arrive on its first turns, by
name (`written`), and on such a turn the draw places exactly those and rolls nothing. No rule
changed and the rules version stays 4.1.1, by ruling. **The lesson is a file held to the engine**
(`packages/content/src/guide/lesson.json`): `tests/session/src/lesson.test.ts` plays it whole
through the session against the real engine, with its seed for dice, and `pnpm guide:seed` finds a
seed when a change breaks it. Its dice are swapped in round each engine call and nowhere else
(`packages/session/src/local.ts`, `rails`), and a game on rails is not saved. **The light that leads the
player is built** (`packages/ui/src/guide/`: `model.ts` says the one sentence and the one control
for where the player is, and what it talks about; `Spotlight.tsx` dims the rest, leaves what is
talked about clear, and hands a press to the real control), with its sentences under `guide.` in
the catalogue. Since 16 October 2026 the lesson is seven chapters to choose from: the title's
*Learn to play* and Settings' *Play the guided game* open them
(`packages/ui/src/screens/ChaptersScreen.tsx`; plan §29), and each card says its step of its
chapter. `pnpm guide:walk` walks it in the built app, pressing only what is lit. Walking it found a rule no player could use: a resident's Recall
had no button (`docs/FINDINGS.md` #113). **What changes between the difficulties is
said in a line of the lesson and in one table** (`packages/ui/src/screens/difficultyFacts.ts`,
drawn by `DifferencesCard.tsx`), shown on the difficulty screen, on the result of a game on Easy
and in How to play. He ruled the call Claude's (2 October, plan §20): its first eleven rows are the
printed rulebook's own table, and four more are what the engine also does by difficulty, so it is
every place the engine reads the difficulty. `tests/session/src/differences.test.ts` holds each
row to the engine on each difficulty and counts the engine's reads, so a new one cannot arrive
unseen. Reading the rulebook against the engine found five places where they differ or the
rulebook is silent, which are Kartik's (`docs/FINDINGS.md` #118). **With that the guided game is built. Not read by him or
Kartik:** its sentences. **The newcomer test, L6's gate, is deferred indefinitely** (ruled
2 October, plan §24; brief v2.1): deferred, not met.
The differences between difficulties are explained on the difficulty screen, on the guided game's
result, and in one line when memory first happens (the same ruling). **Nothing is sent to him as a file** (the same ruling).
**Nothing waits on Kartik** (ruled 2 October, plan §21): a question the records mark as the
designer's is put to Shantanu in the chat, with what each choice leads to and a recommendation,
and he rules. The game, its rules and its science are still Kartik's work, and are said to be.
**A question is never put to him without a recommendation, and where the app and the printed
rulebook differ the game as it plays is taken to be right** (ruled the same day, plan §23): the
rulebook was written for the table, and is brought to the game. **What is ruled and not yet built
is listed in `docs/TODO.md`.** **What was no longer needed is removed**
(the same ruling; plan §17): the art before Clay and its pipeline, so `tools/art-pipeline/clay.ts`
is the only art pipeline for the game's pictures and every one of them was made here; and 22 sentences no screen
asked for, held out by `packages/app/src/catalogue.test.ts`. The hints and the coach went with the
guided game (2 October): their code, tests and sentences are removed.
**The app's icon is the one exception, chosen 3 October:** a picture generated with OpenAI's
image model through Codex, not made here (`docs/ASSETS.md`), written to every file Android, the
store and the web app ask for by `pnpm art:icon` (`tools/art-pipeline/icon.ts`).
What the kit is:
the 24 Clay pieces are built by `tools/art-pipeline/clay/pieces.py` and gated at 3:1 against the
lit board by `pnpm art:clay`, with `pnpm art:clay:check` in `pnpm verify`; the same check holds two classes
drawn in one shape apart to simulated colour blindness (`clay/vision.ts`, plan §35); the kit's colours, type
and components are in `packages/ui/src/kit/` (entry `@immunity-wars/ui/kit`; the play screen is
drawn from it, and the kit page, `/kit.html`, shows it), held to the contrast bounds by the kit's
own test; the Clay art is served from `packages/app/public/art/clay/`, and a phone stores what the
play screen draws and nothing of the kit page or the measuring page; motion, sound
and touch are `kit/motion.ts` and `kit/sound.ts`, the sounds made in code with no sound file.
**Modern phones only: the Samsung Galaxy S25 is the one device measured.** One
codebase and Capacitor stay; the engine, content, protocol, room and relay are not touched by it.
**The Android shell is started, before Gate 2, by ruling** (2 October; plan §26, brief v2.2):
`packages/android` is Capacitor round the app's own build made for it (`vite build --mode android`:
no service worker, no developer's page but the measuring page); id
`com.kartikchaudhary.immunitywars`, name "Immunity Wars" (*"The Immunity Wars"* from 19 December
2026, by ruling; plan §73), no Android backup, all ruled. His review
and his visual approval may be done on the Android app. **The public release was made before
Gate 2, by ruling** (20 October 2026; plan §31, brief v2.3): the game is on Google Play, version
0.9, in every country Play offers. **Gate 2 was given on 25 November 2026** (brief v2.5, plan §37):
*"the approval is for everything gate 2 related"*, before he had played the last of the polish, which
he plays on the live web app; **the next store build is held until then**, and Phase 2's closeout is
written and **accepted on 17 December 2026** (`docs/PHASE2_CLOSEOUT.md`; plan §40, §53). `pnpm android:apk --install` builds it and puts it on a connected phone, and needs a
Java 21 (`JAVA_HOME`) and the Android SDK (`ANDROID_HOME`); no machine's path is written in the
repository. **It runs on his S25** (2 October): it starts, plays, reaches the relay, and is drawn at
120 frames a second inside the shell, a first reading. `pnpm android:check` holds, on a connected
phone, that it starts and that Android's back goes to the game first (it did not, as Capacitor has
it). **The app's text is the game's own size, not the phone's,** by ruling: an Android shell
follows the phone's font size, which on his phone made the app a fifth smaller than the web
version; the web view is told 100, and the game's own setting is the one control.
**The closed test on Google Play is started, by ruling** (3 October; plan §26): `pnpm android:bundle`
builds for the store, asking for the upload key's password in the holder's own terminal; the key's
path comes from `IW_UPLOAD_KEYSTORE` and no key or password is ever in the repository (held by
`packages/android/src/shell.test.ts`). The privacy page is `/privacy.html` on the game's site; its
contact address is put in at deploy from `IW_CONTACT_EMAIL`, never written here.

**Phase 3 is CLOSED** (30 September 2026, accepted by Shantanu:
[`docs/PHASE3_CLOSEOUT.md`](docs/PHASE3_CLOSEOUT.md)), **with nothing owing since 1 October**, when he
waived the two Gate A phone checks (waived, not met). Its brief, `docs/PHASE3_BRIEF.md` (v1.10), still
governs the room and the relay. **The engine
change queue ran on 30 September 2026**, ruled that morning (*"Now"*; `docs/FINDINGS.md` #101): all ten
changes, the rules version moved to 4.0.0, deployed that evening
([`docs/ENGINE_CHANGE_QUEUE.md`](docs/ENGINE_CHANGE_QUEUE.md), "How it ran"). Q11 followed, ruled the
same evening: a venom is never remembered, rules 4.1.0 (`docs/DEVIATIONS.md` #11). Q12, 2 October:
the gentlest difficulty is called Easy in the engine's one message that names it, rules 4.1.1
(`docs/DEVIATIONS.md` #12); nothing plays differently. Q13, the same day, for the guided game: a
game may be handed its first turns, written (`docs/DEVIATIONS.md` #13); rules 4.1.1 still. Q14,
the same day: an antibody coats, on the screens and in the engine's three sentences that said
tagged (`docs/DEVIATIONS.md` #14); nothing plays differently; rules 4.1.2. **Deployed 2 October,
10:30 IST:** the relay and the app together, from `main` at `0b401cd`, with the table of what
changes (plan §21). Q15 and Q16, the same day (plan §23): Diphtheria and Anthrax are bacteria that
release their toxins, where they were toxin cards (`docs/DEVIATIONS.md` #15), and the Killer
T-Cell's refusal says a hidden pathogen (#16); the deck plays differently, so **rules 4.2.0**, with
the bands measured again and moved. **Deployed 2 October, 13:09 IST:** the relay and the app
together, from `main` at `8c7f887` (plan §23). Q17 and Q18, 6 December 2026, brought forward from
the 9th on his word, *"yes do it now"* (plan §46): a NET holds only what is outside cells, so it
takes no hidden pathogen and no malaria (`docs/DEVIATIONS.md` #17, `docs/FINDINGS.md` #136), and
transfusion malaria arrives in the blood with no liver stage (#18); **rules 4.3.0**. **Deployed 6 December,
20:27 IST:** the relay and the app together, from `main` at `644d4a8`; the Android app follows with
store build code 4.
**Eighteen more languages, translated by Claude and read by no native speaker, are built, 15 December 2026** (plan §51): ten Indian, and Spanish, French, Portuguese, Arabic, Swahili, Chinese, Japanese and Korean, each loaded when chosen, with Arabic and Urdu right to left; **deployed to the web app the same day**. **The Hindi edition's screens are built, 24 November 2026** (plan §32, ruled for the SBI Youth
Ideathon interview): the two catalogues, the names the content pack holds as data and a glossary,
and the library's text, in `packages/content/src/i18n/hi/`, chosen from Settings; the engine still writes English and
`packages/ui/src/engineText.ts` renders the Hindi for each line; reviewed through a sheet
generated from the catalogues and read back by key (`pnpm i18n:sheet`, `pnpm i18n:apply`, held by
`pnpm i18n:sheet:check`). **He ruled the strings to stand on 25 November** (*"Strings re fine"*; plan
§34); whether each was read is not recorded. By the same ruling its own face, Noto Sans Devanagari
(OFL, not made here, `docs/ASSETS.md`), is bundled, and **a colour-blindness check is built** (plan §35), and **screen
reader support is brought into scope** (brief v2.4): its three parts are built (plan §36, §38, §39;
`pnpm sr:walk` walks the built app by Chrome's accessibility tree alone), and the game is **not** said
to support blind players until someone who uses a screen reader has played it (`docs/TODO.md` row 17). **Gate 2's polish is ruled as four
pieces** (plan §33 and §37), and all four are built: alone a turn goes from its cards straight to
the board, the body seen from outside is the Body tile's, and a new game opens on its cards with
the goal beside them. The lesson is 69 cards. **Claude merges any pull request that is safe and
ready, Dependabot's too** (his standing rule, 25 November); deploying is still his word.
**The guided game was deployed on 2 October at 10:14 IST,** the app alone, from `main` at `3dc62e4`
(plan §20); the lesson was walked on the live app, 69 beats of 69.
**Deployed 2 October, 06:08 IST:** the relay and the app together, from `main` at `98382f2`, with
every screen in Clay and Easy (plan §19). The relay's half
of #94, ruled to be built before Phase 4 ships, is built (1 October): the room refuses a piece's
actions from anyone who does not hold it, and the body's from anyone but the captain. **What stands
between here and Phase 4 is Phase 2**, above. **One thing the queue
left open touched a hard rule,** the printed rules' wording for queues Q1 and Q11, and is closed:
the rulebook, quick reference and study packet now say what the app does (`docs/FINDINGS.md` #105).

**The stand's link, `/play`, is live since 4 December 2026** (plan §42): a 302 on the server, to
Google Play from an Android phone and to the app from anything else, and the app's worker leaves
that path to the server. **The counts of play are deployed since the same day** (plan §43, ruled
*"the text is fine please deploy"*): for a player who says yes, the app sends single increments
from a fixed list of 24 to the game's own server (`POST /count` on the relay), which keeps weekly
totals in one file and nothing else. No identifier is made, kept or sent, and nothing is sent
before a yes (`packages/protocol/src/usage.ts`, `packages/server/src/counts.ts`,
`packages/app/src/usage.ts`; `pnpm usage:walk` holds it against a real relay). That file is the one
thing the relay writes. The Android app has the counts from the store build of 4 December,
version 0.9 code 3, sent to the closed test that morning by ruling, with Play's Data safety form
changed for them, and **in production since 6 December** (plan §45, §46). **The game says it is not medical advice** (plan §44, 4 December): on About, at the head
of the disease library and on the rulebook's first page; **deployed to the web app the same day**
and in that store build, its words not read by him. **A new card's words were in the phone's own
font** from 24 November (`docs/FINDINGS.md` #135): fixed and deployed to the web app on 4 December;
store code 3 still has it, and the next store build, code 4 with rules 4.3.0, carries the fix.
**The store listing was rewritten on 7 December 2026** (plan §47), from a review he had Gemini write
and ruled point by point: the name *Immunity Wars: Co-op Strategy*, a Hindi listing, the Strategy
category, only the icon labelled as made with AI, and captioned phone screenshots in both languages
drawn by `pnpm art:shots:captioned` (`tools/art-pipeline/store-captioned.ts`, its captions in
`packages/android/store/captions.json`). What it leaves for store build code 5 is on `docs/TODO.md`.

**An AI tutor for the stands is deployed beside the game, 7 December 2026** (plan §48): a page and
a small service in `tools/tutor`, at an address of its own on the game's server, behind a Google
sign-in for our own accounts only, typed by us for a visitor. It answers from the game's own text,
in English and Hindi, through Claude. **It is not part of the app**, the app's `HelpProvider` is
still not built, and nothing a player sees changed. It keeps nothing; its key is on the server and
in no file here.

**Real outbreaks are scenarios, on UAT only, from 22 December 2026** (plan §86; queue Q48,
`docs/DEVIATIONS.md` #48): a scenario may carry an outbreak, whose diseases arrive by their own
chance turn by turn, unknown until a set turn names them, and no more once a set turn cuts the chain.
The first is Nipah in Kerala, 2018 (`packages/content/src/scenarios/scenarios.json`), with its
sources on its result; the others wait for his check of it. Rules 4.3.0 still. Nothing of it is in
the public app. **Made harder the same evening** (plan §87; queue Q49, `docs/DEVIATIONS.md` #49): Nipah is new
to the body, so no antibody fits it until its clone is found, one step a turn; it has no vaccine;
and the scenario is played on Hard.
**Made a choice the same week** (plan §88; queue Q50, `docs/DEVIATIONS.md` #50): Nipah arrives near the
brain, inside cells, on top of ordinary infections; the player may name the germ from clues, send
samples to the lab, protect the hospital and trace contacts, each for Action Points the patient
needs too; the patient and the town are rated apart, three stars each, with a seventh for both.

**The overhaul, ruled 26 December 2026** (plan §89 and §90): from three reviews of the game, his own
asked of Antigravity, Codex and Claude, the play screen is made again in landscape, and every step of
it is in [`docs/OVERHAUL.md`](docs/OVERHAUL.md), with what waits or was turned down in
[`docs/LATER.md`](docs/LATER.md). **Antigravity writes the code of it; Claude reviews, merges and
deploys;** UAT first, where he decides. New bots play today's game for a baseline before it changes.

**What Phase 2 owed when it paused** (20 September 2026, `docs/PHASE2_PAUSE.md`) is carried by the
plan: the handset performance pass is measured on the S25, and still settles locked decision #1
(Capacitor vs React Native) **before Phase 4's release, which must not happen without it** (the
shell itself is started, by ruling of 2 October, and that measurement is taken inside it); the newcomer test
was to be run on the guided game and is **deferred indefinitely by ruling** (2 October; deferred,
not met); Gate 2 is the plan's last gate. Phase 1 is closed; its spec and closeout are
`docs/PHASE1_BRIEF.md` and `docs/PHASE1_CLOSEOUT.md`, kept as the record of what was and was not
proven.

**This is a public repository.** Do not commit personal details of either contributor beyond
what is in the README credits — no school, no address, no contact details, no photographs.
No API keys or secrets, ever.

## Hard rules

- **Scientific accuracy is non-negotiable.** Every mechanic must be defensible to a scientist.
  If a change would make the biology wrong, stop and say so — do not ship it and flag it later.
- **Rules live in `packages/engine/` and nowhere else.** No game logic in UI, server, or content.
- **The app's board is made for the screen and need not match the printed one** (ruled 26 December
  2026, `docs/LOOK_PLAN.md` §90; before that the two had to agree). The engine decides which places
  connect and how many steps apart they are. Board geometry has one source:
  `packages/content/src/board/geometry.json`. Never hardcode coordinates elsewhere.
- **No personal data.** No accounts, no emails, no persistent user identifiers, no analytics IDs.
  Users are under 18; India's DPDP Act treats them as children. Staying out of scope is a
  design constraint, not a preference. *Added by ruling, 4 December 2026* (`docs/LOOK_PLAN.md`
  §43): The counts of play are inside this rule and are the whole of what may be measured: single
  increments from a fixed list, weekly totals, for a player who says yes. Anything that tells one
  device from another, any time finer than a week, or any third-party kit needs a new ruling.
  *Ruled 15 December 2026* (`docs/LOOK_PLAN.md` §50): the school pilot's class is the one such
  ruling. A class keeps only its totals (phones joined, chapters finished, games won and lost),
  live while it is open and kept by its code after it ends; one event is one key from a fixed list;
  on the test builds only, never the public app or relay.
- **No strangers, no matchmaking.** Private code-joined rooms only. Do not build public
  matchmaking, ban lists, or moderation systems in v1.

## Commands

```
pnpm install
pnpm typecheck        # must pass before any commit
pnpm lint
pnpm test             # unit + property + negative + schema
pnpm test:balance     # slow; run on engine/content changes
pnpm build
pnpm build:single     # self-contained HTML harness — double-click to play, no toolchain
```

`pnpm test` is turbo-cached. A test task's hash includes its workspace dependencies through the
`^test` edge in `turbo.json` — without it, `pnpm verify` replayed a cached green over a red
suite for thirteen days (`docs/FINDINGS.md` #51). `pnpm turbo:check` (inside `verify`) asserts
the edges exist; `pnpm turbo run test --force` bypasses the cache when the cache itself is in doubt.

## Layout

```
packages/engine/    Pure rules. No DOM, no Node APIs, no I/O. TypeScript strict.
packages/content/   Board geometry, diseases, labels, rules tables. Zod-validated JSON.
packages/protocol/  Client↔server message types + Zod schemas.
packages/ui/        React components.
packages/app/       Vite app shell.
packages/server/    Relay.
packages/android/   The Android shell: Capacitor round the app's own build. No game logic.
tools/legacy/       Original .js/.html. READ-ONLY reference. Never edit.
```

**The boundary invariant: content contains no logic, engine contains no data.**
`engine` → `content` is intended and unrestricted. `content` → anything is forbidden.

Enforced in two places, because neither can see the other's half:
- `.dependency-cruiser.cjs` — the import-graph directions (`pnpm boundaries`)
- `tests/equivalence/src/exports.test.ts` — that every data export of the engine is the *same
  object* as content's, by identity. A table re-declared inside `engine` imports nothing, so it
  casts no edge on the graph and dependency-cruiser is structurally blind to it.

*Corrected 6 Aug 2026.* This previously read "engine may import content types only. CI fails on
any other cross-import." CI did not — no such rule existed — and the rule could not hold anyway:
legacy publishes `ORGANS`, `DECK_MASTER`, `TROPISM` and 19 other tables as part of its 67-export
public API, so a types-only engine would have to stop publishing the values and break the
contract Task B was measured against.

## Conventions

- TypeScript `strict: true`. No `any` in `engine`. Keep types boring — no clever generics.
- **`noUncheckedIndexedAccess` is OFF for the Task B port, and is turned ON as an isolated
  commit at the END of Task B.** When enabling it, `!` (non-null assertion) is NOT an
  acceptable way to make a lookup compile — if a lookup can miss, handle the miss. `!` is
  already a lint error in `engine`, so the escape hatch is closed. Rationale in
  `tsconfig.base.json`.
- Zod at every trust boundary: network messages, content pack loading, saved games.
  Types are compile-time only and do nothing for malformed runtime input.
- **`rulesVersion` is on the content pack and on every NETWORK MESSAGE — NOT on game state.**
  Every message both ways is written by `encode` in `packages/protocol`, which stamps it with the
  protocol version and `RULES_VERSION`; a peer on either other version is refused before its
  body is read, with controls on both the check and the stamping (P3.2, `docs/for-P3.md` §2).
  **Saved games carry the rules version that wrote them, since 5 October 2026** (seam 7, ruled
  Phase 4's on 25 September and built early, `docs/LOOK_PLAN.md` §28, step 4): a game a newer
  version saved is not continued, and an older or unstamped one is carried forward
  (`packages/session/src/saveFit.ts`). *Corrected 21 Sep 2026, at P3.2.* This line said messages did not carry it,
  true until this change; before that, *corrected 12 Aug 2026 at Task D*, it asserted that every
  state and message carried it when neither did (`docs/FINDINGS.md` #26).
- All player-visible strings go in i18n catalogues. Never hardcode UI text — a Hindi edition
  is a committed grant deliverable and retrofitting is expensive.

## How to work here

- **A check that has never failed is not known to work.** Not "probably works" — *not known*.
  Every new check gets a negative control that makes it fire on purpose, before it is trusted.
  This has been true ~10 times here and **zero times has the check turned out to be fine**. The
  worst case was Task C5b: nineteen green tests proving nothing, because the test imported its
  own generator, which regenerated the catalogue at import time — so every mutation was erased
  before it was checked. **A test that regenerates its own oracle cannot fail.** Full list of
  instances and the four instrument blind spots: `tests/equivalence/README.md`, "Read this first".

- **A check that has never been required to PASS on purpose is not known to permit anything.**
  The other half of the rule above, and it applies to every rule that expresses a boundary.
  **"Forbid X" is half a specification**: a rule that forbade *everything* would satisfy every
  negative control ever aimed at it, because forbidding more only makes a mustFail control pass
  harder. So **every boundary rule gets a `mustPass` control as well as a `mustFail` one** — a
  mutation in a PERMITTED edge, with the gate required to stay green.
  `tools/ci/selftest.ts` carries both kinds.

  *Added 18 Aug 2026, at P2.1, by a control that fired on its first run.* The `ui`/`app` boundary
  had two fail-controls, both green and both correct. The permitted edge — `ui` importing
  `@immunity-wars/content`, which the brief explicitly allows — came back **red**, because a
  companion rule reddens on unresolvable imports and `packages/ui` had not declared the
  dependency. The boundary gate was rejecting the one import it was supposed to allow, and no
  failure control could ever have said so. `docs/FINDINGS.md` #42; #41 is the resolved-path
  defect in the same rule.

- **Every sub-phase ends with a documentation sweep, before its closing commit.** Not a habit —
  **`pnpm docs:check`**, which runs inside `pnpm verify`. It checks the phase marker resolves and
  agrees with the brief version it names, that every test package reaches `tests/suites.json`, and
  that every relative markdown link resolves. Two negative controls prove it fires.

  It deliberately does **not** read prose: the parts a machine can falsify are checked, the rest
  is still a person's job, and a green run is not a claim that the documentation is true.

  *Added 19 Aug 2026, at the close of P2.1, because the habit had already failed.* `CLAUDE.md`
  said **"Current phase: Phase 1"** through the entire first session of Phase 2 and `ROADMAP.md`
  agreed with it. Nobody was badly misled, and that is the problem — a stale phase marker is not
  wrong enough to notice, so it survives in the document everyone reads first. **The check found
  both on its first run, along with a new test suite missing from the manifest.** A sweep that
  depends on someone remembering to sweep would have been the thirteenth documented-but-false
  claim in a repository that has found twelve.

- **When a control fires: FIX INLINE IF IT IS IN THE INSTRUMENT. FILE IF IT IS IN THE PRODUCT.**

  A control firing on a **check** — a boundary rule that cannot see the violation, a manifest
  missing a package, a gate sitting below its floor — means **the measuring apparatus is wrong,
  and everything measured with it until it is fixed is untrustworthy.** That is a stop-the-line
  condition, not scope creep. Fix it before continuing, in the same change.

  A control firing on **the thing being built** — a component, a layout, a rendering bug — is
  ordinary work. It goes in `docs/FINDINGS.md` and waits its turn.

  > **The test: does anything downstream depend on this being right?**
  > Instrument defects poison results. Product defects do not.

  *Agreed 19 Aug 2026, at the close of P2.1.* P2.1 absorbed four unplanned pieces of work and
  three of them were controls firing — the two-rule boundary defect, the permitted edge the gate
  was rejecting, the suite missing from the manifest. Each was fixed inline and each was right to
  fix inline, because all three were instruments. The rule exists so that the next sub-phase can
  stay scoped **without** teaching anyone to ignore a firing control, which is the failure this
  project would least survive.

- **READ THE INSTRUMENT THAT REPORTS COVERAGE, NOT THE ONE THAT REPORTS A VERDICT.** A green
  total over an incomplete walk is the same shape as a green gate over an uncovered arm: the
  verdict cannot say what it never measured. So when a run is green, read what it covered —
  the per-screen list and its counts, the arm list, the suite manifest — before believing the
  total. *Agreed 6 September 2026, at P2.6, after the third time in one day that the Gate 1
  audit's per-screen counts caught what its totals hid:* the inspect sheet reached only when
  the deck co-operated (two green runs had never measured it), then a Continue button the walk
  could not click (the Result never reached, the totals still zero), then an overwrite confirm
  in a place the walk was not looking (twelve text runs per "screen", the totals still zero).
  None of the three was a product defect and none would have been found from the verdict.

  **A QUESTION TO ASK OF EVERY NEW SURFACE, added 9 September 2026 (`docs/FINDINGS.md` #66):
  does this screen consume something when it is shown?** If it does, every instrument that
  visits it more than once needs that something reset, and the failure when it is not is a
  silent green. It is written as a question rather than a rule on purpose — it is asked, not
  obeyed. The first-encounter hints appear once per thing ever, so the audit's four passes,
  sharing one browser profile, measured a screen that the FIRST pass had legitimately consumed:
  the walk was right, the app was fine, and there was no defect anywhere to find. Only the
  `NOT REACHED` convention made it visible, because an omitted row and a clean row look the
  same in a list.

- **PLAYER TEXT INSIDE `packages/engine/src` IS NOT EDITABLE FOR STYLE. It is state the corpus
  compares byte for byte against legacy, so changing it breaks the project's primary oracle.**
  Ruled 9 September 2026, when "+1" replaced "one more" across the UI catalogue and two engine
  log lines carrying the same phrasing were left alone. **A phrasing preference is never worth
  re-baselining the thing that tells you the rewrite did not change the rules** — and if the
  same thing comes up again, refuse it the same way and say why. A wording change that must
  reach engine text is a deliberate, isolated engine change measured against the corpus, which
  is a different piece of work from a style pass.

- **Build what the task specifies. For anything beyond it, the test is PURPOSE, not cost:**
  does this make later work faster or safer, or is it completeness for its own sake? Build the
  first kind freely — the negative-control rule qualifies, because it catches a *class* of error
  and so compounds. **Flag the second in `docs/FINDINGS.md` and keep going; do not build it.**
  Say what a proposed addition makes cheaper or safer later and it will usually be approved.
  What this exists to prevent is good ideas accumulating one at a time without anyone asking
  what they are for. *Agreed 12 Aug 2026, after a session where several unasked-for additions
  were good and still cost more than they returned.*

- **Simulate before building.** Validate a design in a standalone model before touching
  production code. Never commit on an unvalidated design assumption. Task C2 is the case that
  earned this: measuring Zod's behaviour first showed that `z.object` **rebuilds objects in
  schema key order** and `z.record` with a key enum rebuilds in enum order — so the more
  strongly typed spelling was the unsafe one, and the natural schema would have silently
  desynchronised `TROPISM`, which feeds `rollOrgan`.
- **Behaviour preservation is testable — so test it.** When porting, run old and new engines
  on identical action sequences and diff the states. Demonstrate equivalence; don't assert it.
- **One strong idea at a time.** Discuss significant changes before rewriting. Explain the
  trade-offs so Kartik can make the call himself.
- **Flag uncertainty honestly.** A surprising measurement is a finding to report, not a
  problem to smooth over. Never overclaim to judges or funders.
- **Teach, don't just do.** Explain concepts at a level a bright 13-year-old can grasp.
  Kartik must be able to defend every mechanic to scientists.
- **Never imply Kartik wrote the code.** He designed the game; the implementation is Claude's,
  directed by Shantanu. Keep commit messages, docs and comments accurate about this. Overclaiming
  would put him in front of a question he should not have to answer.

## Known issues

- **Training 79 / Normal 51 / Hard 19 are OBSOLETE.** They date from **6 July 2026** and
  predate organs, resident macrophages, crisis events, rare events, malaria staging, worms,
  toxins, antivenom, Pathogen X, memory and vaccines, lymphatic hops, hard-mode division and
  production caps. They are a baseline for a **substantially simpler game** — not, as this file
  and `docs/PHASE1_BRIEF.md` §4 previously said, a pre-brain-fix baseline. The brain branch
  change is a minor part of the difference. Never use them as targets, sanity checks or
  comparison points. Details in `docs/FINDINGS.md` #2.

- **The game is NOT broken — but the reference bot is far behind it.** Shantanu and Kartik win
  essentially every game on Normal and roughly 7 in 10 on Hard. `simulate()`'s bot wins 0.2%
  on Normal and 0.0% on Hard. That gap is a **bot-capability signal, not a difficulty signal**:
  the bot never emits 9 of the engine's 29 actions (8 of 27 at the audit; since then
  `handOverCaptaincy`, multiplayer only, and a resident's Recall, which it never uses either), never moves the Neutrophil (so it can never
  NET), and never repositions a resident macrophage (so all seven are inert). It plays about
  six of the game's fourteen seats. Full audit in `docs/FINDINGS.md` §1. Building a competent
  bot is a **Phase 3** decision, taken there alongside seat-filling AI — the two are the same
  piece of work. **Do not tune the game to the bot's numbers.**

  *Corrected 18 Aug 2026, at the Phase 2 brief review.* This said **Phase 2**. It cannot be:
  the bot is **inlined inside `packages/engine/src/simulate.ts`**, and `simulate()` is compared
  **byte-identically** by the B6 corpus check (`tests/equivalence/src/simulate.test.ts`). So a
  competent bot is an **engine change that necessarily breaks the corpus** — while Phase 2's
  definition of done requires "the engine is unchanged". Re-baselining the project's primary
  oracle during a renderer rewrite is the worst available timing. The 9 coverage arms move with
  it (`docs/COVERAGE_DEFERRED.md`). Record: `docs/PHASE2_BRIEF.md` v1.1 §6, review item A.

- **The vitest trigger has FIRED, deliberately early: vitest is on 4.1.11.** The advisory
  acceptance below survives with one advisory left, and the dev server no longer waits on a
  runner move.

  *Corrected 19 Aug 2026, at P2.2 commit 1.* This block previously said `vitest 2 → 3` becomes
  urgent the moment anything listens on a port, and to upgrade in the same change that introduces
  the server. The upgrade landed **before** the server instead, alone, so a runner break could be
  attributed to the runner — and it broke twice, which is why the landing version is 4 and not 3:
  vitest 2 had never enforced `testTimeout` on synchronous tests (8 tests across 3 suites ran on
  a fictional budget; suite-level budgets now declared at four entry points), and vitest 3.2.7 —
  the final 3.x — can fail a run in which every test passed, a false-red its closed line will
  never fix. `docs/FINDINGS.md` #43 and #44.

  **`pnpm audit` is clean again, 8 September 2026.** *This block read "two advisories are
  open, both dispositioned" from 4 September:* `sharp` <0.35 was DEFERRED (the art pipeline
  decodes only our own committed art; a bump means regenerating and re-gating all 29 assets),
  and `extract-zip` was ACCEPTED WITH NO ACTION (puppeteer's browser-download path, never
  taken; no patch existed). The `sharp` bump was then TAKEN at exactly the cost the deferral
  named, measured: 73 of 90 image files moved in pixels by resampling jitter, invisible, every
  measured manifest field identical, the outputs regenerated and `--verify` green again
  (`docs/SECURITY_NOTES.md`, "Rulings"). `extract-zip` left the lockfile with puppeteer-core
  25 (#67). Four `fast-uri` advisories were cleared by a `pnpm` override on 4 September. The
  clean state is a fact about today's lockfile, not a property; the re-check rule below
  stands. *It lapsed on 30 September 2026*, when seven alerts on build tools arrived overnight
  (`brace-expansion`, `fast-uri`), and was restored the same day by two pins and a Dependabot
  bump, none of it in a process that listens (`docs/SECURITY_NOTES.md`). *It lapsed again on
  1 October 2026:* one low advisory, `serialize-javascript` through the service worker's build
  tools, in no process that listens, seen while the look prototype's libraries were installed and
  not caused by them; recorded in `docs/SECURITY_NOTES.md`, and **cleared on 2 October 2026** by a
  pin, on his word, so `pnpm audit` is clean again. *It is not clean since 25 November 2026:* two moderate
  advisories, `glob` 11 and `minimatch` 10, both under `workbox-build` at build time, are accepted
  because its latest release still asks for `glob` 11; seven others were cleared that day
  (`docs/SECURITY_NOTES.md`). *On 4 December 2026 it said 26, one of them in the relay:* `ws`,
  pinned to 8.23.1 and **deployed to the server the same day**; the others, 26 with one more for
  `cross-spawn` that arrived that day, were in one-shot tools, and **the sweep was made the same
  day** under the toolchain battery: Dependabot's five updates and three pins, 26 to 22. The 22
  are accepted, each with what ends it: `tar`'s nineteen under Capacitor's CLI, which asks for
  `tar` 7, and `glob` and `minimatch` under `workbox-build` (`docs/SECURITY_NOTES.md`, "the
  sweep"). **Clean again on 22 December 2026, on his word ("let's address all 29"):** all 29
  of GitHub's alerts cleared, none accepted. Capacitor's CLI to 8.7.1, which asks for `tar` 8 (the
  app's own Capacitor stays 8.5.3); pins for `semver` and `minimatch` 11 inside range; and two
  pins outside their consumers' ranges, `glob` 14 under `workbox-build` and `plist` 5 under the
  CLI, each checked (`docs/SECURITY_NOTES.md`, "every alert cleared"). GitHub's alerts had
  none for `ws`: `pnpm audit` is to be run as well as read there. **The old acceptance sentence — "this
  repository never starts a long-running server" — is FALSE** since the Vite dev server (P2.2)
  and `vite preview --host` (the S25 checks); the property that replaces it is *no open advisory
  is in a process that listens; every open advisory is in a one-shot tool the maintainer runs on
  inputs the maintainer chose*. That is weaker and true, and it must be re-checked whenever a
  listening process gains a dependency or vite itself gets an advisory.

  *Corrected 4 September 2026.* This block previously said **"Nothing remains accepted:
  `pnpm audit` is clean"** — true on 19 August, false by the time GitHub showed seven high
  alerts on `main`, and in the file every session reads first. The esbuild clearance it
  described (pin to ^0.28, `build:single` rebuilt and **played** through a full turn) still
  stands as the record of how a bump is verified here.

  **The battery for any future runner or toolchain move, in full — learned the once-hard way
  when the P2.2 upgrade ran the coverage TESTS but not the coverage GATE, and the gate was where
  the provider change was hiding:** `pnpm verify` · `pnpm ci:selftest` reading every control's
  own line, not the exit code · `pnpm test:manifest-controls` · `rm -rf coverage && pnpm
  coverage:all && pnpm coverage:gate` · two forced concurrent runs (`pnpm turbo run test
  --force`), because turbo cancels queued tasks on first failure and a single red suite is a
  lower bound, not a census. *2 October 2026:* run for the `serialize-javascript` pin, it found
  four defects in the checks and none in the pin (`docs/FINDINGS.md` #120, #122 to #124). **Every
  push runs only `ci:selftest:inert`; the full self-test runs here and, since that day by ruling,
  every night** (`.github/workflows/selftest.yml`). And **read both nightly runs**
  (`gh run list --workflow Nightly`, `gh run list --workflow Self-test`): its 10,000-game tier had been red or cancelled
  on 11 of 16 nights, unread.

- **Stale builds: REMOVED, 2 October 2026.** `tools/legacy/stale/` held `index.html` and
  `spectator.html`, built on 20 July before the Brain fix; they contained `branch:4` and
  contradicted the rules. Shantanu ruled them removed with the rest of what is no longer needed
  (`docs/LOOK_PLAN.md` §18), lifting "never edit `tools/legacy`" for that folder alone. They are
  in the repository's history, last at commit `f302f79`. `tools/legacy/spec_test.js` read one of them
  and has not run since they were set aside in Phase 1; it still cannot, and is left as it is.

## Balance targets

**There is no win-rate target, and CI must not gate on one.** A bot win rate pinned at 0.0%
cannot fall, so it is incapable of failing usefully. Human play is the only source of truth
about difficulty, and by that measure the game is already well balanced (see Known issues).

Task E instead establishes a **continuous metric panel that detects ENGINE CHANGE, not
difficulty** — `avgTurnsSurvived`, `trunkKillPct`, `avgAntibodiesMade`, `avgOrgansDamaged`.
Measured bands live in `tests/balance/bands.json`; the rule is:

> Compare the **mean of one arm** of 20 × 100 games against the band. **FAIL when two or more
> metrics are past ±3 sd(arm), OR when any one is past ±6 sd(arm).** `sd(arm)` is **measured
> from 24 independent arms** — never recomputed as `sd(batch)/√batches` — and is **never allowed
> below `sd(one game)/√gamesPerArm`**, the analytic floor a mean of that many independent games
> cannot go under. `trunkKillPct` is a ratio of sums, not a mean of a per-game value, so it has
> no floor and keeps its measured sd.

*Corrected 18 Aug 2026, at Task F0.* This said **8** independent arms, and said nothing about a
floor. Both mattered: the 8-arm bands sat at **0.72× their analytic floor** on Normal, so every σ
the panel printed was inflated by ~28% and an *unchanged* engine came back at 2.6σ and 2.7σ against
a two-past-3σ rule. Widening to 24 arms helped and was not enough — more arms sharpens an estimate
but cannot reveal spread the sample never contained. **A measured `sd(arm)` below its floor is
proof the calibration under-sampled**, and it is now checked on every calibration
(`tests/balance/README.md`, "The calibration sanity check"). Applying the floor costs no detection
at the shipped arm shape, measured. Full record: `docs/FINDINGS.md` #35.

*Corrected 12 Aug 2026, at Task E2.* This previously said "failing the build only when two or
more breach ±3 sd together", quoting `docs/FINDINGS.md` § "Task E metrics". Built exactly as
written, that gate detected **neither an Action Point removed from every turn nor the Brain
losing half its integrity**. All three parts — the band, how its width is obtained, and the
failure rule — were corrected by measurement. Full record: `docs/FINDINGS.md` #34, and #33 for
the seed-independence defect found alongside it.

**The panel does not fail on brain `branch:3 → 4`, and this is pinned as a demonstrated blind
spot** rather than left in prose (`tests/balance/src/metrics-control.test.ts`). It is not blind
to it either — that change moves one metric by 3.2σ — so the accurate statement is the
gate-level one. `docs/FINDINGS.md` #34.4 corrects #17's wording accordingly.

Any win rate that is reported is always **"win rate under the reference bot, vN, at N games
per difficulty"** — never "the win rate". The bot cannot measure difficulty and we do not
pretend otherwise, least of all to funders.

If a measurement ever suggests poor game design, that is a design conversation with Shantanu
and Kartik — it is NOT fixed by adjusting knobs until a number looks familiar. Report what you
measure.
