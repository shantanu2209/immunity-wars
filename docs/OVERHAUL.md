# The overhaul: what each step holds

**The goal:** a game that stands beside the best strategy games on phones.

Agreed by Shantanu on 26 December 2026 from three reviews of the game: Codex's (**C** below),
Antigravity's (**A**) and Claude's (**L**). His rulings, in his words, are in
[`LOOK_PLAN.md`](LOOK_PLAN.md) §90. What waits for after all of this, and what was turned down, is in
[`LATER.md`](LATER.md).

**How it is worked.** Antigravity carries out each step the way it sees fit: what is written below is
what each step is for, not how to do it. If a rule of the project ([`CLAUDE.md`](../CLAUDE.md)) stands
in the way of a better game, it stops there and reports, with reasons; it does not break it. **Nothing
is merged or deployed before Claude has reviewed it.** Everything goes to UAT first, and Shantanu
decides there.

## Ruled, and not to be worked out again

- **Landscape, one layout, on every device,** with germs going from left to right.
- **The app's board owes nothing to the printed one.** Which places connect, and by how many steps,
  is the game, and stays.
- **The cells may be anything:** not circles, not one shape, perhaps not one size, each told from the
  others at a glance and showing what it does. Game symbols may be part of the cell. An equal tap
  area lets the drawings differ freely. He picks from sketches before anything is modelled.
- **Germs may have sharper outlines or a dark base,** though today's kit keeps hard edges for toxins
  and venom, and bases for your own cells.
- **Coral is only for harm.** The kit gains colours where it needs them.
- **Where two ways are in doubt, both are tried** and he picks by playing.
- **One free body for everyone:** 16 organs and 6 ways in.

## Measured, for whoever builds it

- His phone, the Galaxy S25, sideways: the app has 697 by 330 px with the phone's bars showing and
  780 by 360 without; Chrome 697 by 274, or 780 by 360 in full screen, which one tap can open and
  turn sideways. An open keyboard leaves about 70 px in Chrome. An iPhone is not tested.
- Today's full-body board, on a screen of 844 by 390, is 172 px wide and your cells are 10.
- Usually 1 or 2 organs are busy, and 4 or fewer on nine turns in ten. All 22 places can be.
- A colour reads against its ground at 3:1: a deep cobalt NK Cell measured 1.5 to 2.5 on today's
  base, and a brighter violet about 4.
- The old report tool is `captureSolo` in `tools/legacy/ImmunityWars-SinglePlayer.html`. The
  library's "?" comes from `buildIndex` in `LibraryScreen.tsx`, which gives a toxin its parent's kind.
- The 0 Action Points: Codex saw it on the new cards; Claude saw 6 on the lesson's first turn and on a
  normal game's first two.

## Step 1: small and ready

- The report tool, on UAT only (Shantanu): a tester says what went wrong and saves one file, and a
  developer opens it and stands in the same game. The note, the last 20 actions, the state, the
  screen and the build.
- The library's 261 new diseases, free to read, marked where today's game does not deal them, and
  easy to search among 368.
- The toxin "?", the shared icons, the gear, what the floating Close covers, scrollbars and page
  bounce (A, L). Names that tell the gut's way in from the gut (C). The 0 Action Points on the new
  cards (C). Saying that End turn wins when the last germ is gone (C).
- Two switches, sound and vibration (C).

## Step 2: three boards, and the cells as sketches

- A small fixed map with the chosen lane large (C); the round board used that way (C); all 22 lanes,
  large when busy (L, from Shantanu's idea). Each played with the real engine, with a way to change
  between them. Codex's sizes (48 px for the top bar, 68 for the cells) and sizes fitted to the S25.
- New cards on their own screen, or on the board with a full card for a new disease or a crisis (C).
- Germs as now, or with sharper outlines or a dark base (C). Coral only for harm (C).
- Drag a cell to move it, as well as tapping (A).
- The cells in three directions or more: shapes that are not all circles, perhaps sizes, symbols
  that say what each does (Shantanu, C, A, L). The NK Cell a brighter violet, or any colour that reads.

## Step 3: the play screen, on the board he picks

**The board.** Places never move under a finger. Each looks quiet, occupied, urgent or chosen, and
pulses once on turning urgent. The chosen lane ends at a picture of its organ; the bloodstream is a
stop of its own; a path branches only once its organ is known; germs that begin inside the body
appear where they begin; lymph shortcuts are labelled; steps are dots; the Blood way in does not look
like the bloodstream. Other dangers stay in sight, listed in order when many. A place can be pinned,
and the view put back (all C). Hold a place to see its name (A). Less zooming in ordinary moves, and
a steady camera to choose (A, C).

**What comes next.** For every germ: what will move, what could hit, what will fail if nothing is
done, and whether a defender can stop it. Tapping a warning shows what counters it. Certain things
first, careful words for the rest, never a hidden germ or a future roll (C, A, L).

**Fewer taps.** Begin from the cell or the germ; cost and stock shown first; "Free" said even at 0
Action Points. Make and use an antibody in 3 taps where it is 6; a resident's walk and meal in 2
where it is 4; an antivenom order in 2 where it is 4; a new game in 2 where it is 3. What takes one tap stays at one.
A queued path stops if anything changes. No button that solves the turn (C).

**The cells in reach.** All seven always there, in fixed places, with a short name, where each is, and
its return when spent. Residents by organ (C, A, L).

**The turn.** End turn in one place, quiet while useful actions remain; a warning only for a whole
turn unspent in danger; never ending by itself. Undo for moves, saying why when it cannot. A sign
during the half second when a press is ignored (C, A). Greyed buttons say why, such as "Move closer"
(A). "Spend 2 AP", not "+2 AP" (C).

**Playing together.** Whose cell is whose, and "You: 2 AP" (C).

**The extra rules** (lymph nodes that swell, the body's own flora, infections that arrive unseen,
conditions picked up in play): all at once against added from Easy to Hard, both tried, by the bots
and then on UAT.

## Step 4: the first battle, finished completely

- **Play your first rescue** (C): one bacterium, coated, met by standing one step ahead of it; then a
  second like it with no light, and a hint if stuck; then a resident, a hidden germ, and memory. The
  seven chapters stay as practice, listed by need.
- Three pictures in place of the opening's text (A).
- The cells he picks, in three sizes of art: a full one for cards, a bold one for play, a symbol for
  small sizes (C). Each action looks like its cell's job: arms that fold, a Y that locks on, a net
  that spans the group, a range, a bonus, a die, a cost to the organ (C).
- Movement: press, travel, and something left behind (C). Breathing cells, flying cards, dice, a glow
  on an organ in danger, short pauses and a small shake on big hits, a few words such as "Coated!"
  (A). All still when less motion is asked for. Common moves quick, new ones slower; the last spread
  played again; two speeds (C).
- Sound, still made in code: its own for selecting, the net, damage, memory and winning; the win no
  longer opens as End turn does; heard on a phone's small speaker (C). A quiet background, off until
  turned on (A).
- **An ending that says what happened** (C): the goal always in sight, arrivals left and then germs
  left; the win celebrated on the board; what caused a loss and its last approach, never an invented
  way out. Personal bests (A). The log and the table of difficulties behind links. *Stars need a rule
  for earning them: put to Shantanu first.*
- One signature scene, a cell catching a germ, on the title, in play and on winning; a player who
  comes back sees their own last game; a deep matte board; one main action at a time (C).

## Step 5: everything else

- Every other screen in landscape: one scrolling area, readable at the largest text, every language;
  the menus mirrored in Arabic and Urdu and the map not (C). A List view in sight for whoever cannot
  tap the board well; the keyboard, long languages, a real screen reader (C).
- Play, Learn and Reference apart. Easy chosen first. The newborn, the weakened body and outbreaks
  under Scenarios. A new disease's name, place and one useful rule, which can be pinned (C). Three
  facts on each difficulty (A).
- Together: ready-made messages such as "I can coat" and "Help here", a suggested share of the points
  that can be changed, a catch-up after a lost connection, and a rescue made together in the result
  (C, A). A QR code to join (A).
- After step 4, when there is room: a picture of a win to share, the body's figure in clay, and a new
  app icon (A).

## Step 6: one body for everyone

- The sixteen organs for everyone, free, on the web, the relay and Android the same day, after the
  bots have checked the balance. Saves and rooms from before are thought through first.
- New store pictures and trailer (A). The Android build also gets its opening screen, share button,
  request for a rating and smaller size, unless a store update comes sooner (A).

## Step 7: reasons to come back

- Three short rescues (C), which take in the five-turn quick game (A). A daily game (A). A collection
  of diseases beaten, with a stamp for the first win over each (A) and which defences did it (C). The
  same start played again (C). More outbreaks. No upgrades, daily penalties, accounts or tracking.

## Through all of it

- React, Capacitor and the clay pictures stay; paths are drawn as light vector graphics; another
  drawing layer only if a measurement asks for one (C, L).
- **Codex's checks, used by whoever plays:** the endangered place found within five seconds of
  looking; a second attack stopped without help; the right thing tapped 95 times in 100, with no turn
  ended by accident; the same deals timed on each board; what decided a game told before the log is
  opened. More people and a slower phone are welcome and hold nothing up.
