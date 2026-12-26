/**
 * THE APP SHELL — the screen state machine of docs/APP_FLOW.md (§2 ruling 1), owning the
 * session lifecycle (ruling 3): created on New-game, restored on Continue, disposed on quit.
 * Minimum shell as ruled: Title (+Continue) → Difficulty → Play (+pause) → Result.
 *
 * The DEV SHELL (dev.html / dev.tsx) mounts the same PlayScreen with its instrumented
 * controls — ruling 6: Play is a component both shells mount, and the dev entry has a
 * build-check so it cannot rot quietly.
 *
 * Save semantics (ruling 4): ONE autosave slot (`autosave`), written by the session on every
 * accepted action, kept on quit, overwritten on new-game after confirm, deleted only when a
 * finished game reaches RESULT. A save is a browser-local IndexedDB record — device +
 * browser profile + origin, no account, nothing leaves the device.
 */
import { LESSON, MODES, ORGANS, SCENARIOS, type ScenarioDef } from '@immunity-wars/content';
import {
  LocalSession,
  IndexedDbStorage,
  RelayError,
  RelayRoom,
  SaveTooNew,
  asPlayerRef,
  canContinue,
  playLessonTo,
  poolFor,
  saveFit,
  scenarioBadges,
  scenarioStars,
  seededDice,
  startScenario,
  watchHurt,
  type RelaySession,
} from '@immunity-wars/session';
import type { PlayerRef, ViewState } from '@immunity-wars/session';
import {
  AboutScreen,
  ConnectionLost,
  CrashScreen,
  DifficultyScreen,
  ModeScreen,
  modeIsOpen,
  shouldChooseMode,
  ErrorBoundary,
  HelpScreen,
  LibraryScreen,
  LobbyScreen,
  NavHost,
  logLinesOf,
  ChaptersScreen,
  OutbreaksScreen,
  badgeLabel,
  starLabel,
  PauseSheet,
  TutorProvider,
  PlayScreen,
  ResultScreen,
  SaveFailedNotice,
  SettingsScreen,
  TitleScreen,
  ClassJoinScreen,
  type ClassJoinRefusal,
  UsageAsk,
  TogetherScreen,
  UpdateDot,
  chapterStart,
  resumeAt,
  updatesComeFromTheStore,
  entryRefusal,
  refusalFromClose,
  t,
  MenuIcon,
  useNav,
  useNavLayerWith,
  type CrashCase,
  type HelpSectionKey,
  type LibraryView,
  type LobbyRoom,
  type SaveSummary,
  setLocale,
} from '@immunity-wars/ui';
import { COLOUR, KitButton, kitAudio } from '@immunity-wars/ui/kit';
import { encodeUsage, type UsageKey } from '@immunity-wars/protocol';
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import {
  LOCALES,
  SOUND_SETTINGS,
  TEXT_SIZES,
  applyLanguage,
  applySound,
  applyTextSize,
  applyVibration,
  browserStore,
  readSettings,
  writeSettings,
  type Locale,
  type Settings,
  type SoundSetting,
  type TextSize,
} from './settings';
import { prepareLanguage } from './language';
import { clearRejoin, readRejoin, writeRejoin, type RejoinRecord } from './rejoin';
import { addBadges, readBadges } from './badges';
import { readPlayed, writePlayed } from './played';
import { UsageCounts, countUrlOf, outcomeOf, type SendOutcome } from './usage';
import { readChaptersDone, writeChaptersDone } from './lessonPlace';
import { isUnlocked, readUnlocks } from './unlocks';
import {
  browserUpdates,
  lookForNewer,
  newerIsWaiting,
  startServiceWorker,
  takeWaitingVersion,
  updateNow,
  whenNewerWaits,
} from './serviceWorker';
import { STORE_LINK } from './storeLink';
import { ClassProjector } from './classProjector';
import { CLASS_BUILD, CLASS_TEACHER, CLASS_URL, Classroom, type JoinOutcome } from './classroom';
import { TUTOR_BUILD, fetchTutor } from './tutor';
import { offeredModes, offeredScenarios, storyOf } from './uatModes';
import {
  ReportActionLog,
  buildUatReport,
  downloadUatReport,
  parseUatReport,
  resumeReportState,
  type UatReport,
} from './uatReport';
import { UatReportBanner, UatReportModal } from './UatReportModal';

const TUTOR = TUTOR_BUILD ? fetchTutor() : null;
/** The oval board's play screen, in the UAT build alone: null, and not built, everywhere else.
    The mode is read here and not from `tutor.ts`, so that the build can see there is nothing to make. */
const OvalPlay =
  import.meta.env.MODE === 'uat'
    ? lazy(() => import('./oval/OvalPlay').then((m) => ({ default: m.OvalPlay })))
    : null;
const OFFERED_MODES = offeredModes(TUTOR_BUILD);
const OFFERED_SCENARIOS = offeredScenarios(TUTOR_BUILD);
/** THE SCHOOL PILOT (15 December 2026): on the test builds only; `classroom.ts` says what it sends. */
const CLASSROOM = CLASS_URL !== null ? new Classroom(CLASS_URL, browserStore()) : null;

const SAVE_ID = 'autosave';
/** The Settings switch for the counts of play: never asked reads as off. */
const USAGE_SWITCH = ['off', 'on'] as const;
const storage = new IndexedDbStorage();
/**
 * WHERE THE RELAY IS (P3.5): the deployed one, unless a build names another. A development relay is
 * `ws://127.0.0.1:8787`, named with `VITE_RELAY_URL` when the dev server is started.
 *
 * The game's name is immunity-wars.flameofprometheus.com since 18 December 2026. Every Android app before
 * store build code 5 has wss://immunity-wars.kartikchaudhary.com/relay built in, and that name is
 * kept on the same relay (packages/server/deploy/README.md, "The move to flameofprometheus.com").
 */
/**
 * WHETHER THIS BUILD MAKES ROOMS FOR ANOTHER BODY (docs/LOOK_PLAN.md section 84): only a build
 * named with `VITE_OTHER_BODY_ROOMS=1`, whose `VITE_RELAY_URL` is a relay started to hold them. The
 * public relay does not, so the public app and every other build never offer one.
 */
const OTHER_BODY_ROOMS = TUTOR_BUILD && import.meta.env.VITE_OTHER_BODY_ROOMS === '1';

const RELAY_URL =
  import.meta.env.VITE_RELAY_URL ?? 'wss://immunity-wars.flameofprometheus.com/relay';

/** Why something to do with a room was refused, as the relay's code and, for some, a name. */
interface Refusal {
  code: string;
  detail?: string;
}

/**
 * UPDATE NOW (FINDINGS #93): take the newer version this phone has downloaded, or is downloading, and
 * reload into it. Offered under a version refusal, under a game a newer version saved, and when a
 * newer version is ready.
 *
 * THE ANDROID APP (docs/LOOK_PLAN.md §28, step 4) has nothing downloading into it: a reload would
 * bring back the same version, and the server would refuse it again. Its updates come from Google
 * Play, so it opens the game's page there.
 */
const ANDROID = import.meta.env.MODE === 'android';
updatesComeFromTheStore(ANDROID);
const update = (): void => {
  if (ANDROID) {
    window.location.href = STORE_LINK;
    return;
  }
  void updateNow(browserUpdates(), () => window.location.reload());
};

/** The version this build is released as, named by the deploy script; null for any other build. */
const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? null;
/** Separate UAT build stamp so reports name the exact commit without triggering counts of play. */
const UAT_BUILD = import.meta.env.VITE_UAT_BUILD ?? import.meta.env.MODE;

const refusalOfEntry = (e: unknown): Refusal => ({
  code: e instanceof RelayError ? entryRefusal(e.code, e.closeCode) : 'unreachable',
});
// The preference store is read once, synchronously, before the first render (settings.ts says
// why); a write that fails keeps the in-memory value for the session. The text size is applied
// to the root here, before the first paint, so the first frame is already at the chosen size.
const prefStore = browserStore();
const initialSettings = readSettings(prefStore);
const initialPlayed = readPlayed(prefStore).played;
const initialChaptersDone = readChaptersDone(prefStore);
applyTextSize(initialSettings.textSize);
applySound(initialSettings.sound, kitAudio);
applyVibration(initialSettings.vibration, kitAudio);

/**
 * THE COUNTS OF PLAY (docs/LOOK_PLAN.md §43; `usage.ts` says what is tallied and when anything is
 * sent). One increment is one small request to the game's own server: a key from a fixed list and
 * nothing else, with no cookie and no referrer.
 *
 * ONLY A RELEASED BUILD SENDS. A build the deploy or the Android scripts made carries its version;
 * any other is a build for testing, and the walks and audits that play it would otherwise be
 * counted as players. `VITE_COUNT_URL` names a place to send to, for a development relay.
 */
const COUNT_URL =
  import.meta.env.VITE_COUNT_URL ?? (APP_VERSION !== null ? countUrlOf(RELAY_URL) : null);
const sendCount = async (key: UsageKey): Promise<SendOutcome> => {
  if (COUNT_URL === null) return 'later';
  try {
    const res = await fetch(COUNT_URL, {
      method: 'POST',
      body: encodeUsage(key),
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    });
    return outcomeOf(res.status);
  } catch {
    return 'later';
  }
};
const usage = new UsageCounts(prefStore, sendCount);
// What waited from the last time the app was open, and whatever waits when the network comes back.
void usage.flush();
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void usage.flush();
  });
}
applyLanguage(initialSettings.language);
setLocale(initialSettings.language);

type Screen =
  | { name: 'title' }
  | { name: 'difficulty' }
  /** How to play (docs/LOOK_PLAN.md section 52): shown only when there is more than one mode. */
  | { name: 'mode' }
  /** A room for another body (section 84): which body, before the room is made, on UAT only. */
  | { name: 'modeTogether'; playerName: string }
  /** The guided game's chapters (ruled 16 October 2026): one button each, done, next, or locked. */
  | { name: 'chapters' }
  /** Real outbreaks (section 86): the scenarios offered, on UAT only. */
  | { name: 'outbreaks' }
  | { name: 'play' }
  /** `together`: the game was played together, and the Result offers another game together. */
  | {
      name: 'result';
      finalView: ViewState;
      difficulty: string;
      together: boolean;
      /** A real outbreak's stars, met or not, and where its figures come from (section 86). */
      scenario?: {
        id: string;
        stars: readonly { label: string; met: boolean; group?: 'patient' | 'town' | 'both' }[];
        sources: readonly { cite: string; url: string }[];
        prevented: number | null;
        badges: readonly {
          id: string;
          name: string;
          tell: string;
          now: boolean;
          before: boolean;
        }[];
      };
    }
  /** Settings. Opened over a paused game, the game stays mounted underneath (hidden), so nothing
   *  about the session, the selection or a queued dialog is disturbed. Where closing returns to is
   *  the navigation stack's, not this type's (docs/for-P2.7.md §9, ruling 9): the screen used to
   *  carry a one-hop `from`, which is why a page two levels down closed straight to the title. */
  | { name: 'settings' }
  /** How to play: the index (section null) or one section. */
  | { name: 'help'; section: HelpSectionKey | null }
  /** The disease library: its index, a card over it, or the why section. Its door is the
   *  Title (APP_FLOW; ruled 8 September 2026); from play it is reached only by a Help link. */
  | { name: 'library'; view: LibraryView }
  /** About: credits, recognition, privacy, licence. The Title is its only door, and unlike the
   *  other three slots it has no reason to open over a paused game. */
  | { name: 'about' }
  /** Play together (P3.7 piece A): a name, then create a room or join one by its code. */
  | { name: 'together'; rejoin: boolean }
  /** The room before its game starts. A base, like Play, and the back gesture there does nothing:
   *  leaving a room is a decision made with its own button, never a gesture made by accident. */
  | { name: 'lobby' }
  /** THE SCHOOL PILOT: joining a class, and the teacher's projector. Test builds only. */
  | { name: 'class' }
  | { name: 'classProjector' };

function organDisplayName(o: string): string {
  return String((ORGANS as Record<string, { name?: unknown }>)[o]?.name ?? o);
}

function resultOf(v: ViewState): { won: boolean; lossOrgan: string | null } {
  const lost = v['lost'] as { organ?: unknown } | null | undefined;
  return {
    won: v['won'] === true,
    lossOrgan: lost && typeof lost.organ === 'string' ? organDisplayName(lost.organ) : null,
  };
}

/** The screens the floating close says Close on returning to, rather than Back (ruling 9). */
const isMainScreen = (s: Screen): boolean =>
  s.name === 'title' || s.name === 'play' || s.name === 'result';

function App({
  onPlayingChange,
}: {
  onPlayingChange: (playing: boolean, together: boolean) => void;
}): ReactElement {
  // THE NAVIGATION STACK (docs/for-P2.7.md §9 ruling 9, §10 piece 1): every close returns to the
  // level it came from. The shell pushes and resets screens; layers register themselves.
  const nav = useNav<Screen>({ name: 'title' }, isMainScreen);
  const screen = nav.screen;
  const navLayers = useMemo(
    () => ({ openLayer: nav.openLayer, closeLayer: nav.closeLayer }),
    [nav.openLayer, nav.closeLayer],
  );
  const [save, setSave] = useState<SaveSummary | null>(null);
  const [paused, setPaused] = useState(false);
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const saveSettings = (s: Settings): void => {
    // A language not yet loaded is loaded first; the row stays as it was until it is there.
    if (s.language !== settings.language) {
      void prepareLanguage(s.language).then((ok) => {
        if (ok) commitSettings(s);
      });
      return;
    }
    commitSettings(s);
  };
  const commitSettings = (s: Settings): void => {
    setSettings(s);
    applyTextSize(s.textSize);
    applySound(s.sound, kitAudio);
    applyVibration(s.vibration, kitAudio);
    applyLanguage(s.language);
    setLocale(s.language);
    writeSettings(prefStore, s);
  };
  // Whether a game is under way, reported up so the crash screen can tell case A from case B.
  // A ref in the parent rather than state here: this must survive the tree that threw.
  useEffect(() => {
    onPlayingChange(sessionRef.current !== null, roomRef.current !== null);
  });
  /** The session said an autosave failed. Shown once and dismissable; see SaveFailedNotice. */
  const [saveFailed, setSaveFailed] = useState(false);
  // Whether this device has ever finished a game or the guided game's lesson: the title's offer of
  // the guided game and the difficulty screen's recommendation both ask it.
  const [played, setPlayed] = useState(initialPlayed);
  /** What the player has answered about the counts of play: not asked yet, yes, or no. */
  const [usageChoice, setUsageChoice] = useState(usage.choice);
  /**
   * One id per game, so a new game is a new play screen. Without it the screen is reused and its
   * per-game memory — the view it last saw, where a guided game's player had got to — carries into
   * the next game (§21).
   */
  const [gameId, setGameId] = useState(0);
  const sessionRef = useRef<LocalSession | RelaySession | null>(null);
  const difficultyRef = useRef<string>('training');
  /** The mode a new game alone plays: the standard game, or on UAT one of the hidden three. */
  const modeRef = useRef<string>('standard');

  /**
   * PLAYING TOGETHER (P3.7 piece A). The room, and what is needed to come back to it, live in
   * memory only: the name is typed every time (ruling 2), so nothing about a room outlives the page.
   * `roomRef` is the room this shell is listening to; a room it has let go of is ignored, so its
   * closing is never shown as a lost connection.
   */
  const roomRef = useRef<RelayRoom | null>(null);
  const entryRef = useRef<{ name: string; code: string; self: PlayerRef } | null>(null);
  const [entering, setEntering] = useState<{ busy: boolean; refusal: Refusal | null }>({
    busy: false,
    refusal: null,
  });
  /** Each attempt to enter a room is numbered, so one that finishes after the player gave up on it
   *  (closed the screen, or tried again) is closed rather than taking them into a room. */
  const attemptRef = useRef(0);
  const screenRef = useRef<Screen>(nav.screen);
  screenRef.current = nav.screen;
  const [lobby, setLobby] = useState<{ room: LobbyRoom; me: number } | null>(null);
  const [lobbyRefusal, setLobbyRefusal] = useState<Refusal | null>(null);
  const [connectionLost, setConnectionLost] = useState(false);
  /**
   * THE TABLE'S FIXED MESSAGES said in this room so far (protocol v3), kept here and not by the play
   * screen so a reconnect, which gives the game a new screen, does not lose them. In memory only,
   * and gone with the room.
   */
  const [tableSaid, setTableSaid] = useState<
    { at: number; from: number; message: string; about?: string | undefined }[]
  >([]);
  const reconnectingRef = useRef(false);
  const [reconnecting, setReconnecting] = useState(false);
  /** THE ROOM THIS DEVICE WAS IN (piece C, ruling (a)): offered on the Title after the app closed. */
  const [rejoin, setRejoin] = useState<RejoinRecord | null>(() =>
    readRejoin(prefStore, Date.now()),
  );
  const forgetRoom = (): void => {
    clearRejoin(prefStore);
    setRejoin(null);
  };

  const refreshSave = (): void => {
    void storage
      .get(SAVE_ID)
      .then((s) => {
        if (!s) {
          setSave(null);
          return;
        }
        const st = s.state as Record<string, unknown>;
        // A game a newer version saved is said, and not offered to continue (step 4, saveFit.ts).
        const newer = !canContinue(saveFit(s));
        setSave({
          difficulty: String(st['difficulty'] ?? ''),
          turn: Number(st['turn'] ?? 0),
          ...(newer ? { blocked: 'newer' as const } : {}),
        });
      })
      .catch(() => setSave(null));
  };

  useEffect(refreshSave, []);

  // THE TITLE TAKES A NEWER VERSION (FINDINGS #93, ruled 30 September 2026): whenever one has finished
  // downloading, whether before the title appeared or while it shows. On the title ONLY: a reload in a
  // game would drop a game played together, so a newer version waits for the player to come back here.
  const onTitle = screen.name === 'title';
  useEffect(() => {
    if (!onTitle) return undefined;
    const container = browserUpdates();
    const take = (): void => {
      void takeWaitingVersion(container, () => window.location.reload());
    };
    take();
    return whenNewerWaits(container, take);
  }, [onTitle]);

  // A NEWER VERSION IS READY (ruled 3 October 2026): off the title, said by a dot on the game's menu
  // and in the menu, and in About, so a player in the middle of a game hears of it and chooses when.
  // Web builds only: the Android app has no service worker, and its updates come from the store.
  const [newerReady, setNewerReady] = useState(false);
  useEffect(() => {
    if (import.meta.env.MODE === 'android' || TUTOR_BUILD || CLASS_BUILD || !import.meta.env.PROD)
      return undefined;
    const container = browserUpdates();
    void newerIsWaiting(container).then((waiting) => {
      if (waiting) setNewerReady(true);
    });
    return whenNewerWaits(container, () => setNewerReady(true));
  }, []);

  /**
   * THE SHELL LISTENS FOR THE NOTICE, not PlayScreen, because the warning outlives any one
   * screen: a player who opens Settings after it appears has not stopped being unable to save.
   * The subscription is never unsubscribed by hand — `dispose()` clears every listener.
   */
  const watchForSaveFailure = (session: LocalSession): LocalSession => {
    session.subscribe((e) => {
      if (e.kind === 'notice' && e.notice === 'save-failed') setSaveFailed(true);
    });
    if (TUTOR_BUILD && reportLogRef.current !== null) {
      reportLogRef.current.attach(session);
    }
    return session;
  };

  /** The player asked for the board as it was, until the app is opened again. */
  const [oldBoard, setOldBoard] = useState(false);
  /** UAT-only issue report state (`TUTOR_BUILD` only; never active in public or store builds). */
  const reportLogRef = useRef<ReportActionLog | null>(TUTOR_BUILD ? new ReportActionLog() : null);
  const reportFileRef = useRef<HTMLInputElement | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<UatReport | null>(null);

  const openReportDialog = (): void => {
    if (!TUTOR_BUILD) return;
    setReportError(null);
    setPaused(false);
    setReportOpen(true);
  };

  const triggerOpenReportFile = (): void => {
    if (!TUTOR_BUILD) return;
    setReportError(null);
    reportFileRef.current?.click();
  };

  const handleReportFile = (file: File | undefined): void => {
    if (!TUTOR_BUILD || !file) return;
    void file.text().then((raw) => {
      const parsed = parseUatReport(raw);
      if (!parsed.ok) {
        setReportError(t('uatReport.badFile'));
        return;
      }
      const resumed = resumeReportState(parsed.report.state);
      if (!resumed.ok) {
        setReportError(t('uatReport.badFile'));
        return;
      }
      scenarioRef.current = null;
      reportLogRef.current?.clear();
      difficultyRef.current = parsed.report.difficulty;
      setGameId((n) => n + 1);
      sessionRef.current = watchForSaveFailure(resumed.session);
      setActiveReport(parsed.report);
      setReportError(null);
      setGuided(false);
      setPaused(false);
      nav.reset({ name: 'play' });
    });
  };

  const startNew = (difficulty: string): void => {
    scenarioRef.current = null;
    setActiveReport(null);
    reportLogRef.current?.clear();
    difficultyRef.current = difficulty;
    setGameId((n) => n + 1);
    // A mode beyond the standard game is played from the packs it names (queue Q20): on UAT
    // only, where the three hidden modes are offered (docs/LOOK_PLAN.md section 83).
    const mode = MODES.find((m) => m.id === modeRef.current);
    const pool = mode && mode.id !== 'standard' ? poolFor(mode.packs) : undefined;
    sessionRef.current = watchForSaveFailure(
      LocalSession.createGame(
        { difficulty, ...(pool ? { pool } : {}) },
        { storage, saveId: SAVE_ID },
      ),
    );
    setPaused(false);
    nav.reset({ name: 'play' });
  };

  /**
   * A REAL OUTBREAK (section 86): a scenario on its own dice, never saved, like the lesson. Its
   * stars are read off the game when it ends; one of them asks whether an organ was ever hurt,
   * which a finished game cannot say, so the session is watched for it from the start.
   */
  const scenarioRef = useRef<{ def: ScenarioDef; hurt: () => ReadonlySet<string> } | null>(null);
  const startScenarioGame = (id: string): void => {
    const def = SCENARIOS.find((s) => s.id === id);
    if (def === undefined) return;
    const session = startScenario(def, { storage, saveId: SAVE_ID });
    scenarioRef.current = { def, hurt: watchHurt(session) };
    setActiveReport(null);
    reportLogRef.current?.clear();
    difficultyRef.current = def.difficulty;
    setGameId((n) => n + 1);
    sessionRef.current = watchForSaveFailure(session);
    setGuided(false);
    setPaused(false);
    nav.reset({ name: 'play' });
  };

  /**
   * THE GUIDED GAME (stage L6, `docs/LOOK_PLAN.md` §18 and §19): an Easy game handed the lesson's
   * turns and its dice. While the rails last nothing is saved, so a lesson that is left starts
   * again; when they end, the game is the player's own and is saved like any other.
   */
  const [guided, setGuided] = useState(false);
  /**
   * THE CHAPTERS (step 3, `docs/LOOK_PLAN.md` §28): how many this device has done, and where the
   * lesson the player is in began. A player coming back begins at the chapter after the last one
   * done; the game is played to it again on the lesson's dice, since a game on rails is not saved.
   */
  const [chaptersDone, setChaptersDone] = useState(initialChaptersDone);
  const [classMember, setClassMember] = useState(CLASSROOM?.member ?? null);
  const [classBusy, setClassBusy] = useState(false);
  const [classRefusal, setClassRefusal] = useState<ClassJoinRefusal | null>(null);
  const [guideStart, setGuideStart] = useState(resumeAt(LESSON, 0));
  const startGuided = (from = 0): void => {
    const c = Math.max(0, Math.min(from, LESSON.chapters.length - 1));
    const begin = (): LocalSession =>
      LocalSession.createGame(
        { difficulty: LESSON.difficulty, written: LESSON.turns.map((turn) => turn.arrive) },
        { storage, saveId: SAVE_ID, rails: { dice: seededDice(LESSON.seed) } },
      );
    const open = (session: LocalSession, at: number): void => {
      difficultyRef.current = LESSON.difficulty;
      setGameId((n) => n + 1);
      sessionRef.current = watchForSaveFailure(session);
      setGuideStart(resumeAt(LESSON, at));
      setGuided(true);
      setPaused(false);
      nav.reset({ name: 'play' });
    };
    if (c === 0) {
      open(begin(), 0);
      return;
    }
    const session = begin();
    void playLessonTo(session, LESSON, chapterStart(LESSON, c)).then((got) => {
      if (got.ok) {
        open(session, c);
        return;
      }
      // The lesson could not be played to the chapter: begin it again rather than lead a player
      // through a game that is not the one its sentences describe. A test holds this never happens.
      session.dispose();
      open(begin(), 0);
    });
  };
  const onChapter = (n: number): void => {
    writeChaptersDone(prefStore, n);
    setChaptersDone((was) => Math.max(was, n));
    // The most ever done, which the store has just been told: a chapter played again counts nothing.
    usage.chapters(readChaptersDone(prefStore));
    void CLASSROOM?.chapters(readChaptersDone(prefStore));
  };
  /**
   * THE PLAYER'S ANSWER about the counts of play, from the question or from Settings. A yes tallies
   * the chapters already done, so the lesson is counted from its start among those who say yes.
   */
  const answerUsage = (answer: 'yes' | 'no'): void => {
    usage.choose(answer, readChaptersDone(prefStore));
    setUsageChoice(usage.choice);
  };
  /**
   * THE QUESTION IS ASKED ONCE, and not of a newcomer on the very first screen: after a first
   * chapter of the lesson or a first finished game, when the player next stands on the title or
   * among the chapters.
   */
  const askUsage = usageChoice === 'unasked' && (chaptersDone >= 1 || played);
  /**
   * THE SETTINGS SWITCH ASKS THE SAME QUESTION. Turning it on does not turn it on: it opens the
   * question, and only a yes there does. So nobody says yes without having been told, in full, what
   * a yes does, wherever they say it. Turning it off needs no question.
   */
  const [usageAsking, setUsageAsking] = useState(false);
  const endGuide = (how: 'finished' | 'declined' | 'left' | 'parted'): void => {
    setGuided(false);
    if (how === 'declined') {
      // THE LESSON DONE, AND ITS GAME NOT TAKEN ON (16 October 2026: "When the last chapter ends,
      // you have the option to finish the game"). Every chapter is done; the lesson's game is
      // dropped, as a lesson left is, so a game saved before it is kept.
      writePlayed(prefStore);
      setPlayed(true);
      onChapter(LESSON.chapters.length);
      quitToTitle();
      nav.push({ name: 'chapters' });
      return;
    }
    if (how === 'left') {
      // Nothing of a lesson is saved, so leaving it is dropping it, and the player is back among
      // its chapters, where they chose it: the one after the last done is the next one.
      quitToTitle();
      nav.push({ name: 'chapters' });
      return;
    }
    // Finished, or the game went its own way: either way it is the player's own from here.
    const s = sessionRef.current;
    if (s instanceof LocalSession) void s.endRails().then(refreshSave);
    if (how === 'finished') {
      // The lesson has been played to its end on this phone: the title offers a new game first,
      // and the last chapter is done. It has no card of its own between chapters to say so.
      writePlayed(prefStore);
      setPlayed(true);
      onChapter(LESSON.chapters.length);
    }
  };

  const continueSave = (): void => {
    setGameId((n) => n + 1);
    void storage.get(SAVE_ID).then((s) => {
      if (!s) {
        refreshSave();
        return;
      }
      const st = s.state as Record<string, unknown>;
      let resumed: LocalSession;
      try {
        resumed = LocalSession.fromSave(s, { storage, saveId: SAVE_ID });
      } catch (e) {
        // Not continued, and said on the title; the save is left as it is, and New game replaces
        // it. Before step 4 a save that would not open left Continue doing nothing at all.
        setSave((was) =>
          was ? { ...was, blocked: e instanceof SaveTooNew ? 'newer' : 'unreadable' } : was,
        );
        return;
      }
      difficultyRef.current = String(st['difficulty'] ?? 'training');
      sessionRef.current = watchForSaveFailure(resumed);
      setPaused(false);
      nav.reset({ name: 'play' });
    });
  };

  /** Lets go of the room: the connection closes and the member is AWAY, not gone (ruling 4). */
  const dropRoom = (): void => {
    const room = roomRef.current;
    roomRef.current = null;
    room?.close();
    setLobby(null);
    setLobbyRefusal(null);
    setConnectionLost(false);
    setTableSaid([]);
  };

  /** In a room: its lobby now, and its game the moment the captain starts it. */
  const attach = (room: RelayRoom, name: string): void => {
    // Back in the same room (a reconnect or a rejoin) keeps what was said; another room starts afresh.
    if (entryRef.current?.code !== room.code) setTableSaid([]);
    roomRef.current = room;
    entryRef.current = { name, code: room.code, self: room.self };
    // Kept on the device while the player is in the room, so a phone that closes the app does not
    // cost them their place (ruling (a)); `rejoin.ts` says what is kept and for how long.
    writeRejoin(prefStore, room.code, room.self, Date.now());
    setRejoin(readRejoin(prefStore, Date.now()));
    setEntering({ busy: false, refusal: null });
    setLobbyRefusal(null);
    setConnectionLost(false);
    if (room.room) setLobby({ room: room.room, me: room.id });
    room.subscribe((e) => {
      if (roomRef.current !== room) return;
      if (e.kind === 'room') {
        setLobby({ room: e.room, me: room.id });
        // ANOTHER GAME IN THE SAME ROOM (v5): the captain has taken the room back to its lobby, so
        // everyone still on the Result goes there, and the next game will follow as the first did.
        if (e.room.phase === 'lobby' && screenRef.current.name === 'result') {
          awaitGame(room);
          nav.reset({ name: 'lobby' });
        }
      } else if (e.kind === 'said')
        setTableSaid((l) => [
          ...l,
          { at: Date.now(), from: e.from, message: e.message, about: e.about },
        ]);
      else if (e.kind === 'refused')
        setLobbyRefusal(
          e.detail === undefined ? { code: e.code } : { code: e.code, detail: e.detail },
        );
      else {
        // The lobby says the connection was lost; a close with a reason of its own (another
        // screen took this place, or the versions differ) says that reason as well.
        setConnectionLost(true);
        const why = refusalFromClose(e.code);
        setLobbyRefusal(why === 'closed' ? null : { code: why });
      }
    });
    awaitGame(room);
    // A game under way is the play screen's, which follows as soon as the board arrives; showing
    // the lobby first would flash a room that has already started.
    if (room.room?.phase !== 'playing') nav.reset({ name: 'lobby' });
  };

  /** The room's game, the moment its first view arrives; after a rematch (v5), the next one's. */
  const awaitGame = (room: RelayRoom): void => {
    void room.session().then((s) => {
      if (roomRef.current !== room) return;
      difficultyRef.current = String(s.getView().game['difficulty'] ?? 'training');
      setGameId((n) => n + 1);
      sessionRef.current = s;
      setPaused(false);
      nav.reset({ name: 'play' });
    });
  };

  /** Refusals that mean the room is gone, or has no place for this player: forget it. */
  const goneFor = (refusal: Refusal): boolean =>
    refusal.code === 'noSuchRoom' || refusal.code === 'gameEnded' || refusal.code === 'lobbyClosed';

  const enter = (name: string, attempt: () => Promise<RelayRoom>, rejoining = false): void => {
    const n = (attemptRef.current += 1);
    setEntering({ busy: true, refusal: null });
    attempt().then(
      (room) => {
        if (n !== attemptRef.current || screenRef.current.name !== 'together') {
          room.close();
          return;
        }
        attach(room, name);
      },
      (e: unknown) => {
        const refusal = refusalOfEntry(e);
        if (rejoining && goneFor(refusal)) forgetRoom();
        if (n === attemptRef.current) setEntering({ busy: false, refusal });
      },
    );
  };

  /** RECONNECT IS A CHOICE (ruling 4): nothing rejoins by itself. The same code and the same
   *  `self` bring the member back, with any seats still theirs. */
  const reconnect = (): void => {
    const e = entryRef.current;
    if (!e || reconnectingRef.current) return;
    reconnectingRef.current = true;
    setReconnecting(true);
    setLobbyRefusal(null);
    RelayRoom.join({ url: RELAY_URL, code: e.code, name: e.name, self: e.self })
      .then(
        (room) => attach(room, e.name),
        (err: unknown) => {
          const refusal = refusalOfEntry(err);
          if (goneFor(refusal)) forgetRoom();
          setLobbyRefusal(refusal);
        },
      )
      .finally(() => {
        reconnectingRef.current = false;
        setReconnecting(false);
      });
  };

  /** LEAVING GIVES THE SEATS BACK: the message goes first, then the connection closes. */
  const leaveRoom = (): void => {
    const room = roomRef.current;
    roomRef.current = null;
    entryRef.current = null;
    forgetRoom();
    if (room) void room.leave().then(() => room.close());
    dropRoom();
    nav.reset({ name: 'title' });
  };

  /** From the Result of a game played together: leaves the room, then goes to Play together. */
  const leaveThenTogether = (): void => {
    const room = roomRef.current;
    roomRef.current = null;
    entryRef.current = null;
    if (room) void room.leave().then(() => room.close());
    dropRoom();
    openTogether();
  };

  /** Does something to the room, clearing the last refusal, which was about something else. */
  const inRoom = (f: (room: RelayRoom) => void): void => {
    setLobbyRefusal(null);
    if (roomRef.current) f(roomRef.current);
  };

  const quitToTitle = (): void => {
    // Quit KEEPS the save (APP_FLOW ruling 4) — the session is simply dropped. A game played
    // together is closed, not left: the player is away and their seats wait for them.
    sessionRef.current = null;
    dropRoom();
    setPaused(false);
    refreshSave();
    nav.reset({ name: 'title' });
  };

  const onGameEnd = (finalView: ViewState): void => {
    // A REAL OUTBREAK was never saved, so its end must not delete the game the player has saved.
    const sc = scenarioRef.current;
    if (sc !== null) {
      // The town's choices, read before the session goes (queue Q50): the stars and badges for the
      // town are read from them, and the result says what they changed.
      const outbreak = sessionRef.current?.getView().queries.outbreak;
      const result = scenarioStars(sc.def, finalView, sc.hurt(), outbreak);
      const earned = scenarioBadges(sc.def, finalView, outbreak);
      const before = addBadges(prefStore, sc.def.id, earned) ?? [];
      sessionRef.current = null;
      nav.reset({
        name: 'result',
        finalView,
        difficulty: difficultyRef.current,
        together: false,
        scenario: {
          id: sc.def.id,
          stars: sc.def.stars.map((star, k) => ({
            label: starLabel(star),
            met: result.met[k] === true,
            ...(star.group !== undefined ? { group: star.group } : {}),
          })),
          sources: sc.def.sources ?? [],
          prevented: outbreak !== undefined ? outbreak.prevented : null,
          badges: (sc.def.badges ?? []).map((b) => ({
            id: b.id,
            ...badgeLabel(b),
            now: earned.includes(b.id) && !before.includes(b.id),
            before: before.includes(b.id),
          })),
        },
      });
      return;
    }
    // A FIRST GAME IS ONE YOU HAVE FINISHED (§21). Written here rather than at the start, so a
    // player who quits mid-game and comes back is still offered the guided game on the title.
    // Losing counts: Gate 1 says a loss is finishing.
    writePlayed(prefStore);
    setPlayed(true);
    // RESULT is the one place the autosave is deleted: Continue never offers a finished game. A game
    // played together never wrote it, so its end must not delete the single-player game it holds.
    const together = roomRef.current !== null;
    usage.game({
      together,
      difficulty: difficultyRef.current,
      won: resultOf(finalView).won,
    });
    // A class is told of a game played alone: a game together is a room's, not one student's.
    if (!together) void CLASSROOM?.game(resultOf(finalView).won);
    if (!together) {
      void storage.delete(SAVE_ID).catch(() => undefined);
      setSave(null);
    } else {
      // The game is over, so there is nothing to come back to after the app closes. The room itself
      // stays open while the player is on the Result, so the captain can start another game in it
      // (v5); Back to the title or Play together again leaves it.
      forgetRoom();
    }
    if (!together) dropRoom();
    sessionRef.current = null;
    nav.reset({ name: 'result', finalView, difficulty: difficultyRef.current, together });
  };

  /**
   * LEAVING A GAME PLAYED TOGETHER (piece D), from the pause menu: the seats go back to the table and
   * the room is forgotten on this device. Not the same as Back to the title, which closes the game
   * and keeps the player's place (piece C).
   */
  const leaveGame = (): void => {
    sessionRef.current = null;
    setPaused(false);
    leaveRoom();
    refreshSave();
  };

  const deleteSave = (): void => {
    // The one thing that persists on the player's path (for-P2.6.md, PROPOSAL 2, "what reset
    // resets"): the autosave. Settings stay, and the confirm said so.
    void storage
      .delete(SAVE_ID)
      .catch(() => undefined)
      .then(() => {
        setSave(null);
        refreshSave();
      });
  };

  const settingsScreen = (overPlay: boolean): ReactElement => (
    <>
      {usageAsking ? (
        <UsageAsk
          onAnswer={(answer) => {
            setUsageAsking(false);
            answerUsage(answer);
          }}
        />
      ) : null}
      {settingsCard(overPlay)}
    </>
  );
  const settingsCard = (overPlay: boolean): ReactElement => (
    <SettingsScreen
      textSize={settings.textSize}
      textSizes={TEXT_SIZES}
      language={settings.language}
      languages={LOCALES}
      sound={settings.sound}
      sounds={SOUND_SETTINGS}
      vibration={settings.vibration}
      vibrations={SOUND_SETTINGS}
      // Never asked reads as off: nothing is sent until the player says yes.
      usage={usageChoice === 'yes' ? 'on' : 'off'}
      usages={USAGE_SWITCH}
      onChoose={(row, v) => {
        if (row === 'usage') {
          if (v === 'on') setUsageAsking(usageChoice !== 'yes');
          else answerUsage('no');
          return;
        }
        saveSettings(
          row === 'textSize'
            ? { ...settings, textSize: v as TextSize }
            : row === 'sound'
              ? { ...settings, sound: v as SoundSetting }
              : row === 'vibration'
                ? { ...settings, vibration: v as SoundSetting }
                : { ...settings, language: v as Locale },
        );
      }}
      deleteSaveBlock={overPlay ? 'inPlay' : save ? null : 'none'}
      // THE GUIDED GAME, to be played again: not from inside a game.
      guide={{
        block: overPlay ? 'inPlay' : null,
        onOpen: () => nav.push({ name: 'chapters' }),
      }}
      onDeleteSave={deleteSave}
    />
  );

  const helpScreen = (section: HelpSectionKey | null): ReactElement => (
    <HelpScreen
      section={section}
      onOpen={(s) => nav.push({ name: 'help', section: s })}
      onNext={(s) => nav.replace({ name: 'help', section: s })}
      onWhy={(entry) => nav.push({ name: 'library', view: { kind: 'why', entry } })}
      onLibrary={() => nav.push({ name: 'library', view: { kind: 'index' } })}
    />
  );

  const libraryScreen = (view: LibraryView): ReactElement => (
    <LibraryScreen
      view={view}
      onView={(v) => nav.push({ name: 'library', view: v })}
      onHelp={(section) => nav.push({ name: 'help', section })}
    />
  );

  /** Play together, fresh: no refusal left over from an earlier try. */
  /**
   * New game: the screen that picks how to play when there is more than one way (section 52),
   * and otherwise straight to the difficulty, as before it existed.
   */
  const newGame = (): void => {
    modeRef.current = 'standard';
    nav.push(shouldChooseMode('alone', OFFERED_MODES) ? { name: 'mode' } : { name: 'difficulty' });
  };

  const openTogether = (): void => {
    attemptRef.current += 1;
    setEntering({ busy: false, refusal: null });
    nav.push({ name: 'together', rejoin: false });
  };

  /** Back to the room this device was in, the name typed again (piece C, rulings (a) and 2). */
  const openRejoin = (): void => {
    attemptRef.current += 1;
    setEntering({ busy: false, refusal: null });
    nav.push({ name: 'together', rejoin: true });
  };

  /** A game sits under the current screen: Settings, Help or the library opened over it. */
  const underPlay = nav.stack.entries.some((e) => e.kind === 'screen' && e.screen.name === 'play');

  // THE PAUSE MENU is a layer on the stack. The back gesture at the bottom of Play opens it
  // (APP_FLOW ruling 1), and Settings or How to play opened from it close back to it (ruling 9).
  useNavLayerWith(navLayers, 'pause', paused, () => setPaused(false));

  const renderScreen = (): ReactElement => {
    if (!underPlay && screen.name === 'settings') return settingsScreen(false);
    if (!underPlay && screen.name === 'library') return libraryScreen(screen.view);
    if (!underPlay && screen.name === 'help') return helpScreen(screen.section);
    if (screen.name === 'class' && CLASSROOM) {
      return (
        <ClassJoinScreen
          member={classMember}
          busy={classBusy}
          refusal={classRefusal}
          onJoin={(code) => {
            setClassBusy(true);
            setClassRefusal(null);
            void CLASSROOM.join(code, readChaptersDone(prefStore)).then((got: JoinOutcome) => {
              setClassBusy(false);
              setClassMember(CLASSROOM.member);
              if (got !== 'joined') setClassRefusal(got);
            });
          }}
          onLeave={() => {
            CLASSROOM.leave();
            setClassMember(null);
          }}
          onTeach={CLASS_TEACHER ? () => nav.push({ name: 'classProjector' }) : null}
        />
      );
    }
    if (screen.name === 'classProjector' && CLASSROOM) {
      return <ClassProjector classroom={CLASSROOM} chapters={LESSON.chapters} />;
    }
    if (screen.name === 'about')
      return <AboutScreen version={APP_VERSION} onUpdate={newerReady ? update : null} />;

    if (screen.name === 'title') {
      return (
        <>
          {saveFailed ? <SaveFailedNotice onDismiss={() => setSaveFailed(false)} /> : null}
          {askUsage ? <UsageAsk onAnswer={answerUsage} /> : null}
          <TitleScreen
            save={save}
            onContinue={continueSave}
            onNewGame={newGame}
            onLearn={() => nav.push({ name: 'chapters' })}
            learnFirst={!played}
            onTogether={openTogether}
            onClass={CLASSROOM ? () => nav.push({ name: 'class' }) : null}
            onOutbreaks={
              OFFERED_SCENARIOS.length > 0 ? () => nav.push({ name: 'outbreaks' }) : null
            }
            rejoin={roomRef.current === null && rejoin !== null ? { code: rejoin.code } : null}
            onRejoin={openRejoin}
            onSettings={() => nav.push({ name: 'settings' })}
            onHelp={() => nav.push({ name: 'help', section: null })}
            onAbout={() => nav.push({ name: 'about' })}
            onUpdate={update}
            onReport={TUTOR_BUILD ? openReportDialog : null}
            onBoardLab={
              TUTOR_BUILD
                ? () => {
                    window.location.href = '/boards.html';
                  }
                : null
            }
          />
        </>
      );
    }

    if (screen.name === 'outbreaks') {
      return (
        <OutbreaksScreen
          scenarios={OFFERED_SCENARIOS}
          onPlay={startScenarioGame}
          badgesEarned={readBadges(prefStore).earned}
        />
      );
    }

    if (screen.name === 'chapters') {
      return (
        <>
          {askUsage ? <UsageAsk onAnswer={answerUsage} /> : null}
          <ChaptersScreen
            chapters={LESSON.chapters}
            done={chaptersDone}
            replacesSave={save !== null}
            onPlay={startGuided}
          />
        </>
      );
    }

    if (screen.name === 'mode') {
      return (
        <ModeScreen
          players="alone"
          modes={OFFERED_MODES}
          // The unlock layer (docs/LOOK_PLAN.md section 52): a mode that plays a locked pack this
          // device has not unlocked is listed and cannot be pressed. No source fills the record
          // yet, so every locked pack reads as locked; there is none today.
          // On UAT every pack is open: it is our own build, behind our sign-in.
          isOpen={(m) => TUTOR_BUILD || modeIsOpen(m, (p) => isUnlocked(p, readUnlocks(prefStore)))}
          // Each mode offered is of the standard kind, started by its difficulty; one that names
          // its difficulty (the weakened body, Hard) starts at once.
          onChoose={(id) => {
            modeRef.current = id;
            const fixed = MODES.find((m) => m.id === id)?.difficulty;
            if (fixed) startNew(fixed);
            else nav.push({ name: 'difficulty' });
          }}
        />
      );
    }

    if (screen.name === 'modeTogether') {
      const name = screen.playerName;
      return (
        <ModeScreen
          players="together"
          modes={OFFERED_MODES}
          isOpen={(m) => TUTOR_BUILD || modeIsOpen(m, (p) => isUnlocked(p, readUnlocks(prefStore)))}
          onChoose={(id) => {
            nav.close();
            enter(name, () => RelayRoom.create({ url: RELAY_URL, name, mode: id }));
          }}
        />
      );
    }

    if (screen.name === 'difficulty') {
      return <DifficultyScreen hasSave={save !== null} firstGame={!played} onStart={startNew} />;
    }

    if (screen.name === 'together') {
      return (
        <TogetherScreen
          busy={entering.busy}
          refusal={entering.refusal}
          // A ROOM FOR ANOTHER BODY (section 84) is offered only by a build pointed at a relay
          // that holds them: the captain picks the body first, and the room is made for it.
          onCreate={(name) =>
            OTHER_BODY_ROOMS && shouldChooseMode('together', OFFERED_MODES)
              ? nav.push({ name: 'modeTogether', playerName: name })
              : enter(name, () => RelayRoom.create({ url: RELAY_URL, name }))
          }
          rejoinCode={screen.rejoin && rejoin !== null ? rejoin.code : null}
          onUpdate={update}
          onJoin={(name, code) => {
            if (screen.rejoin && rejoin !== null) {
              const self = asPlayerRef(rejoin.self);
              enter(name, () => RelayRoom.join({ url: RELAY_URL, code, name, self }), true);
            } else enter(name, () => RelayRoom.join({ url: RELAY_URL, code, name }));
          }}
        />
      );
    }

    if (screen.name === 'lobby' && lobby) {
      const code = lobby.room.code;
      return (
        <LobbyScreen
          room={lobby.room}
          me={lobby.me}
          refusal={lobbyRefusal}
          connectionLost={connectionLost}
          onUpdate={update}
          canShare={typeof navigator.share === 'function'}
          onShare={() => {
            navigator.share({ text: t('lobby.shareText', { code }) }).catch(() => undefined);
          }}
          // The clipboard exists only on a secure page. The installed app always is one; a build
          // opened over the home network by address is not, and Copy then says nothing rather
          // than failing.
          onCopy={() =>
            window.isSecureContext
              ? navigator.clipboard.writeText(code).then(
                  () => true,
                  () => false,
                )
              : Promise.resolve(false)
          }
          onClaim={(seat) => inRoom((r) => r.claimSeat(seat))}
          onRelease={(seat) => inRoom((r) => r.releaseSeat(seat))}
          onStart={(difficulty) => inRoom((r) => r.start(difficulty))}
          onLeave={leaveRoom}
          onReconnect={reconnect}
        />
      );
    }

    if (screen.name === 'result') {
      const r = resultOf(screen.finalView);
      const g = screen.finalView;
      return (
        <ResultScreen
          won={r.won}
          lossOrgan={r.lossOrgan}
          stats={{
            turns: Number(g['turn'] ?? 0),
            organsDamaged: countDamagedOrgans(g),
            antibodiesMade: sumMade(g),
          }}
          difficulty={screen.difficulty}
          log={logLinesOf(g)}
          onPlayAgain={() =>
            screen.scenario !== undefined
              ? startScenarioGame(screen.scenario.id)
              : startNew(screen.difficulty)
          }
          onChangeDifficulty={() =>
            nav.push(screen.scenario !== undefined ? { name: 'outbreaks' } : { name: 'difficulty' })
          }
          scenario={screen.scenario ?? null}
          onTogether={screen.together ? leaveThenTogether : null}
          // After a game together, the title LEAVES the room, seats and all (ruled 30 September
          // 2026), so a player who has gone is not carried into another game holding pieces.
          onTitle={screen.together ? leaveRoom : quitToTitle}
          rematch={
            screen.together && lobby !== null && !connectionLost && lobby.room.phase === 'ended'
              ? {
                  mine: lobby.room.captain === lobby.me,
                  onRematch: () => inRoom((room) => room.rematch()),
                }
              : null
          }
        />
      );
    }

    const session = sessionRef.current;
    if (!session) {
      // A play screen with no session is unreachable by the machine; recover to title.
      return (
        <>
          {saveFailed ? <SaveFailedNotice onDismiss={() => setSaveFailed(false)} /> : null}
          <TitleScreen
            save={save}
            onContinue={continueSave}
            onNewGame={newGame}
            onTogether={openTogether}
            rejoin={roomRef.current === null && rejoin !== null ? { code: rejoin.code } : null}
            onRejoin={openRejoin}
            onSettings={() => nav.push({ name: 'settings' })}
            onHelp={() => nav.push({ name: 'help', section: null })}
            onAbout={() => nav.push({ name: 'about' })}
            onUpdate={update}
            onReport={TUTOR_BUILD ? openReportDialog : null}
            onBoardLab={
              TUTOR_BUILD
                ? () => {
                    window.location.href = '/boards.html';
                  }
                : null
            }
          />
        </>
      );
    }

    // Settings or Help over the paused game: the game stays mounted underneath, hidden.
    // THE OVAL BOARD (docs/LOOK_PLAN.md section 91), on UAT, for every game but an outbreak, which
    // is still on the board as it was.
    const ovalGame = OvalPlay !== null && !oldBoard && scenarioRef.current === null;
    const overPlay =
      screen.name === 'settings' || screen.name === 'help' || screen.name === 'library';
    return (
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        {saveFailed ? <SaveFailedNotice onDismiss={() => setSaveFailed(false)} /> : null}
        {screen.name === 'settings' ? settingsScreen(true) : null}
        {screen.name === 'help' ? helpScreen(screen.section) : null}
        {screen.name === 'library' ? libraryScreen(screen.view) : null}
        <div hidden={overPlay}>
          {TUTOR_BUILD && activeReport !== null ? (
            <UatReportBanner report={activeReport} onDismiss={() => setActiveReport(null)} />
          ) : null}
          {ovalGame ? (
            <Suspense fallback={null}>
              <OvalPlay
                key={gameId}
                session={session}
                onMenu={() => setPaused(true)}
                onGameEnd={onGameEnd}
                onUpright={() => setOldBoard(true)}
                table={roomRef.current !== null && lobby !== null ? lobby : null}
                onAssignSeat={(seat, to) => inRoom((r) => r.assignSeat(seat, to))}
                tableRefusal={connectionLost ? null : lobbyRefusal}
                tableSaid={tableSaid}
                onSay={
                  roomRef.current !== null ? (m, about) => roomRef.current?.say(m, about) : null
                }
                guide={
                  guided && !paused
                    ? { lesson: LESSON, onEnd: endGuide, start: guideStart, onChapter }
                    : null
                }
              />
            </Suspense>
          ) : (
            <PlayScreen
              key={gameId}
              session={session}
              // THE GUIDED GAME: the lesson this game is. Not while the menu is up: the menu is the
              // player's, and the light would stand between them and it.
              guide={
                guided && !paused
                  ? { lesson: LESSON, onEnd: endGuide, start: guideStart, onChapter }
                  : null
              }
              // A GAME PLAYED TOGETHER: the room as the relay last described it, and who this is.
              table={roomRef.current !== null && lobby !== null ? lobby : null}
              // THE CAPTAIN HANDS A WAITING PIECE ON (piece C, ruling 4); the room says no if it may not.
              onAssignSeat={(seat, to) => inRoom((r) => r.assignSeat(seat, to))}
              tableRefusal={connectionLost ? null : lobbyRefusal}
              // THE TABLE'S FIXED MESSAGES (protocol v3): what has been said, and saying one.
              tableSaid={tableSaid}
              onSay={roomRef.current !== null ? (m) => roomRef.current?.say(m) : null}
              onGameEnd={onGameEnd}
              story={scenarioRef.current !== null ? storyOf(scenarioRef.current.def) : null}
              renderControls={() => (
                // THE MENU, an icon at the right of the play screen's top bar (piece 5 of the play
                // screen, for-P2.7.md §19): the turn and the AP are the bar's own now, and the deck's
                // count left it.
                // Drawn in Clay since stage L4, like the bar it sits in: the kit's resting button.
                // A dot on it when a newer version is ready, and not during the lesson.
                <KitButton
                  data-menu=""
                  aria-label={newerReady && !guided ? t('play.pauseUpdate') : t('play.pause')}
                  onPress={() => setPaused(true)}
                  style={{
                    width: 44,
                    minHeight: 44,
                    padding: 0,
                    flex: '0 0 auto',
                    position: 'relative',
                  }}
                >
                  <MenuIcon />
                  {newerReady && !guided ? <UpdateDot /> : null}
                </KitButton>
              )}
            />
          )}
          {paused ? (
            <PauseSheet
              onResume={() => setPaused(false)}
              onQuit={quitToTitle}
              onLeave={roomRef.current !== null ? leaveGame : null}
              onReport={
                TUTOR_BUILD && sessionRef.current instanceof LocalSession ? openReportDialog : null
              }
              onOpenReport={TUTOR_BUILD ? triggerOpenReportFile : null}
              // The menu stays open under what it opens, so closing that returns to the menu
              // (ruling 9). It used to close itself first, which is why Back landed on the game.
              onSettings={() => nav.push({ name: 'settings' })}
              onHelp={() => nav.push({ name: 'help', section: null })}
              // A newer version, said; offered only alone. The lesson is not saved, so not then.
              update={
                newerReady && !guided ? (roomRef.current !== null ? 'together' : 'alone') : null
              }
              onUpdate={update}
            />
          ) : null}
        </div>
        {connectionLost && roomRef.current !== null ? (
          // THIS PLAYER'S CONNECTION IS LOST (piece C): shown at once, and nothing rejoins by itself
          // (ruling 4). Back to the title closes the game without leaving it; the title offers it again.
          <ConnectionLost
            reconnecting={reconnecting}
            refusal={lobbyRefusal}
            onReconnect={reconnect}
            onTitle={quitToTitle}
            onUpdate={update}
          />
        ) : null}
      </div>
    );
  };

  return (
    <NavHost
      nav={nav}
      baseGuard={(s) => s.name === 'play' || s.name === 'lobby'}
      onBaseBack={() => {
        if (screen.name === 'play') setPaused(true);
      }}
    >
      {/* THE AI TUTOR, in the UAT build alone (docs/LOOK_PLAN.md §49): elsewhere no provider is
          given a transport, and nothing of it is drawn. */}
      <TutorProvider transport={TUTOR}>
        {TUTOR_BUILD && reportError !== null ? (
          <div
            role="alert"
            data-uat-report-error=""
            style={{
              position: 'fixed',
              top: 8,
              left: 8,
              right: 8,
              zIndex: 70,
              padding: '8px 12px',
              borderRadius: 10,
              fontSize: '0.875rem',
              fontWeight: 700,
              color: COLOUR.onDark,
              background: COLOUR.coralInk,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span>{reportError}</span>
            <button
              type="button"
              onClick={() => setReportError(null)}
              style={{
                border: `1px solid ${COLOUR.onDark}`,
                borderRadius: 6,
                background: 'transparent',
                color: COLOUR.onDark,
                padding: '4px 10px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {t('uatReport.dismiss')}
            </button>
          </div>
        ) : null}
        {renderScreen()}
        {TUTOR_BUILD ? (
          <input
            ref={reportFileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              handleReportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        ) : null}
        {TUTOR_BUILD && reportOpen ? (
          <UatReportModal
            build={UAT_BUILD}
            screen={screen.name}
            turn={
              sessionRef.current instanceof LocalSession
                ? Number(sessionRef.current.getView().game['turn'] ?? 0)
                : 0
            }
            phase={
              sessionRef.current instanceof LocalSession
                ? String(sessionRef.current.getView().game['phase'] ?? 'none')
                : 'none'
            }
            actionCount={reportLogRef.current?.list().length ?? 0}
            onDownload={(note) => {
              const s = sessionRef.current instanceof LocalSession ? sessionRef.current : null;
              const report = buildUatReport({
                session: s,
                view: s ? s.getView().game : null,
                build: UAT_BUILD,
                screen: screen.name,
                note,
                actions: reportLogRef.current?.list() ?? [],
                locale: settings.language,
                viewport: `${String(window.innerWidth)}x${String(window.innerHeight)}`,
              });
              downloadUatReport(report);
              setReportOpen(false);
            }}
            onCancel={() => setReportOpen(false)}
          />
        ) : null}
      </TutorProvider>
    </NavHost>
  );
}

function countDamagedOrgans(g: ViewState): number {
  const organs = (g['organs'] as Record<string, { hp?: unknown; max?: unknown }> | undefined) ?? {};
  let n = 0;
  for (const o of Object.values(organs)) {
    if (typeof o.hp === 'number' && typeof o.max === 'number' && o.hp < o.max) n += 1;
  }
  return n;
}

function sumMade(g: ViewState): number {
  const made = (g['made'] as Record<string, unknown> | undefined) ?? {};
  return Object.values(made).reduce<number>((s, v) => s + (typeof v === 'number' ? v : 0), 0);
}

/**
 * THE ROOT, WRAPPED (docs/for-P2.6-errors.md, ruled 8 September 2026).
 *
 * `AppRoot` exists only to hold the crash state, because `App` is what may have thrown and its
 * state is not to be trusted afterwards.
 *
 * **It reads the autosave and never writes it** (ruling 2). The read decides which of the four
 * cases the player is in; the write that a "helpful" crash screen would do is what turns a
 * recoverable crash into lost progress, so no code path from here reaches `storage.put`.
 *
 * **Every exit reloads** (ruling 1). `location.reload()` for Continue, because a reload resumes
 * from the autosave, which is current; `location.href` with a fresh load for the others. A tree
 * that threw is undefined and there is nothing here worth preserving.
 */
function AppRoot(): ReactElement {
  const [which, setWhich] = useState<CrashCase | null>(null);
  const [turn, setTurn] = useState<number | null>(null);
  const playingRef = useRef(false);
  const togetherRef = useRef(false);

  const onCrash = (): void => {
    // A GAME PLAYED TOGETHER has no save on this device: the relay holds it and it goes on. The
    // single-player autosave is not the player's concern here, so it is not read (piece D).
    if (togetherRef.current) {
      setWhich('together');
      return;
    }
    // A READ, never a write. If it throws or the record is unreadable, say so rather than
    // guessing: an unreadable save is its own case and gets its own wording.
    storage
      .get(SAVE_ID)
      .then((s) => {
        if (!s) {
          setWhich('none');
          return;
        }
        const st = s.state as Record<string, unknown>;
        const t = Number(st['turn'] ?? 0);
        if (!Number.isFinite(t)) {
          setWhich('unreadable');
          return;
        }
        setTurn(t);
        setWhich(playingRef.current ? 'playing' : 'safe');
      })
      .catch(() => setWhich('unreadable'));
  };

  return (
    <ErrorBoundary
      onCrash={onCrash}
      render={(detail) => (
        <CrashScreen
          which={which ?? 'safe'}
          turn={turn}
          detail={`${detail.source}: ${detail.message}
${detail.stack}`}
          onContinue={() => window.location.reload()}
          onTitle={() => window.location.reload()}
          onNewGame={() => window.location.reload()}
        />
      )}
    >
      <App
        onPlayingChange={(p, together) => {
          playingRef.current = p;
          togetherRef.current = together;
        }}
      />
    </ErrorBoundary>
  );
}

const el = document.getElementById('app');
if (el) {
  // A language that is loaded on demand is loaded before the first paint, so the title is never
  // drawn in English and then redrawn. If it cannot be loaded, the page opens in English.
  void prepareLanguage(initialSettings.language).then((ok) => {
    if (ok) setLocale(initialSettings.language);
    else applyLanguage('en');
    createRoot(el).render(<AppRoot />);
  });
}
// Offline capability, registered after load; a refusal is caught inside and leaves the app
// running online (FINDINGS #69). Never under the dev server.
//
// AND NEVER IN THE ANDROID SHELL (`vite build --mode android`): every file is in the app there, so
// there is nothing for a worker to store, and that build writes none to register. Written as a
// comparison the build can decide, so that in the shell's build the call is not there at all:
// src/shell-build.test.ts reads the built scripts for it.
if (import.meta.env.MODE !== 'android') {
  // NOR IN THE UAT BUILD (docs/LOOK_PLAN.md §49): it is served behind a sign-in, for demos, and a
  // worker answering from its store would keep the old build after the sign-in had lapsed.
  if (!TUTOR_BUILD && !CLASS_BUILD) {
    startServiceWorker(import.meta.env.PROD);
    // AND IT LOOKS FOR A NEWER VERSION ITSELF (FINDINGS #126): when it starts, when it comes back
    // to the screen, and every half hour. The title takes what it finds; nothing here reloads.
    if (import.meta.env.PROD) lookForNewer(browserUpdates(), document);
  }
}
