/**
 * The Play surface — THE COMPONENT BOTH SHELLS MOUNT (docs/APP_FLOW.md ruling 6).
 *
 * The app shell mounts it inside the screen machine with its top row (the turn line and Menu);
 * the dev shell mounts it with its own instrumented controls, the checks panel and the skip
 * toggle. Neither shell has a Draw button: this screen sends the draw itself (`autoDraw.ts`), and
 * the turn's next step is the dock's (docs/for-P2.7.md §12, ruled 13 September 2026).
 * Ported from the P2.2 dev shell; the burst machinery keeps its exact shape:
 *
 * - The subscribe listener only queues; the animation loop drains at the RULED pacing
 *   (Shantanu, 30 Aug 2026): 900ms standard / 1400ms dice, with tap-anywhere-to-advance.
 *   For a newcomer the frame headline is information, not confirmation — the tap is what
 *   makes the exact numbers low-stakes. None of the P2.3 budget rows depend on the
 *   inter-frame delay, so nothing was re-run (for-P2.5.md).
 * - ⚠️ Burst frames render under `flushSync`, and that is INSTRUMENTATION, not style
 *   (FINDINGS #48): the busy-time channel's definition depends on it. Do not refactor away.
 * - The tail assertion (burst-tail-authoritative) runs in BOTH shells and reports through
 *   `onCheck` — cheap, and the invariant matters everywhere.
 * - Input is disabled during a burst; control enablement reads only the authoritative view.
 */
import { residentSeat, type Seat } from '@immunity-wars/protocol';
import type { Lesson } from '@immunity-wars/content';
import type { SessionView, ViewState } from '@immunity-wars/session';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import type { BoardTap, BoardTarget, InspectInfo } from '../board/Board';
import { inspectInfoForCell, inspectInfoForInvader, inspectInfoForResident } from '../board/Board';
import { ClayBoard } from '../board/ClayBoard';
import { engineText } from '../engineText';
import {
  CLONE_TARGET,
  MOVE_LIKE,
  bodyOffers,
  diseaseLabel,
  dockRows,
  offeredActions,
  produceFor,
  produceOffers,
  type BoardOffer,
  type DockRow,
  type Offered,
} from './offered';
import { shouldDraw } from './autoDraw';
import { apShownFor, willEndTurnWin } from './turnCues';
import { EffectsStrip } from '../panels/EffectsStrip';
import { apTermLines, effectBanner, effectChips, logLinesOf, turnLine, turnShort } from './effects';
import { PieceStrip, type PieceChip } from '../panels/PieceStrip';
import { buildNodeModel } from '../board/Board';
import { BodyPanel, type BodyPanelData } from '../panels/BodyPanel';
import { OutbreakPanel } from '../panels/OutbreakPanel';
import { LogPanel } from '../panels/LogPanel';
import { GRACE_CLEAR, ORGANS } from '@immunity-wars/content';
import { kitAudio } from '../kit/sound';
import { COLOUR } from '../kit/tokens';

import { DialogHost, useDialogQueue } from '../dialogs/DialogQueue';
import { FLOAT_RESERVE, useNavLayer, useNavState } from '../nav/NavHost';
import { GoalBody } from '../dialogs/GoalBody';
import { revealCrisis, type RevealArrival, type RevealCrisis } from '../dialogs/RevealBody';
import { t } from '../i18n';
import { AntibodyPanel, type FamilyDetail, type FamilyRow } from '../panels/AntibodyPanel';
import { ApTerms } from '../panels/ApTerms';
import { TargetList } from '../panels/DockSheet';
import { Drawer, type DrawerKind } from '../panels/Drawer';
import { TutorChat, useTutor } from '../tutor/Tutor';
import { SAY, TONE, pieceArt } from '../panels/onCard';
import { ArrivalsGrid, ArrivalsNotes } from './Arrivals';
import { beatsToPlay, spreadStory, type StoryLine } from './spreadStory';
import {
  ActionsView,
  AdvanceButton,
  MiddleCard,
  PlayArea,
  SlotClose,
  SpreadView,
  TabRow,
  Toast,
  PlayCorners,
  TopBar,
  type MiddleTab,
} from './Frame';
import { InspectSheet } from '../panels/InspectSheet';
import { PathogenCard, type PathogenCardSubject } from '../panels/PathogenCard';
import { CellCard, type CellCardSubject } from '../panels/CellCard';
import { unavailableText } from '../panels/InspectSheet';
import { AllocationBlock, PathogenList, PlanningScreen, spentCellsLine } from './PlanningScreen';
import { planningModel } from './planning';
import { invaderNowLine } from '../panels/invaderNow';
import { cellDisplayName, residentDisplayName } from '../names';
import { TableView } from '../panels/TableView';
import {
  GUIDE_START,
  afterAccepted,
  afterTold,
  chapterOf,
  guideBeat,
  holdsTheDraw,
  stepCount,
  type GuidePos,
  type GuideStage,
} from '../guide/model';
import { Spotlight } from '../guide/Spotlight';
import { TableMessages, sayText, type TableLine } from '../panels/TableMessages';
import { refusalText } from '../together/model';
import { Announcer } from './Announcer';
import { BoardList } from './BoardList';
import { createFrameStore, useFrame, type FrameStore } from './frameStore';
import { ViewQueue, type QueuedFrame } from './viewQueue';
import {
  addPoint,
  allocationActions,
  budgetsOf,
  drawersFor,
  perspectiveOf,
  removePoint,
  seenBy,
  tableChanges,
  tableSummary,
  type Budgets,
  type Draft,
  type Table,
} from './table';

// Spread pacing — RULED 30 Aug 2026 (for-P2.5.md). Dice frames carry two facts (the roll and
// its outcome), so they hold longer. A tap anywhere advances immediately.
/** "Step 3 of 9": which card of its chapter the guide's card is, or nothing if it is not counted. */
const stepText = (lesson: Lesson, beatId: string): string => {
  const c = stepCount(lesson, beatId);
  return c ? t('guide.count', c) : '';
};

const FRAME_MS = 900;
const DICE_FRAME_MS = 1400;

/**
 * BLOCK E — the organs travel from their anatomical positions to their radial ones when the
 * player taps "Command your cells" (item 12, step 5; built to be measured, cut if the
 * measurement says so). A FLIP flight: the figure's organ icons' screen rectangles are read at
 * the tap, and once the board has committed, seven ghost <img>s are placed at those rectangles
 * and animated — transform only, so the compositor moves them — onto the board's icons, which
 * stay hidden until the ghosts land. The main-thread cost is the rectangle reads and the seven
 * `animate()` calls; the flight itself costs the main thread nothing. Reported through
 * `onTransition` (the dev shell records it into `__iwMetrics.transitions`), measured from the
 * TAP, so the number is the whole command tap's work with the flight included — comparable
 * against the same tap under reduced motion, where the flight is skipped.
 */
const FLIGHT_MS = 450;
const FLIGHT_CSS = '[data-flight] [data-organ-icon]{opacity:0}';
/** The organs that fly: the content pack's keys, the only strings that reach a ghost's src. */
const FLIGHT_ORGANS: readonly string[] = Object.keys(ORGANS);

/** What PlayScreen needs from a session — structural, so RelaySession fits it too. */
export interface PlaySessionLike {
  getView(): SessionView;
  sendAction(action: Record<string, unknown>): Promise<{ ok: boolean; error?: string }>;
  setSelection(selection: {
    cell: string | null;
    family: string | null;
    resident: string | null;
  }): void;
  subscribe(
    listener: (
      ev:
        | { kind: 'view'; view: SessionView }
        | { kind: 'burst'; frames: readonly { view: ViewState; label: string; dice?: unknown }[] }
        // The third arm (8 September 2026). This screen ignores it: the notice is the shell's to
        // show, because it outlives any one screen. Listed so the union stays assignable.
        | { kind: 'notice'; notice: string },
    ) => void,
  ): () => void;
}

export interface PlayControlsCtx {
  game: ViewState;
  phase: string;
  playing: boolean;
  /**
   * The planning screen is showing (item 12): after the draw, before command. Its own bottom
   * button begins command, so a shell may hide its duplicate; the dev shell keeps every
   * button, because tools/perf/measure.ts drives it by button text.
   */
  planning: boolean;
  lastError: string | null;
  frameInfo: { n: number; of: number; label: string } | null;
  send: (action: Record<string, unknown>) => void;
}

export function PlayScreen({
  session,
  guide = null,
  skipBursts = false,
  onCheck,
  onFrame,
  onTap,
  onTransition,
  onGameEnd,
  renderControls,
  table = null,
  onAssignSeat = null,
  tableRefusal = null,
  tableSaid = [],
  onSay = null,
  story = null,
}: {
  session: PlaySessionLike;
  /**
   * A REAL OUTBREAK's story (section 86): who the body is, said on turn 1's card, and what happened
   * in the real outbreak on the turns it happens, each said once, as the turn begins.
   */
  story?: { opening: string; onTurn: Readonly<Record<number, string>> } | null;
  /**
   * THE GUIDED GAME (stage L6, `guide/model.ts`): the lesson this game is, or null for every
   * other game. The screen leads the player through it one lit control at a time, and tells the
   * shell when it is over: finished and played on, finished and not played on (`declined`), left
   * by the player, or parted from by the game. The shell
   * made the game for the lesson and ends its rails; this screen holds neither.
   */
  guide?: {
    lesson: Lesson;
    onEnd: (how: 'finished' | 'declined' | 'left' | 'parted') => void;
    /**
     * Where the player begins (step 3, `docs/LOOK_PLAN.md` §28): the lesson's start, or the start of
     * a chapter they are coming back to, which the shell has already played the game to.
     */
    start?: GuidePos;
    /** A chapter is done: `n` chapters are, and the shell keeps that for the player's return. */
    onChapter?: (n: number) => void;
  } | null;
  /** The captain hands a waiting piece to a present member, by public id (P3.7 piece C). */
  onAssignSeat?: ((seat: Seat, to: number) => void) | null;
  /** The room's last refusal of something done at the table (a handover), said in the toast. */
  tableRefusal?: { code: string; detail?: string } | null;
  /**
   * THE TABLE'S FIXED MESSAGES said so far this game, oldest first (protocol v3), kept by the shell
   * so a reconnect does not lose them, and sending one. Empty and null alone.
   */
  tableSaid?: readonly { at: number; from: number; message: string }[];
  onSay?: ((message: string) => void) | null;
  /**
   * A GAME PLAYED TOGETHER (P3.7 piece B): the room as the relay last described it, and which member
   * this device is. Null alone. The screen reads from it whose Action Points, whose pieces, who is
   * captain and what to call people (`table.ts`); nothing about the rules.
   */
  table?: Table | null;
  /** Ignore bursts, render authoritative views only — the reconnection rehearsal. */
  skipBursts?: boolean;
  /** Tail-assertion and skip reports; both shells receive them, the dev shell displays them. */
  onCheck?: (line: string) => void;
  /** Per-redraw instrumentation hook (the dev shell wires metrics.ts here). */
  onFrame?: (start: number, busy: number, label: string, dice: boolean) => void;
  /** Tap instrumentation hook. */
  onTap?: (from: number, cell: string) => void;
  /** Block e instrumentation: the command tap's main-thread work with the flight prepared, and
   *  how many organs flew (0 when the flight was skipped). */
  onTransition?: (from: number, busyMs: number, organs: number) => void;
  /** Fired once when the authoritative view first shows a finished game. */
  onGameEnd?: (finalView: ViewState) => void;
  /** The shell's turn controls (player buttons, or the dev shell's instrumented ones). */
  renderControls: (ctx: PlayControlsCtx) => ReactNode;
}): ReactElement {
  const [authView, setAuthView] = useState<SessionView>(() => session.getView());
  const p = perspectiveOf(table);
  const pRef = useRef(p);
  pRef.current = p;
  // THE FRAME IS NOT REACT STATE HERE (the full-UI re-measure, 6 September 2026): it lives in
  // an external store that only the board, the narration, the log and the shell's controls
  // subscribe to, so a spread's frames do not re-render the panels — see `frameStore.ts`.
  // What IS state is whether a burst is playing, which changes twice per burst.
  const [playing, setPlaying] = useState(false);
  const frameStore = useRef<FrameStore>(createFrameStore()).current;
  const [lastError, setLastError] = useState<string | null>(null);
  const [inspect, setInspect] = useState<InspectInfo | null>(null);
  // THE PATHOGEN CARD — a layer above the sheet and the dialogs, opened from either.
  const [card, setCard] = useState<PathogenCardSubject | null>(null);
  // THE CELL CARD (item 12, block c) — the same layer, opened from the planning screen.
  const [cellCard, setCellCard] = useState<CellCardSubject | null>(null);
  // THE LAYERS ON THE NAVIGATION STACK (docs/for-P2.7.md §9, rulings 8 and 9). Each registers
  // while it shows, in the order it opened, so the one floating close and the back gesture reach
  // the top one: a card opened from the inspect sheet closes back to the sheet.
  // THE MIDDLE'S VIEWS CLOSE IN THE SLOT (stage L4; `LayerClose` in nav/stack.ts): the close is
  // drawn where the stage's one button is, beside the three tiles, so it never covers them.
  useNavLayer('inspect', inspect !== null, () => setInspect(null), 'slot');
  useNavLayer('pathogen-card', card !== null, () => setCard(null));
  useNavLayer('cell-card', cellCard !== null, () => setCellCard(null));
  // THE MIDDLE'S VIEWS (piece 5 of the play screen, docs/for-P2.7.md §19): a row's several targets,
  // the AP terms, everything in force, a tapped node, and the Cells, Antibodies and Body views all
  // open in the middle below the play area, one at a time, each one level on the stack, so the
  // floating close and the back gesture return to the actions. Messages open full height over it.
  const [targetsFor, setTargetsFor] = useState<DockRow | null>(null);
  const [apSheet, setApSheet] = useState(false);
  const [effectsOpen, setEffectsOpen] = useState(false);
  useNavLayer('dock-targets', targetsFor !== null, () => setTargetsFor(null), 'slot');
  useNavLayer('ap-terms', apSheet, () => setApSheet(false), 'slot');
  useNavLayer('effects', effectsOpen, () => setEffectsOpen(false), 'slot');
  const [drawer, setDrawer] = useState<DrawerKind | null>(null);
  // Two layers for the one piece of state: the messages and the table are drawn over the whole
  // screen, and their close floats over them; the Cells, Antibodies and Body views open in the
  // middle, and theirs is in the slot.
  const overAll = drawer === 'log' || drawer === 'table';
  useNavLayer('drawer', overAll, () => setDrawer(null));
  useNavLayer('middle-view', drawer !== null && !overAll, () => setDrawer(null), 'slot');
  // PLANNING'S FILTER: a tap on a place on the figure lists that place's pathogens; a tap anywhere
  // else on the body lists them all (§19).
  const [planFocus, setPlanFocus] = useState<string | null>(null);
  /** Closes whatever view the middle shows, before another opens or the board is tapped. */
  const closeMiddle = (): void => {
    setDrawer((d) => (d === 'log' || d === 'table' ? d : null));
    setApSheet(false);
    setTargetsFor(null);
    setEffectsOpen(false);
    setInspect(null);
  };
  // Whether the floating close is showing (the advance button hides under it, §12 ruling 1) and
  // whether anything is open over the game (the draw waits for the player to come back).
  const navState = useNavState();
  // THE TOAST: a greyed button's reason, said over the play area and gone (refusals ride it too).
  const [said, setSaid] = useState<string | null>(null);

  // THE ARRIVALS STAGE (piece 6, §20): this draw's cards, the turn's event, and what the spread
  // did, shown as a stage of the frame rather than a dialog over it. Null when no draw is waiting
  // to be looked at.
  const [arrivals, setArrivals] = useState<{
    list: RevealArrival[];
    crisis: RevealCrisis | null;
  } | null>(null);
  // WHAT THE SPREAD DID, AND WHY (step 3, `spreadStory.ts`), kept so it can be read at rest on that
  // stage: the beats that changed the body, each with the rule that made it happen.
  const spreadLinesRef = useRef<StoryLine[]>([]);
  const [spreadLines, setSpreadLines] = useState<StoryLine[]>([]);
  /** The game as it stood before the spread a burst is of: the last view the session sent. */
  const lastGameRef = useRef<Readonly<Record<string, unknown>>>(session.getView().game);

  const skipRef = useRef(skipBursts);
  skipRef.current = skipBursts;
  // THE FRAMES AND THE VIEWS THAT ARRIVE WHILE THEY PLAY, in order (`viewQueue.ts`, FINDINGS #89):
  // played together, other players go on acting while this device animates a spread.
  const queue = useRef(new ViewQueue()).current;
  const burstSizeRef = useRef(0);
  const playingRef = useRef(false);
  const lastFrameRef = useRef<QueuedFrame | null>(null);
  const endedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const playNextRef = useRef<(() => void) | null>(null);

  const onCheckRef = useRef(onCheck);
  onCheckRef.current = onCheck;
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const onGameEndRef = useRef(onGameEnd);
  onGameEndRef.current = onGameEnd;
  const onTransitionRef = useRef(onTransition);
  onTransitionRef.current = onTransition;
  const rootRef = useRef<HTMLDivElement | null>(null);
  /** The flight in waiting: the figure's organ rectangles, read at the command tap. */
  const flightRef = useRef<{ from: Map<string, DOMRect>; start: number } | null>(null);

  useEffect(() => {
    // THE TAIL ASSERTION — burst-tail-authoritative, checked by every real consumer. Each spread's
    // last frame against the view THAT spread ended in, checked once the frame has had its time on
    // screen, by which point its view has arrived (the two are sent together).
    const checkTail = (last: QueuedFrame | null): void => {
      if (!last?.tail) return;
      const ok = JSON.stringify(last.view) === JSON.stringify(last.tail.view);
      const line = ok
        ? `tail === authoritative view: PASS (${String(last.tail.size)} frames)`
        : 'tail !== authoritative view: FAIL — the burst is NOT safely skippable';
      onCheckRef.current?.(line);
      if (!ok) console.error(`[burst] ${line}`);
    };
    const playNext = (): void => {
      checkTail(lastFrameRef.current);
      const f = queue.nextFrame();
      if (!f) {
        playingRef.current = false;
        timerRef.current = null;
        lastFrameRef.current = null;
        frameStore.set(null);
        // The first view waiting is shown with the frames' end, so the board never steps back to
        // before the spread; any after it follow one at a time (the effect below).
        const next = queue.nextView();
        if (next) setAuthView(next);
        setPlaying(false);
        // THE LAST FRAME IS THE NEW TURN ARRIVING, not something that happened in the spread
        // (§21 E): `spreadStory` leaves each burst's last beat out of the summary.
        setSpreadLines(spreadLinesRef.current);
        spreadLinesRef.current = [];
        return;
      }
      lastFrameRef.current = f;
      const n = burstSizeRef.current - queue.framesLeft;
      // Per-redraw main-thread work (§4 row 2). flushSync is instrumentation — FINDINGS #48.
      const frameStart = performance.now();
      flushSync(() => {
        frameStore.set({ view: f.view, label: f.label, n, of: burstSizeRef.current, dice: f.dice });
      });
      onFrameRef.current?.(frameStart, performance.now() - frameStart, f.label, Boolean(f.dice));
      timerRef.current = window.setTimeout(playNext, f.dice ? DICE_FRAME_MS : FRAME_MS);
    };
    playNextRef.current = playNext;

    const unsubscribe = session.subscribe((ev) => {
      if (ev.kind === 'burst') {
        const before = lastGameRef.current;
        const story = spreadStory(before, ev.frames);
        if (skipRef.current) {
          setSpreadLines(story);
          onCheckRef.current?.(
            `burst skipped (${ev.frames.length} frames) — rendering authoritative views only`,
          );
          return;
        }
        spreadLinesRef.current.push(...story);
        // Only the beats that did something are played: one that changed nothing and rolled
        // nothing would put its name over a board where nothing happened (FINDINGS #130).
        queue.burst(beatsToPlay(before, ev.frames));
        burstSizeRef.current = queue.framesLeft;
        if (!playingRef.current) {
          playingRef.current = true;
          setPlaying(true);
          playNext();
        }
      } else if (ev.kind === 'view') {
        lastGameRef.current = ev.view.game;
        if (queue.view(ev.view, playingRef.current)) setAuthView(ev.view);
      }
      // `notice` falls through deliberately: it is the shell's, not this screen's.
    });
    return (): void => {
      unsubscribe();
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, [session]);

  // EVERY VIEW IS SHOWN, one at a time and in order, once the frames are done, so each moment the
  // screen watches for (a card drawn, a turn begun) is seen as it happened (FINDINGS #89).
  useEffect(() => {
    if (playingRef.current) return;
    const next = queue.nextView();
    if (next) setAuthView(next);
  }, [authView, playing]);

  /** Tap-anywhere during a burst: advance one frame now instead of waiting out the timer. */
  const advanceFrame = (): void => {
    if (!playingRef.current || timerRef.current === null) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    playNextRef.current?.();
  };

  // Game end: detected on the authoritative view, after any burst has drained.
  useEffect(() => {
    const g = authView.game;
    if (!endedRef.current && (g['won'] === true || Boolean(g['lost']))) {
      endedRef.current = true;
      // The game's last sound: the body is clear, or it has fallen.
      kitAudio.answer(g['won'] === true ? 'win' : 'loss');
      onGameEndRef.current?.(g);
    }
  }, [authView]);

  // THE CARD REVEAL — the dialog queue's first client (docs/APP_FLOW.md ruling 5).
  //
  // Detected as a TRANSITION on the authoritative view (drawn: null → card), never as state:
  // the first view on mount only sets the baseline, so a game resumed mid-turn does not
  // re-announce a draw the player already saw. Arrivals are diffed by invader id because
  // `drawn` carries only the first card and `drawnList` is one of the 13 state-only keys the
  // view drops. A `__sentinel` drawn (mop-up / every slot capped) announces nothing.
  // NOTHING RAISES A DIALOG IN PLAY since the goal moved onto turn 1's card (piece 3, §37). The
  // queue and its host stay: a dialog is still a layer the guide, the draw and a screen reader know.
  const dialogs = useDialogQueue();
  // A dialog is on the stack too, without the floating close: it is answered by its own button,
  // and the back gesture answers it the same way (APP_FLOW ruling 1: the dialog goes first).
  useNavLayer(
    `dialog:${dialogs.current?.id ?? ''}`,
    dialogs.current !== null,
    dialogs.dismiss,
    false,
  );
  const prevGameRef = useRef<ViewState | null>(null);
  // WHAT HAPPENED IN THE REAL OUTBREAK this turn, said once as the turn begins (section 86). A
  // dialog, because a turn may bring no new card, and then there is no stage of new cards to say it on.
  const storyRef = useRef(story);
  storyRef.current = story;
  useEffect(() => {
    const said = storyRef.current?.onTurn[Number(authView.game['turn'] ?? 0)];
    if (said === undefined) return;
    dialogs.enqueue({
      id: `story:${String(authView.game['turn'])}`,
      title: t('outbreaks.news'),
      body: said,
      dismissLabel: t('outbreaks.newsOk'),
    });
  }, [authView]);
  useEffect(() => {
    const g = authView.game;
    const prev = prevGameRef.current;
    prevGameRef.current = g;
    // THE GOAL IS SAID ON TURN 1'S CARD, NOT IN A DIALOG BEFORE IT (Gate 2's polish, piece 3,
    // ruled 24 and 25 November 2026; docs/LOOK_PLAN.md §37). A new game opened on a dialog to be
    // answered before anything could be seen; it opens on its first cards now, with the same three
    // sentences on the middle's card beside them (`GoalBody`).
    if (!prev) return;
    const drawn = g['drawn'] as Record<string, unknown> | null;
    if (!drawn || prev['drawn'] || drawn['__sentinel']) return;
    const prevIds = new Set(
      (((prev['invaders'] as { id?: unknown }[] | undefined) ?? []) as { id?: unknown }[]).map(
        (iv) => String(iv.id ?? ''),
      ),
    );
    const arrivals: RevealArrival[] = (
      ((g['invaders'] as Record<string, unknown>[] | undefined) ?? []) as Record<string, unknown>[]
    )
      .filter((iv) => !prevIds.has(String(iv['id'] ?? '')))
      .map((iv) => ({
        disease: String(iv['disease'] ?? ''),
        type: String(iv['type'] ?? ''),
        lane: typeof iv['lane'] === 'string' ? iv['lane'] : null,
        remembered: iv['remembered'] === true,
        novel: iv['novel'] === true,
        unseen: iv['unseen'] === true,
        unknown: iv['unknown'] === true,
        mother: iv['mother'] === 'placenta' ? 'placenta' : iv['mother'] ? 'birth' : null,
        flora: typeof iv['flora'] === 'string' ? iv['flora'] : null,
        carrier: typeof iv['carrier'] === 'string' ? iv['carrier'] : null,
      }));
    if (arrivals.length === 0) return;
    // THE STAGE, not a dialog (piece 6, §20). The crisis section rides it exactly as it rode the
    // reveal (ruled 6 September 2026): the turn's event belongs to the one interruption the turn
    // already has.
    setArrivals({ list: arrivals, crisis: revealCrisis(g, effectChips(authView)) });
  }, [authView]);

  // THE GUIDED GAME's place in its lesson. A ref beside the state, because an action is answered
  // after the render that sent it, and must move the place the player is at THEN.
  const [guidePos, setGuidePos] = useState<GuidePos>(guide?.start ?? GUIDE_START);
  const guidePosRef = useRef(guidePos);
  guidePosRef.current = guidePos;
  const guideRef = useRef(guide);
  guideRef.current = guide;
  const moveGuide = (pos: GuidePos): void => {
    guidePosRef.current = pos;
    setGuidePos(pos);
    // A chapter is done the moment its card says so, so that a player who stops there, or leaves
    // from anywhere in the next one, comes back to the next one.
    const g = guideRef.current;
    if (g && pos.at === 'done') g.onChapter?.(chapterOf(g.lesson, pos));
  };

  const send = (action: Record<string, unknown>): void => {
    setLastError(null);
    // The game as it stands BEFORE the action: a step names a disease, and the invader carrying
    // it may be gone once the action is done.
    const before = session.getView();
    void session.sendAction(action).then((r) => {
      if (!r.ok) {
        setLastError(r.error ?? null);
        return;
      }
      const g = guideRef.current;
      if (!g) return;
      const move = afterAccepted(g.lesson, guidePosRef.current, before, action);
      if (move.kind === 'to') moveGuide(move.pos);
      // The engine accepted something the lesson did not ask for. The guide never points at a step
      // the game is no longer at: it lets go.
      else if (move.kind === 'parted') g.onEnd('parted');
    });
  };

  // THE DRAW INSIDE END TURN (§9 ruling 2, §12): the moment the rule says so, once a turn. It runs
  // after the goal and reveal effects above, and reads the queue synchronously, so a new game's goal
  // dialog, enqueued in this same flush, is answered first.
  const sentDrawRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      !shouldDraw({
        game: authView.game,
        playing,
        dialogPending: dialogs.hasPending(),
        // The lesson's last word is up: the next turn is the player's own, on the page's dice, and
        // is not drawn until the shell has ended the rails.
        covered: navState.depth > 0 || (guide !== null && holdsTheDraw(guide.lesson, guidePos)),
        sentForTurn: sentDrawRef.current,
        mayDraw: p.captain,
      })
    )
      return;
    sentDrawRef.current = Number(authView.game['turn']);
    send({ action: 'draw' });
    // `send` is rebuilt every render and does not decide anything; what decides is listed.
  }, [authView, playing, dialogs.current, navState.depth, p.captain, guide, guidePos]);

  const tapCell = (cell: string): void => {
    const from = performance.now();
    session.setSelection({ cell, family: null, resident: null });
    onTap?.(from, cell);
  };
  // A resident selects like a cell and excludes one (CP3): the two fields are exclusive.
  const tapResident = (organ: string): void =>
    session.setSelection({ cell: null, family: null, resident: organ });
  const deselect = (): void => session.setSelection({ cell: null, family: null, resident: null });

  // THE VIEW AS THIS PLAYER SEES IT (P3.7): their own Action Points where the screen reads `ap`.
  // Alone it is the view itself. Everything below reads `view`; the effects above, which watch
  // for the game's own moments, keep reading the relay's.
  const view = seenBy(authView, p);
  const game = view.game;
  const phase = String(game['phase']);
  const selectedCell = authView.selection.cell;
  const selectedResident = authView.selection.resident;

  // WHAT IS LEGAL comes from one place (offered.ts) and nowhere else in the UI. During a
  // burst nothing is offered — input is disabled.
  const offered: Offered = playing
    ? { source: 'cell', board: [], buttons: [], reason: null }
    : offeredActions(view, p.seats);

  // Board targets: one ring per move destination; one ring per ATTACKED INVADER carrying every
  // offer aimed at it (the Eosinophil may strike or degranulate the same worm).
  const byInvader = new Map<string, BoardOffer[]>();
  for (const o of offered.board) {
    if (o.kind === 'attack' && o.invaderId) {
      byInvader.set(o.invaderId, [...(byInvader.get(o.invaderId) ?? []), o]);
    }
  }
  const boardTargets: BoardTarget[] = [
    ...offered.board
      .filter((o) => o.kind === 'move' || o.kind === 'hop')
      .map((o) => ({ key: o.id, kind: o.kind, located: o.located, payload: [o] })),
    ...[...byInvader.entries()].map(([invaderId, offers]) => ({
      key: `attack:${invaderId}`,
      kind: 'attack' as const,
      invaderId,
      payload: offers,
    })),
  ];
  const moveCount = offered.board.filter((o) => o.kind === 'move' || o.kind === 'hop').length;
  const multiChoice = [...byInvader.values()].some((os) => os.length > 1);
  // The bar keeps only the MOVEMENT buttons (recall); every other action is a row in the
  // action list, named with its target (S25 item 1).
  const moveButtons = offered.buttons.filter((b) => b.place !== 'panel' && MOVE_LIKE.has(b.action));
  const panelButtons = offered.buttons.filter((b) => b.place === 'panel');
  let hint: string | null = null;
  if (byInvader.size > 0)
    hint = multiChoice ? t('commandBar.tapOrChoose') : t('commandBar.tapPathogen');
  else if (moveCount > 0) hint = t('commandBar.moveHint');
  else if (panelButtons.length > 0) hint = t('commandBar.producePanel');

  // THE ANTIBODY PANEL's data, all from the view: the summary per family, the store, the caps,
  // and the selection-scoped breakdown for the family the player tapped.
  const ab = (game['ab'] as Record<string, unknown> | undefined) ?? {};
  const caps = (authView.queries.perFamily['capFam'] ?? {}) as Record<string, unknown>;
  const familyRows: FamilyRow[] = Object.entries(authView.queries.production)
    // The novel antigen's family exists only once the body has met one (CP4 owns that story);
    // showing "X 0/5" from turn one would be a question with no answer yet.
    .filter(([family]) => family !== 'X' || game['novelSeen'] === true)
    .map(([family, p]) => ({
      family,
      have: Number(ab[family] ?? 0),
      cap: Number(caps[family] ?? 0),
      net: p.net,
      boosted: p.boosted,
      reduced: p.reduced,
      blocked: p.blocked,
    }));
  const selectedFamily = authView.selection.family;

  const turnNow = Number(game['turn'] ?? 0);
  const rawDetail = authView.scoped.productionDetail as Record<string, unknown> | null;
  const familyDetail: FamilyDetail | null = rawDetail
    ? {
        base: Number(rawDetail['base'] ?? 0),
        net: Number(rawDetail['net'] ?? 0),
        blocked: typeof rawDetail['blocked'] === 'string' ? rawDetail['blocked'] : null,
        effects: (
          (rawDetail['effects'] as { label?: unknown; delta?: unknown }[] | undefined) ?? []
        ).map((e) => ({ label: String(e.label ?? ''), delta: Number(e.delta ?? 0) })),
        capReasons: (
          ((rawDetail['storage'] as { capReasons?: unknown } | undefined)?.capReasons as
            unknown[] | undefined) ?? []
        ).map((c) => String(c)),
      }
    : null;
  // PRODUCTION WITHOUT THE B-CELL SELECTED (§19): the Antibodies view's offers, under the B-Cell's
  // own conditions, whatever is selected.
  const producing = playing ? [] : produceOffers(view, p.seats);
  const produceByFamily: Record<string, { id: string; label: string }> = {};
  for (const b of producing) if (b.family) produceByFamily[b.family] = { id: b.id, label: b.label };

  /** Offers on invaders, keyed by invader id — the sheet's precise rows. */
  const sheetOffers: Record<string, { id: string; label: string }[]> = {};
  for (const [invaderId, offers] of byInvader) {
    sheetOffers[invaderId] = offers.map((o) => ({
      id: o.id,
      label: o.cost ? `${o.label} · ${o.cost}` : o.label,
    }));
  }
  // THE BODY PANEL's data, all from the view, and its buttons from `bodyOffers` — computed
  // regardless of selection, because the panel is always visible and ordering a vial should
  // not need a cell deselected first. The body's BOARD rings come through `offered` (the
  // second source) only while nothing is selected.
  // Played together the body's actions are the captain's alone (ruled 26 September 2026), so no
  // one else is offered its buttons, as `offeredActions` offers them none of its rings.
  const body: Offered =
    playing || !p.seats.body
      ? { source: 'body', board: [], buttons: [], reason: null }
      : bodyOffers(view);
  const memory = (game['memory'] as Record<string, unknown> | undefined) ?? {};
  const seen = (game['seen'] as Record<string, unknown> | undefined) ?? {};
  const vaccine = (game['vaccine'] as Record<string, unknown> | undefined) ?? {};
  const difficulty = String(game['difficulty']);
  const bodyData: BodyPanelData = {
    antivenom: Number(game['antivenom'] ?? 0),
    avOrder: Number(game['avOrder'] ?? 0),
    orderButtons: body.buttons
      .filter((b) => b.action === 'orderAntivenom')
      .map((b) => ({ id: b.id, label: b.label })),
    hard: difficulty === 'hard',
    training: difficulty === 'training',
    novelSeen: game['novelSeen'] === true,
    cloneFound: game['cloneFound'] === true,
    clone: Number(game['clone'] ?? 0),
    cloneButton: (() => {
      const b = body.buttons.find((x) => x.action === 'clonalSelection');
      return b
        ? {
            id: b.id,
            label: `${b.label} ${String(Number(game['clone'] ?? 0))}/${String(CLONE_TARGET)}`,
          }
        : null;
    })(),
    vaccines:
      difficulty === 'training'
        ? []
        : Object.keys(seen)
            .filter((dz) => seen[dz] === true && memory[dz] !== true)
            .map((dz) => ({
              disease: dz,
              name: diseaseLabel(dz),
              family: '',
              put: Number(vaccine[dz] ?? 0),
              buttons: body.buttons
                .filter((b) => b.action === 'vaccinate' && b.disease === dz)
                .map((b) => ({ id: b.id, label: b.label })),
            })),
    immune: Object.keys(memory)
      .filter((dz) => memory[dz] === true)
      .map(diseaseLabel),
  };
  const noSelectionHint =
    selectedCell || selectedResident
      ? null
      : offered.board.some((o) => o.action === 'memoryKill')
        ? t('commandBar.memoryHint')
        : offered.board.some((o) => o.action === 'antivenom')
          ? t('commandBar.antivenomHint')
          : offered.board.some((o) => o.action === 'nodeengulf')
            ? t('commandBar.nodeHint')
            : null;

  // THE LOG — the engine's own prose, newest first (the view carries the latest 40). Read
  // from the SHOWN view so a burst's frames narrate as they land.
  // The log's lines are built in `LiveLog` below, from the SHOWN view (a frame's while a burst
  // plays, the authoritative one otherwise), so a burst narrates as it lands without the rest
  // of this screen re-rendering per frame.

  const sendOffer = (id: string): void => {
    const o =
      offered.board.find((x) => x.id === id) ??
      offered.buttons.find((x) => x.id === id) ??
      body.buttons.find((x) => x.id === id) ??
      producing.find((x) => x.id === id);
    if (o) send(o.params);
  };

  // THE ONE TAP PATH's meaning (Board resolves WHAT was tapped; this decides what it does):
  // a move target moves; an attack target acts when one offer is on it and opens the sheet's
  // rows when several are; a cell selects, or deselects if it is the selected one
  // (tap-again); a node opens the sheet; nothing within reach is tap-away — deselect.
  const handleBoardTap = (hit: BoardTap): void => {
    // A tap on the board closes whatever the middle showed (§19): the board is the game.
    closeMiddle();
    switch (hit.kind) {
      case 'target': {
        const offers = hit.target.payload as BoardOffer[];
        const first = offers[0];
        if (!first) return;
        if (offers.length === 1) send(first.params);
        else if (first.invaderId) {
          const node = inspectInfoForInvader(game, first.invaderId, authView.queries.readyTurn);
          if (node) setInspect(node);
        }
        return;
      }
      case 'cell':
        if (hit.cell === selectedCell) deselect();
        else tapCell(hit.cell);
        return;
      case 'resident':
        if (hit.organ === selectedResident) deselect();
        else tapResident(hit.organ);
        return;
      case 'node':
        setInspect(hit.node);
        return;
      default:
        if (selectedCell || selectedResident) deselect();
    }
  };

  // THE PIECE STRIP and THE ACTION LIST (S25 item 1). Pieces: the seven cells in their fixed
  // order, then the residents the view carries; a cell's spent/offline state from the same
  // model the board draws. Rows: the selected piece's full non-movement action set.
  const unavailableByCell: Record<string, PieceChip['unavailable']> = {};
  for (const node of buildNodeModel(game, authView.queries.readyTurn).values()) {
    for (const [ck, u] of Object.entries(node.inspect.unavailable)) unavailableByCell[ck] = u;
  }
  // HIV IN THE PANEL, NOT THE STRIP (ruled 6 September 2026): while HIV has destroyed the
  // helper T-cells the Helper's own chip is dimmed and says so — the engine's `hivActive`.
  const hiv = authView.queries.state['hivActive'] === true;
  const residentsNow =
    (game['residents'] as Record<string, { infectedBy?: unknown } | undefined> | undefined) ?? {};
  const pieces: PieceChip[] = [
    ...['macrophage', 'neutrophil', 'bcell', 'tcell', 'helper', 'nk', 'eosinophil']
      .filter((ck) => (game['cells'] as Record<string, unknown> | undefined)?.[ck] !== undefined)
      .map((ck) => ({
        kind: 'cell' as const,
        key: ck,
        unavailable:
          ck === 'helper' && hiv
            ? { kind: 'hiv' as const, backIn: null }
            : (unavailableByCell[ck] ?? null),
      })),
    ...Object.keys(residentsNow).map((o) => {
      const infectedBy = residentsNow[o]?.infectedBy;
      return {
        kind: 'resident' as const,
        key: o,
        unavailable:
          infectedBy !== null && infectedBy !== undefined
            ? { kind: 'infected' as const, backIn: null }
            : null,
      };
    }),
  ];
  // WHY A SPENT CELL IS BACK WHEN IT IS (6 September 2026): the engine's `regenBreakdown`,
  // worded once here for the piece strip, the planning screen's facts line and the bar.
  const why: Record<string, string> = {};
  for (const ck of ['neutrophil', 'eosinophil'] as const) {
    const r = authView.queries.regen[ck];
    if (!r) continue;
    why[ck] = r.marrowBroken
      ? t('regen.marrow')
      : r.helped
        ? t('regen.helped')
        : t('regen.wait', { n: r.wait });
  }
  const rows: DockRow[] = playing ? [] : dockRows(view, p.seats);

  // THE DOCK'S MESSAGE LINE: one thing, the most useful. What the board offers when it offers
  // something; otherwise why the piece cannot act; a note (why a spent cell is back when it is, the
  // lymph shortcut withheld) rides after it.
  const note = offered.note ?? (selectedCell ? (why[selectedCell] ?? null) : null);
  let message: string | null;
  let messageTone: 'hint' | 'muted' | 'memory' | 'alert' = 'muted';
  if (!selectedCell && !selectedResident) {
    // What the body's rings are when it has some; otherwise the prompt to pick a piece.
    message = noSelectionHint ?? t('commandBar.selectPrompt');
    messageTone = noSelectionHint !== null ? 'memory' : 'muted';
  } else if (byInvader.size > 0 || moveCount > 0) {
    message = hint;
    messageTone = 'hint';
  } else if (offered.reason !== null) {
    message = offered.reason;
    messageTone = 'alert';
  } else {
    message = hint;
  }
  if (note !== null) message = message === null ? note : `${message} ${t('inspect.sep')} ${note}`;
  // A cell's speed and the NK Cell's odds left the middle for the cell's card (§19).
  const apTerms = apTermLines(authView);
  // WHAT'S HERE, back as a slot (§14, ruling 3): offered when the selected piece stands with
  // something the inspect sheet can show.
  const selectedNode = selectedCell
    ? inspectInfoForCell(game, selectedCell, authView.queries.readyTurn)
    : selectedResident
      ? inspectInfoForResident(game, selectedResident, authView.queries.readyTurn)
      : null;
  const canInspect =
    selectedNode !== null && (selectedNode.invaders.length > 0 || selectedNode.resident !== null);

  // THE PLANNING SCREEN (item 12): between the draw's reveal and the command phase the board
  // gives way to the body seen from the outside. Never while a burst plays — the spread is
  // watched on the board — and the model, not this component, says when the moment is.
  const planning = playing ? null : planningModel(authView);
  const planningActive = planning !== null && planning.active;

  // THE CAPTAIN'S DRAFT OF THE ALLOCATION (`table.ts`), cleared whenever the turn or the phase moves
  // on, so a draft never outlives the allocation it was for.
  const [draft, setDraft] = useState<Draft>({});
  const [confirming, setConfirming] = useState(false);
  useEffect(() => setDraft({}), [turnNow, phase]);
  // THE CARDS GIVE WAY WHEN THE PHASE MOVES ON: on a screen whose player is not captain, the new
  // cards stay until the captain begins, and then the table's next step is what shows. Alone the
  // phase cannot move on while the cards show, so this never fires there.
  useEffect(() => {
    if (phase !== 'infection') setArrivals(null);
  }, [phase]);
  const budgets: Budgets = Object.fromEntries(
    (planning?.allocation?.budgets ?? []).map((b) => [b.pid, b.ap]),
  );
  const captainPid = planning?.allocation?.captain ?? null;

  /**
   * CONFIRM, FOR THE CAPTAIN: one `allocateAP` per player the draft gives points to, each answered
   * before the next is sent, then `confirmAllocation`. A refusal stops it where it is and says why;
   * whatever was accepted is the engine's, and the draft still shows the rest.
   */
  const confirmDraft = async (params: Record<string, unknown>): Promise<void> => {
    setConfirming(true);
    setLastError(null);
    const players = ((authView.game['players'] as unknown[] | undefined) ?? []).map(String);
    for (const a of allocationActions(draft, budgets, players)) {
      const r = await session.sendAction(a);
      if (!r.ok) {
        setLastError(r.error ?? null);
        setConfirming(false);
        return;
      }
    }
    setConfirming(false);
    commandFromPlanning(params);
  };

  /** The command tap from the planning screen: read the organs' rectangles, then send. */
  const commandFromPlanning = (params: Record<string, unknown>): void => {
    const start = performance.now();
    const from = new Map<string, DOMRect>();
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The organ keys come from the CONTENT PACK, never read back out of the DOM: each element
    // is looked up BY the known key, so nothing the page carries ever flows into an image
    // source (the shape CodeQL flags as DOM text reinterpreted as HTML — and rightly, in
    // general; here the keys are ours, and this keeps that provable rather than argued).
    if (!reduce && rootRef.current) {
      for (const organ of FLIGHT_ORGANS) {
        const img = rootRef.current.querySelector<SVGImageElement>(
          `[data-anatomy-place="${organ}"] image`,
        );
        if (img) from.set(organ, img.getBoundingClientRect());
      }
    }
    flightRef.current = { from, start };
    send(params);
  };

  // THE FLIGHT: runs in the commit that replaces the planning screen with the board.
  useLayoutEffect(() => {
    const f = flightRef.current;
    const root = rootRef.current;
    if (planningActive || !f || !root) return;
    flightRef.current = null;
    const ghosts: HTMLImageElement[] = [];
    if (f.from.size > 0) {
      root.setAttribute('data-flight', '1');
      for (const organ of FLIGHT_ORGANS) {
        const target = root.querySelector<SVGImageElement>(`[data-organ-icon="${organ}"]`);
        const from = f.from.get(organ);
        if (!target || !from) continue;
        const to = target.getBoundingClientRect();
        const ghost = document.createElement('img');
        // The organ's coin, the one picture both stages draw (stage L5): it lands on itself.
        ghost.src = pieceArt(`organ-${organ}`);
        ghost.alt = '';
        ghost.setAttribute('data-flight-ghost', organ);
        Object.assign(ghost.style, {
          position: 'fixed',
          left: `${String(from.left)}px`,
          top: `${String(from.top)}px`,
          width: `${String(from.width)}px`,
          height: `${String(from.height)}px`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
          zIndex: '20',
          willChange: 'transform',
        });
        document.body.appendChild(ghost);
        ghosts.push(ghost);
        const dx = to.left - from.left;
        const dy = to.top - from.top;
        const sx = to.width / from.width;
        const sy = to.height / from.height;
        ghost.animate(
          [
            { transform: 'translate(0px, 0px) scale(1, 1)' },
            {
              transform: `translate(${String(dx)}px, ${String(dy)}px) scale(${String(sx)}, ${String(sy)})`,
            },
          ],
          { duration: FLIGHT_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
        );
      }
    }
    const landed = window.setTimeout(() => {
      root.removeAttribute('data-flight');
      for (const g of ghosts) g.remove();
    }, FLIGHT_MS);
    // Main-thread work from the tap until this commit (flight prepared) yields — the same
    // 0ms-timer probe metrics.ts uses for taps.
    const n = ghosts.length;
    window.setTimeout(() => onTransitionRef.current?.(f.start, performance.now() - f.start, n), 0);
    return () => {
      window.clearTimeout(landed);
      root.removeAttribute('data-flight');
      for (const g of ghosts) g.remove();
    };
  }, [planningActive]);

  // WHAT CHANGED AT THE TABLE (P3.7 piece C), said as it happens: who went away, who came back, who
  // is captain now, who was handed which piece. Visible to everyone without anyone going to look.
  const prevTableRef = useRef<Table | null>(null);
  // And kept, so they can be read again in the Messages drawer's Table tab.
  const [tableEvents, setTableEvents] = useState<{ at: number; text: string }[]>([]);
  useEffect(() => {
    if (table === null) return;
    const lines = tableChanges(prevTableRef.current, table);
    prevTableRef.current = table;
    if (lines.length === 0) return;
    setSaid(lines.join(' '));
    const at = Date.now();
    setTableEvents((es) => [...es, ...lines.map((text) => ({ at, text }))]);
  }, [table]);

  // A FIXED MESSAGE FROM SOMEONE ELSE is said as it arrives, like the table's changes. Those already
  // said when this screen appeared (after a reconnect) are there to read, not announced again.
  const nameOfId = (id: number): string =>
    table?.room.members.find((m) => m.id === id)?.name ?? t('table.someone');
  const heardRef = useRef(tableSaid.length);
  useEffect(() => {
    const fresh = tableSaid.slice(heardRef.current);
    heardRef.current = tableSaid.length;
    const theirs = fresh.filter((m) => m.from !== table?.me);
    const last = theirs.at(-1);
    const text = last ? sayText(last.message) : null;
    if (last && text !== null) setSaid(t('chat.saidBy', { name: nameOfId(last.from), text }));
  }, [tableSaid]);
  const tableLines: TableLine[] = [
    ...tableEvents.map((e) => ({ at: e.at, text: e.text, mine: false })),
    ...tableSaid.flatMap((m) => {
      const text = sayText(m.message);
      return text === null
        ? []
        : [
            {
              at: m.at,
              text: t('chat.saidBy', { name: nameOfId(m.from), text }),
              mine: m.from === table?.me,
            },
          ];
    }),
  ];
  // Messages opens on the table's tab in a game played together: coordinating is what it is for.
  const [chatTab, setChatTab] = useState<'system' | 'table' | 'tutor'>(
    table !== null ? 'table' : 'system',
  );
  // THE AI TUTOR'S TAB, in the UAT build alone (docs/LOOK_PLAN.md §49): null everywhere else.
  const hasTutor = useTutor() !== null;
  useEffect(() => {
    if (tableRefusal !== null) setSaid(refusalText(tableRefusal.code, tableRefusal.detail));
  }, [tableRefusal]);

  // THE TOAST CLEARS ITSELF, and a change in what it answered clears it sooner.
  useEffect(() => {
    if (said === null) return undefined;
    const id = window.setTimeout(() => setSaid(null), 4000);
    return () => window.clearTimeout(id);
  }, [said]);
  useEffect(() => {
    if (lastError === null) return undefined;
    const id = window.setTimeout(() => setLastError(null), 5000);
    return () => window.clearTimeout(id);
  }, [lastError]);
  useEffect(() => setSaid(null), [selectedCell, selectedResident, turnNow, phase]);

  const openPathogenCard = (invaderId: string): void => {
    const node = inspectInfoForInvader(game, invaderId, authView.queries.readyTurn);
    const iv = node?.invaders.find((x) => x.id === invaderId);
    if (!iv || iv.novel) return;
    const memory = (game['memory'] as Record<string, unknown> | undefined) ?? {};
    setCard({
      disease: iv.disease,
      type: iv.type,
      remembered: memory[iv.disease] === true,
      now: invaderNowLine(iv),
    });
  };

  // WHICH CELLS ARE OUT, said above planning's list (§17 choice 4; §19).
  const spentCells = spentCellsLine(
    pieces
      .filter((p) => p.kind === 'cell')
      .map((p) => ({ key: p.key, unavailable: p.unavailable })),
    why,
  );
  const chips = effectChips(authView);
  const toastText = said ?? (lastError ? engineText(lastError) : null);
  // THE ARRIVALS STAGE while a draw is waiting to be looked at (piece 6, §20). It outranks
  // planning: the cards are what planning is planned against, so they are seen first.
  const arrivalsNow = !playing && arrivals !== null && arrivals.list.length > 0 ? arrivals : null;
  // Planning's model while planning shows, or null: one name, so every use of it is narrowed.
  const plan = arrivalsNow === null && planning !== null && planningActive ? planning : null;
  // PLANNING IS FOLDED AWAY, ALONE (Gate 2's polish, piece 3, ruled 24 and 25 November 2026;
  // docs/LOOK_PLAN.md §37). Its screen was one more stop on every turn, between the new cards and
  // the board. Alone the cards' button now begins the command stage, and the body seen from outside
  // is the Body tile's: drawn in the play area while that view is open, with its panel below.
  // Played together it stays: it is where the captain hands out the Action Points.
  const folded = !p.together;
  // During the guided lesson the board stays under the Body tile: its steps there point at pieces
  // on the board (the venom the antivenom is for), which the figure does not draw.
  const bodyFigure =
    drawer === 'body' &&
    p.seats.body &&
    !playing &&
    plan === null &&
    arrivalsNow === null &&
    planning !== null &&
    guide === null;
  const apShown = apShownFor({
    planOpen: plan !== null,
    arrivalsOpen: arrivalsNow !== null,
    apNext: planning !== null ? planning.apNext : null,
    apCurrent: Number(game['ap'] ?? 0),
  });
  const maxTurnNow = Number(game['maxTurn'] ?? 0);
  const invadersNow = (game['invaders'] as unknown[] | undefined) ?? [];
  const endTurnWins = willEndTurnWin({
    phase,
    turn: turnNow,
    maxTurn: maxTurnNow,
    everInfected: game['everInfected'] === true,
    invaderCount: invadersNow.length,
  });
  // WHO THIS PLAYER IS WAITING FOR, when the next step is the captain's and this is not the
  // captain's device; null otherwise, and always alone.
  //
  // ONLY THE CAPTAIN MOVES THE TABLE ON, from the new cards as from every step after them (ruled 25
  // September 2026, after the first game on the live server: a player who was not captain went from
  // the cards to planning on their own screen, and it looked as if the phase had started). The cards
  // give way on everyone else's screen when the captain begins (the effect above).
  const waitingFor =
    p.together && !p.captain && !playing ? (p.captainName ?? t('table.theCaptain')) : null;
  const waitKey =
    arrivalsNow !== null
      ? 'table.waitBegin'
      : plan !== null
        ? plan.mode === 'allocate'
          ? 'table.waitAllocate'
          : 'table.waitBegin'
        : phase === 'command'
          ? 'table.waitEnd'
          : 'table.waitDraw';
  /** One of command's three views, or none: a second tap on its button closes it. */
  const openTab = (kind: MiddleTab): void => {
    const again = drawer === kind;
    closeMiddle();
    if (!again) setDrawer(kind);
  };
  const tabOpen: MiddleTab | null =
    drawer === 'pieces' || drawer === 'antibodies' || drawer === 'body' ? drawer : null;
  // THIS PLAYER'S DRAWERS (`drawersFor`, ruled 26 September 2026): the Antibodies drawer only for
  // the B-Cell's player and the Body drawer only for the captain, played together. One that stops
  // being theirs, when the captaincy or the B-Cell passes to someone else, closes.
  const mayAntibodies = p.seats.mine('bcell');
  const mayBody = p.seats.body;
  useEffect(() => {
    if ((drawer === 'antibodies' && !mayAntibodies) || (drawer === 'body' && !mayBody))
      setDrawer(null);
  }, [drawer, mayAntibodies, mayBody]);

  // THE GUIDED GAME'S BEAT: what to say and what to light, from where the player is in the lesson
  // and what this screen is showing. Null for every other game, and for a moment nothing is asked.
  const guideStage: GuideStage =
    dialogs.current !== null
      ? 'dialog'
      : playing
        ? 'spread'
        : arrivalsNow !== null
          ? 'arrivals'
          : plan !== null
            ? 'planning'
            : phase === 'command'
              ? 'command'
              : 'waiting';
  const beat = guide !== null ? guideBeat(guide.lesson, guidePos, guideStage, authView) : null;
  // A ring on the board that is the body's own, not a piece's, shows only with nothing in hand.
  const putDown =
    beat?.nothingInHand === true && (selectedCell !== null || selectedResident !== null);
  useEffect(() => {
    if (putDown) deselect();
  }, [putDown]);

  /** WHAT THE MIDDLE SHOWS (§19), the first that applies: a spread, a view opened over the stage's
   *  own content, then the stage's own content. */
  const middle = (): ReactNode => {
    if (playing) return <SpreadView store={frameStore} />;
    if (apSheet)
      return (
        <MiddleCard>
          <div data-middle-view="ap">
            <ApTerms
              terms={apTerms}
              // Together, the terms add up to the table's points and the bar shows this player's own,
              // so the sheet names both, and what every player has left (P3.7).
              total={p.together && plan === null ? Number(authView.game['apPool'] ?? 0) : apShown}
              yours={p.together && plan === null ? apShown : null}
              players={p.together && plan === null ? budgetsOf(authView, p) : []}
              // The corner says the figure as a number; the sheet shows it as pips (16 October 2026).
              pips={{ have: apShown, of: authView.queries.ap.total }}
            />
          </div>
        </MiddleCard>
      );
    if (effectsOpen)
      return (
        <MiddleCard>
          <div data-middle-view="effects">
            <EffectsStrip chips={chips} />
          </div>
        </MiddleCard>
      );
    // The new cards' notes and planning's list are on the middle's card, as every view is (L5).
    // TURN 1 SAYS THE GOAL there (Gate 2's polish, piece 3; §37): it had no crisis and no spread to
    // tell of, and the goal was a dialog before it. Any other turn with nothing to say has no card.
    if (arrivalsNow !== null) {
      const firstTurn = Number(game['turn']) === 1;
      const notes = arrivalsNow.crisis !== null || spreadLines.length > 0;
      if (!firstTurn && !notes) return null;
      const maxTurn = Number(game['maxTurn'] ?? 0);
      return (
        <MiddleCard>
          {firstTurn ? (
            <div data-middle-view="goal">
              {story !== null ? (
                <p data-story-opening="" style={{ margin: '0 0 8px' }}>
                  {story.opening}
                </p>
              ) : null}
              <div style={SAY.label}>{t('goal.title')}</div>
              <GoalBody maxTurn={maxTurn} lastTurn={maxTurn + GRACE_CLEAR} together={p.together} />
            </div>
          ) : null}
          {notes ? <ArrivalsNotes crisis={arrivalsNow.crisis} spread={spreadLines} /> : null}
        </MiddleCard>
      );
    }
    if (plan !== null)
      return (
        <MiddleCard>
          <div data-middle-view="planning">
            {spentCells !== null ? (
              <div
                data-planning-cell-facts="1"
                style={{ ...SAY.quiet, color: TONE.note, marginBottom: 2 }}
              >
                {spentCells}
              </div>
            ) : null}
            <PathogenList
              model={plan}
              focus={planFocus}
              disabled={playing}
              onPathogenCard={openPathogenCard}
            />
            {plan.allocation ? (
              <AllocationBlock
                slot={plan.allocation}
                nameOf={p.nameOf}
                control={
                  p.together && p.captain && captainPid !== null
                    ? {
                        draft,
                        onAdd: (pid) => setDraft((d) => addPoint(d, budgets, captainPid, pid)),
                        onRemove: (pid) => setDraft((d) => removePoint(d, budgets, pid)),
                        disabled: playing || confirming,
                      }
                    : null
                }
              />
            ) : null}
          </div>
        </MiddleCard>
      );
    if (inspect)
      return (
        <MiddleCard>
          <InspectSheet
            info={inspect}
            selectedCell={selectedCell}
            disabled={playing}
            offers={sheetOffers}
            onOffer={(id) => {
              setInspect(null);
              sendOffer(id);
            }}
            onSelectCell={(ck) => {
              tapCell(ck);
              setInspect(null);
            }}
            selectedResident={selectedResident}
            onSelectResident={(organ) => {
              tapResident(organ);
              setInspect(null);
            }}
            // THE CELL CARD's entry point (S25 second pass): the node view is "tell me about this",
            // for cells as for pathogens.
            onCellCard={(ck) =>
              setCellCard({
                cell: ck,
                now: unavailableByCell[ck] ? unavailableText(unavailableByCell[ck]) : null,
              })
            }
            onCard={(invaderId) => {
              const iv = inspect.invaders.find((x) => x.id === invaderId);
              if (!iv || iv.novel) return;
              const memory = (game['memory'] as Record<string, unknown> | undefined) ?? {};
              setCard({
                disease: iv.disease,
                type: iv.type,
                remembered: memory[iv.disease] === true,
                now: invaderNowLine(iv),
              });
            }}
          />
        </MiddleCard>
      );
    if (targetsFor !== null)
      return (
        <MiddleCard>
          <div
            data-middle-view="targets"
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            <div style={{ fontSize: '0.9375rem', fontWeight: 900, color: COLOUR.ink }}>
              {t(`action.${targetsFor.action}`)}
            </div>
            <TargetList
              targets={targetsFor.targets}
              disabled={playing}
              onOffer={(id) => {
                setTargetsFor(null);
                sendOffer(id);
              }}
            />
          </div>
        </MiddleCard>
      );
    if (drawer === 'pieces')
      return (
        <MiddleCard>
          <div data-middle-view="cells">
            <PieceStrip
              // PLAYED TOGETHER, ONLY YOUR OWN PIECES (ruled 25 September 2026, after the first game on
              // the live server): the Cells view is where a player picks what to move, and another's
              // piece cannot be moved. Another's piece is still read by tapping it on the board, and
              // the Table says who plays what.
              pieces={
                p.together
                  ? pieces.filter((pc) =>
                      p.seats.mine(pc.kind === 'cell' ? pc.key : residentSeat(pc.key)),
                    )
                  : pieces
              }
              emptyText={p.together ? t('pieces.noneYours') : null}
              selectedCell={selectedCell}
              selectedResident={selectedResident}
              why={why}
              disabled={playing}
              // Picking a piece closes the view and selects it on the board (ruling 3).
              onSelectCell={(ck) => {
                tapCell(ck);
                setDrawer(null);
              }}
              onSelectResident={(organ) => {
                tapResident(organ);
                setDrawer(null);
              }}
              onDeselect={() => {
                deselect();
                setDrawer(null);
              }}
            />
          </div>
        </MiddleCard>
      );
    if (drawer === 'antibodies' && mayAntibodies)
      return (
        <MiddleCard>
          <div data-middle-view="antibodies">
            <AntibodyPanel
              rows={familyRows}
              selectedFamily={selectedFamily}
              detail={familyDetail}
              produce={
                playing ? { offer: null, reason: null } : produceFor(view, selectedFamily, p.seats)
              }
              disabled={playing}
              onSelectFamily={(family) =>
                session.setSelection({ cell: selectedCell, family, resident: selectedResident })
              }
              onProduce={sendOffer}
              onSay={setSaid}
            />
          </div>
        </MiddleCard>
      );
    if (drawer === 'body' && mayBody)
      return (
        <MiddleCard>
          <div data-middle-view="body">
            {bodyFigure && planning !== null && planFocus !== null ? (
              // A place tapped on the figure: what stands there, as planning listed it.
              <div data-body-place={planFocus} style={{ marginBottom: 8 }}>
                <PathogenList
                  model={planning}
                  focus={planFocus}
                  disabled={playing}
                  onPathogenCard={openPathogenCard}
                />
              </div>
            ) : null}
            {authView.queries.outbreak ? (
              // A REAL OUTBREAK's choices for the town (queue Q50), above the body's own panel.
              <OutbreakPanel
                outbreak={authView.queries.outbreak}
                turn={Number(game['turn'] ?? 0)}
                disabled={playing}
                onAct={send}
              />
            ) : null}
            <BodyPanel data={bodyData} disabled={playing} onOffer={sendOffer} />
          </div>
        </MiddleCard>
      );
    return (
      <ActionsView
        owner={
          selectedCell !== null && !p.seats.mine(selectedCell)
            ? p.seats.theirs(selectedCell)
            : selectedResident !== null && !p.seats.mine(residentSeat(selectedResident))
              ? p.seats.theirs(residentSeat(selectedResident))
              : null
        }
        selectedName={
          selectedCell
            ? cellDisplayName(selectedCell)
            : selectedResident
              ? residentDisplayName(selectedResident)
              : null
        }
        // The piece in hand, as the board draws it: a resident is one of the body's own macrophages.
        piece={
          selectedCell || selectedResident
            ? {
                src: `/art/clay/board/${selectedCell ?? 'macrophage'}@3x.webp`,
                base: '/art/clay/board/base@3x.webp',
              }
            : null
        }
        onCard={
          selectedCell
            ? () =>
                setCellCard({
                  cell: selectedCell,
                  now: unavailableByCell[selectedCell]
                    ? unavailableText(unavailableByCell[selectedCell])
                    : null,
                })
            : null
        }
        cardLabel={selectedCell ? t('card.about', { name: cellDisplayName(selectedCell) }) : null}
        prompt={message}
        promptTone={messageTone}
        undo={authView.undo}
        inCommand={phase === 'command'}
        onUndo={() => send({ action: 'undo' })}
        rows={rows}
        moveButtons={moveButtons.map((b) => ({ id: b.id, label: b.label }))}
        onMoveButton={sendOffer}
        onWhatsHere={
          canInspect && selectedNode !== null
            ? () => {
                closeMiddle();
                setInspect(selectedNode);
              }
            : null
        }
        // A piece with nothing to press (the Helper T-Cell): why it cannot act when it cannot,
        // otherwise that it works by standing with others.
        emptyText={offered.reason ?? offered.note ?? t('actions.none')}
        emptyTone={offered.reason !== null ? 'alert' : 'muted'}
        disabled={playing}
        onRow={(row) => {
          if (row.targets.length > 1) {
            closeMiddle();
            setTargetsFor(row);
          } else if (row.offerId !== null) sendOffer(row.offerId);
        }}
        onSay={setSaid}
      />
    );
  };

  return (
    <div
      ref={rootRef}
      data-play-frame=""
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        // THE TABLE (stage L4): the frame is drawn on the kit's dark ground, out to the screen's
        // edges. The page has a margin of 8px all round, in the old paper; the frame is pulled out
        // over it and given the same 8px back as its own padding, so nothing inside it moves.
        background: COLOUR.table,
        color: COLOUR.onDark,
        margin: -8,
        padding: 8,
        boxSizing: 'border-box',
        // ONE SCREEN TALL (§19): the page never scrolls; the middle does, when it must.
        height: '100dvh',
        // While the floating close shows, NavHost appends its spacer below the page. The frame keeps
        // its size (nothing moves, §12 ruling 1) and lets the spacer overlap its own bottom, where
        // the hidden advance button keeps its slot, so the page does not scroll by the spacer.
        marginBottom: navState.floating ? `calc(-8px - ${FLOAT_RESERVE})` : -8,
      }}
    >
      <style>{FLIGHT_CSS}</style>
      <TopBar
        turnText={turnShort(game)}
        turnSpoken={turnLine(game)}
        banner={effectBanner(chips)}
        onBanner={() => {
          closeMiddle();
          setEffectsOpen(true);
        }}
        menu={
          <LiveControls
            store={frameStore}
            render={renderControls}
            ctx={{ game, phase, playing, planning: planningActive, lastError, send }}
          />
        }
      />
      <PlayArea
        stage={
          arrivalsNow !== null
            ? 'arrivals'
            : plan !== null
              ? 'planning'
              : playing
                ? 'spread'
                : 'command'
        }
      >
        {arrivalsNow !== null ? (
          <ArrivalsGrid
            arrivals={arrivalsNow.list}
            onCard={(a) =>
              setCard({
                disease: a.disease,
                type: a.type,
                remembered:
                  a.remembered ||
                  ((game['memory'] as Record<string, unknown> | undefined) ?? {})[a.disease] ===
                    true,
                // An arrival is at its route's entry: nothing invader-specific to say yet.
                now: null,
              })
            }
          />
        ) : null}
        {plan !== null ? (
          <PlanningScreen
            model={plan}
            focus={planFocus}
            disabled={playing}
            onFigureTap={setPlanFocus}
          />
        ) : null}
        {bodyFigure && planning !== null ? (
          <PlanningScreen
            screen="body"
            model={planning}
            focus={planFocus}
            disabled={playing}
            onFigureTap={setPlanFocus}
          />
        ) : null}
        {/* THE COMMAND STAGE STAYS MOUNTED behind planning (ruled 6 September 2026, the mount fix for
            the command tap's breach): hidden, not unmounted, so the tap that ends planning is a
            visibility toggle and the board's redraw for the new turn. The flight reads its landing
            rectangles after that commit. Measured in P2_3_MEASUREMENT.md, "Added 6 September". */}
        <div
          data-command-stage="1"
          hidden={plan !== null || arrivalsNow !== null || bodyFigure}
          style={{ position: 'absolute', inset: 0 }}
        >
          <LiveBoard
            fill
            store={frameStore}
            game={game}
            selectedCell={selectedCell}
            selectedResident={selectedResident}
            readyTurn={authView.queries.readyTurn}
            nodes={authView.queries.nodes}
            targets={boardTargets}
            // While a spread plays the player is watching, and the camera moves in on each beat.
            watching={playing}
            onTap={playing ? undefined : handleBoardTap}
          />
          {/* THE BOARD AS A LIST, for a screen reader (its third part, §39): its places, and the
              moves of the piece in hand, each pressed through the board's own tap. */}
          {playing ? null : (
            <BoardList
              view={game}
              readyTurn={authView.queries.readyTurn}
              targets={boardTargets}
              onTap={handleBoardTap}
            />
          )}
        </div>
        <PlayCorners
          apText={`${t('commandBar.ap')} ${String(apShown)}`}
          apHave={apShown}
          apAvailable={apTerms.length > 0 && !playing}
          onAp={() => {
            closeMiddle();
            setApSheet(true);
          }}
          onChat={() => setDrawer('log')}
          chatLabel={t('chat.open')}
          table={
            table !== null
              ? {
                  onOpen: () => {
                    closeMiddle();
                    setDrawer('table');
                  },
                  waiting: tableSummary(table).waiting.length,
                }
              : null
          }
        />
        {toastText !== null ? <Toast text={toastText} /> : null}
        {/* WHAT HAPPENS IS SAID, to a screen reader (its second part, §38). */}
        <Announcer store={frameStore} game={game} playing={playing} />
      </PlayArea>
      <div
        data-middle=""
        // Its floor is in rem, so it grows with the text it has to hold; the play area shrinks to
        // leave it (Frame.tsx).
        style={{ flex: '1 0 5rem', minHeight: 0, overflowY: 'auto', overflowWrap: 'anywhere' }}
      >
        {middle()}
      </div>
      <div
        data-bottom=""
        // ONE ROW (stage L4, as in the picture picked at L1): the three views' tiles and, beside
        // them, the stage's one button. It wraps when the words are too wide for one row, as they
        // are with the phone's text at 200%.
        style={{
          flex: '0 0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'stretch',
          gap: 6,
          paddingBottom: 6,
        }}
      >
        {/* Not while a spread plays: the tiles could not be pressed then, and the one button's
            words ("Tap to continue") want the whole row. */}
        {plan === null && arrivalsNow === null && !playing ? (
          <TabRow active={tabOpen} disabled={playing} shown={drawersFor(p.seats)} onTab={openTab} />
        ) : null}
        {/* THE CAPTAIN'S STEPS (P3.7 piece B): beginning command, the allocation and ending the turn
            are the captain's alone, as the draw is (above); the engine refuses them from anyone else.
            Every other player's button says who they are waiting for. */}
        {navState.slotClose !== null ? (
          <SlotClose label={navState.slotClose.label} onClose={navState.slotClose.close} />
        ) : null}
        <AdvanceButton
          // While a view's close has the slot, the stage's own button is not there at all. When it
          // comes back it is a new button, and its guard counts no tap for half a second: a second
          // tap meant for Close cannot end the turn.
          gone={navState.slotClose !== null}
          keyName={
            playing
              ? 'spread'
              : arrivalsNow !== null
                ? folded
                  ? 'beginCommand'
                  : 'planTurn'
                : plan !== null
                  ? plan.mode === 'allocate'
                    ? 'confirmAllocation'
                    : 'beginCommand'
                  : endTurnWins
                    ? 'endTurnWin'
                    : 'endTurn'
          }
          label={
            waitingFor !== null
              ? t(waitKey, { name: waitingFor })
              : playing
                ? t('spread.tapToContinue')
                : arrivalsNow !== null
                  ? folded
                    ? t('play.beginCommand')
                    : t('reveal.plan')
                  : plan !== null
                    ? // Together, planning before the allocation is only reached without the cards
                      // (a captain back after the draw), and its step is still Plan your turn.
                      plan.mode === 'plan' && p.together
                      ? t('reveal.plan')
                      : plan.button.label
                    : endTurnWins
                      ? t('play.endTurnWin')
                      : t('play.endCommand')
          }
          disabled={
            playing ||
            confirming ||
            waitingFor !== null ||
            (plan === null && arrivalsNow === null && phase !== 'command')
          }
          hidden={navState.floating}
          waiting={waitingFor !== null}
          onPress={() => {
            // PLAYED TOGETHER, PLAN YOUR TURN BEGINS THE ALLOCATION (ruled 26 September 2026): the
            // captain's tap on the cards sends `beginCommand`, and the cards give way on every screen
            // when the phase moves (the effect above), so planning and the handing out of points are
            // one screen. Alone there is no allocation, and the tap only puts the cards away.
            // ALONE THE CARDS' BUTTON BEGINS THE COMMAND STAGE (piece 3, §37): it sends what
            // planning's button sent, and the cards give way when the phase moves on (the effect
            // above). Before the draw has been taken in there is nothing to begin, and it only puts
            // the cards away, as it did.
            if (arrivalsNow !== null) {
              if (p.together) send({ action: 'beginCommand' });
              else if (planning !== null && planning.active && planning.mode === 'plan')
                send(planning.button.params);
              else setArrivals(null);
            } else if (plan !== null && plan.mode === 'plan' && p.together)
              send({ action: 'beginCommand' });
            else if (plan !== null && plan.mode === 'allocate')
              void confirmDraft(plan.button.params);
            else if (plan !== null) commandFromPlanning(plan.button.params);
            else send({ action: 'endCommand' });
          }}
        />
      </div>
      {drawer === 'log' ? (
        // MESSAGES (§19): full height over the game, in tabs. The system's messages, which were
        // "What happened", are the first; the players' own chat is Phase 3's.
        <Drawer kind="log" onClose={() => setDrawer(null)}>
          <div role="tablist" style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            {[
              ...(table !== null && onSay !== null ? (['table'] as const) : []),
              'system' as const,
              ...(hasTutor ? (['tutor'] as const) : []),
            ].map((tab) => {
              const shownTab =
                chatTab === 'table' && (table === null || onSay === null) ? 'system' : chatTab;
              const on = shownTab === tab;
              return (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={on}
                  data-chat-tab={tab}
                  onClick={() => setChatTab(tab)}
                  style={{
                    minHeight: 44,
                    padding: '6px 8px',
                    fontFamily: 'inherit',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    color: COLOUR.ink,
                    background: 'transparent',
                    border: 'none',
                    borderBottom: on ? `3px solid ${COLOUR.coralEdge}` : '3px solid transparent',
                    cursor: 'pointer',
                  }}
                >
                  {t(
                    tab === 'table'
                      ? 'chat.table'
                      : tab === 'tutor'
                        ? 'tutor.title'
                        : 'chat.system',
                  )}
                </button>
              );
            })}
          </div>
          {hasTutor && chatTab === 'tutor' ? (
            <TutorChat />
          ) : table !== null && onSay !== null && chatTab === 'table' ? (
            <TableMessages lines={tableLines} onSay={onSay} />
          ) : (
            <LiveLog store={frameStore} game={game} />
          )}
        </Drawer>
      ) : null}
      {drawer === 'table' && table !== null ? (
        // THE TABLE (P3.7 piece C): full height over the game, like the messages.
        <Drawer kind="table" onClose={() => setDrawer(null)}>
          <TableView
            summary={tableSummary(table)}
            captain={p.captain}
            captainName={p.captainName}
            onGive={(seat, to) => onAssignSeat?.(seat, to)}
          />
        </Drawer>
      ) : null}
      {playing ? (
        // The tap-to-advance surface (pacing ruling, 30 Aug 2026): every tap while frames play means
        // "next frame". Below the dialog layer (30).
        <div
          data-tap-advance="1"
          style={{ position: 'fixed', inset: 0, zIndex: 25, cursor: 'pointer' }}
          onPointerDown={advanceFrame}
        />
      ) : null}
      {guide !== null && beat !== null ? (
        <Spotlight
          beatId={beat.id}
          text={t(beat.sayKey)}
          also={beat.alsoKey !== null ? t(beat.alsoKey) : null}
          stops={beat.stops}
          thens={beat.then.map((x) =>
            x === null
              ? ''
              : t(x.key, {
                  ...x.params,
                  // An action is named by its button's own word, from the catalogue.
                  ...(x.params?.['action'] ? { action: t(x.params['action']) } : {}),
                }),
          )}
          shows={beat.shows}
          tell={beat.tell}
          last={beat.last}
          chapterEnd={beat.chapterEnd}
          watch={guideStage === 'spread'}
          count={stepText(guide.lesson, beat.id)}
          onNext={() => {
            if (beat.last) guide.onEnd('finished');
            else moveGuide(afterTold(guide.lesson, guidePos));
          }}
          onLeave={() => guide.onEnd(beat.last ? 'declined' : 'left')}
        />
      ) : null}
      <DialogHost dialog={dialogs.current} onDismiss={dialogs.dismiss} />
      {card ? <PathogenCard subject={card} /> : null}
      {cellCard ? <CellCard subject={cellCard} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ *
 * THE FRAME'S SUBSCRIBERS (the full-UI re-measure, 6 September 2026). Four small components
 * read the burst's current frame from the store and are the ONLY things that re-render per
 * frame: the shell's controls line (its frame headline), the narration banner, the board, and
 * the log. Everything else on the play screen reads the authoritative view, which does not
 * change while a burst plays. See `frameStore.ts` for the measurement that put them here.
 * ------------------------------------------------------------------------------------------ */

function LiveControls({
  store,
  render,
  ctx,
}: {
  store: FrameStore;
  render: (ctx: PlayControlsCtx) => ReactNode;
  ctx: Omit<PlayControlsCtx, 'frameInfo'>;
}): ReactElement {
  const frame = useFrame(store);
  return (
    <>
      {render({
        ...ctx,
        frameInfo: frame ? { n: frame.n, of: frame.of, label: frame.label } : null,
      })}
    </>
  );
}

type BoardProps = Parameters<typeof ClayBoard>[0];

function LiveBoard({
  store,
  game,
  ...rest
}: Omit<BoardProps, 'view'> & { store: FrameStore; game: ViewState }): ReactElement {
  const frame = useFrame(store);
  return <ClayBoard view={frame ? frame.view : game} {...rest} />;
}

function LiveLog({ store, game }: { store: FrameStore; game: ViewState }): ReactElement {
  const frame = useFrame(store);
  const shown = frame ? frame.view : game;
  // THE RARE EVENT'S LINE (6 September 2026) is filed among the engine's by `logLinesOf`, which
  // the Result screen shares (§21 H).
  return <LogPanel lines={logLinesOf(shown)} titled={false} />;
}
