/**
 * THE OVAL BOARD, PLAYED: the board Shantanu chose on 26 December 2026, with a whole game on it. The real
 * engine through the real session, the whole body, and everything a player does in a turn.
 *
 * On UAT only. The shell opens it for a game played alone, with the session it made, and keeps the menu, the
 * saving and the result, as it does for the play screen it stands in for; `Lab.tsx` opens it by itself.
 *
 * ITS WORDS ARE IN ENGLISH AND NOT IN THE CATALOGUE while they change from day to day: they go there, in every
 * language, before this leaves UAT.
 */
import { FAMILIES, type Lesson } from '@immunity-wars/content';
import { SIGNALS, pidOf, type Seat, type Signal } from '@immunity-wars/protocol';
import type { BurstFrame, SessionView, ViewState } from '@immunity-wars/session';
import {
  Announcer,
  CellCard,
  GUIDE_START,
  Drawer,
  LogPanel,
  PathogenCard,
  SPOKEN_ONLY,
  Spotlight,
  TableMessages,
  TableView,
  addPoint,
  afterAccepted,
  afterTold,
  allocationActions,
  beatText,
  beatsToPlay,
  bodyOffers,
  cellDisplayName,
  cellRoleText,
  createFrameStore,
  chapterOf,
  diseaseDisplayName,
  dockRows,
  effectChips,
  engineText,
  familyDisplayName,
  guideBeat,
  holdsTheDraw,
  invaderNowLine,
  logLinesOf,
  offeredActions,
  organDisplayName,
  organEffectText,
  perspectiveOf,
  pieceFor,
  planned,
  planningModel,
  poolLeft,
  produceFor,
  refusalText,
  removePoint,
  residentDisplayName,
  revealCrisis,
  routeDisplayName,
  sayText,
  seenBy,
  spreadStory,
  stepCount,
  tableChanges,
  tableSummary,
  t as text,
  turnLine,
  turnShort,
  typeDisplayName,
  useNavLayer,
  useNavState,
  type BoardOffer,
  type ButtonOffer,
  type CellCardSubject,
  type GuidePos,
  type PathogenCardSubject,
  type PlaySessionLike,
  type Table,
  type TableLine,
  type StoryLine,
} from '@immunity-wars/ui';
import { kitAudio, type KitSound } from '@immunity-wars/ui/kit';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Spoken, nodeText } from './Spoken';
import { BoardPicture, type Tap } from './BoardPicture';
import { laneOf, oval } from './layouts';
import { ovalStops, ovalWords } from './lesson';
import { OVAL_CSS } from './styles';
import { suggestShare } from './suggest';
import {
  antibodyFor,
  attacksNow,
  coatable,
  cellsOf,
  germClass,
  germsOf,
  groupsOf,
  nodesOf,
  organsOf,
  reachedNext,
  residentsOf,
  stepsLeft,
  type Germ,
} from './model';

type Focus =
  | { readonly kind: 'none' }
  /** `aim` is an action chosen first, whose target is still to be tapped. */
  | { readonly kind: 'cell'; readonly cell: string; readonly aim?: string }
  | { readonly kind: 'germ'; readonly key: string }
  | { readonly kind: 'organ'; readonly organ: string }
  | { readonly kind: 'way'; readonly route: string }
  | { readonly kind: 'medicine' };

const CLASSES = ['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK'] as const;
const INK = '#2C2233';
const LABEL = '900 14.5px/1.1 Nunito, sans-serif';
const FRAME_MS = 900;
const DICE_MS = 1400;

/** What a player says about a germ by pointing at it; `n` is its name. */
const SIGNAL_WORDS: Readonly<Record<Signal, { say: string; of: (n: string) => string }>> = {
  canCoat: { say: 'I can coat it', of: (n) => `I can coat ${n}.` },
  canTake: { say: 'I’ll take it', of: (n) => `I’ll take ${n}.` },
  help: { say: 'Help here', of: (n) => `Help with ${n}, please.` },
};
const isSignal = (m: string): m is Signal => (SIGNALS as readonly string[]).includes(m);

/** Why there is nothing to take back, in the words of what was last done. */
const whyNoUndo = (u: SessionView['undo'] | undefined): string =>
  u?.reason === 'committed'
    ? 'Undo takes back moves. The last thing you did was an action, and those stay done.'
    : u?.reason === 'revealed'
      ? 'That move showed you what a hidden germ is, so it stays done.'
      : 'No move to take back yet.';

/* ---------------------------------------------- the panel's parts ---- */

export function Clay({
  children,
  onPress,
  kind,
  big = false,
  off = false,
  hook,
  label,
  marks,
}: {
  children: ReactNode;
  onPress: () => void;
  kind: 'go' | 'main' | 'rest';
  big?: boolean;
  off?: boolean;
  hook?: string;
  /** What a screen reader says for it, when its face is only a sign. */
  label?: string;
  /** What the lesson's light finds it by. */
  marks?: Readonly<Record<`data-${string}`, string>>;
}): ReactElement {
  const look = {
    go: ['linear-gradient(#7BECD1, #5ADFC0)', '#2B9B82'],
    main: ['linear-gradient(#FFD98A, #F2B84B)', '#A9771E'],
    rest: ['linear-gradient(#FBF2E0, #E9DAC0)', '#A98F66'],
  }[kind];
  return (
    <button
      type="button"
      data-press={hook}
      aria-label={label}
      {...marks}
      aria-disabled={off}
      onClick={onPress}
      className="iw-press"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        width: '100%',
        minHeight: big ? 46 : 44,
        padding: '4px 11px',
        border: 0,
        borderRadius: 14,
        background: off ? '#E6D3AE' : look[0],
        boxShadow: off ? 'inset 0 2px 4px #A98F6699' : `0 4px 0 ${look[1] ?? ''}, 0 6px 9px #0005`,
        color: off ? '#5C5066' : INK,
        font: `900 ${big ? 18 : 15}px/1.1 Nunito, system-ui, sans-serif`,
        textAlign: 'left',
        cursor: 'pointer',
        flexShrink: 0,
        marginBottom: off ? 0 : 4,
      }}
    >
      {children}
    </button>
  );
}

function Card({
  title,
  sub,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
}): ReactElement {
  return (
    <section
      data-panel=""
      style={{
        background: 'linear-gradient(#FFF5E2, #F4E3C3)',
        color: INK,
        borderRadius: 16,
        boxShadow: '0 4px 0 #B99C6D, 0 8px 14px #0007',
        padding: '7px 10px 9px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        minHeight: 0,
        overflowY: 'auto',
      }}
    >
      <header>
        <div style={{ font: '900 16.5px/1.2 Nunito, sans-serif' }}>{title}</div>
        {sub !== undefined && sub !== null ? (
          <div style={{ font: '600 13px/1.25 Nunito, sans-serif', color: '#4A3E50' }}>{sub}</div>
        ) : null}
      </header>
      {children}
    </section>
  );
}

const Dot = ({ family, d = 11 }: { family: string; d?: number }): ReactElement => (
  <span
    style={{
      display: 'inline-block',
      width: d,
      height: d,
      borderRadius: '50%',
      background:
        (FAMILIES as Record<string, { col?: string } | undefined>)[family]?.col ?? '#C9C3B4',
    }}
  />
);

const Ap = ({ n }: { n: string | number }): ReactElement => (
  <span style={{ whiteSpace: 'nowrap', fontSize: 13, opacity: 0.85 }}>
    {typeof n === 'number' ? (n === 0 ? 'free' : `${String(n)} AP`) : n}
  </span>
);

/** Who does it, said on the row: a germ's own card lists every piece that can reach it. */
const doer = (o: BoardOffer): string =>
  o.cell !== null
    ? cellDisplayName(o.cell)
    : o.organ !== undefined
      ? residentDisplayName(o.organ)
      : 'Your body';

const FREE = new Set(['memoryKill', 'nodeengulf']);
const cost = (o: BoardOffer): string | number => o.cost ?? (FREE.has(o.action) ? 0 : 1);

/* ----------------------------------------------------- the game ---- */

export function OvalPlay({
  session,
  onMenu,
  onGameEnd,
  onUpright = null,
  cardsOwnScreen = false,
  guide = null,
  table = null,
  onAssignSeat = null,
  tableRefusal = null,
  tableSaid = [],
  onSay = null,
}: {
  session: PlaySessionLike;
  onMenu: () => void;
  /** Once, when the game is over and its last turn has been seen. */
  onGameEnd: (view: ViewState) => void;
  /** What an upright phone may do besides being turned: the play screen as it was. */
  onUpright?: (() => void) | null;
  /** New cards on a screen of their own, and not beside the board. */
  cardsOwnScreen?: boolean;
  /** THE GUIDED GAME: the lesson this game is, as the play screen takes it (`play/PlayScreen.tsx`). */
  guide?: {
    lesson: Lesson;
    onEnd: (how: 'finished' | 'declined' | 'left' | 'parted') => void;
    start?: GuidePos;
    onChapter?: (n: number) => void;
  } | null;
  /** A GAME PLAYED TOGETHER, each as the play screen takes it: the room, and what is done and said at it. */
  table?: Table | null;
  onAssignSeat?: ((seat: Seat, to: number) => void) | null;
  tableRefusal?: { code: string; detail?: string } | null;
  tableSaid?: readonly {
    at: number;
    from: number;
    message: string;
    about?: string | undefined;
  }[];
  onSay?: ((message: string, about?: string) => void) | null;
}): ReactElement {
  const [auth, setAuth] = useState<SessionView>(() => session.getView());
  // WHOSE Action Points, whose pieces and whose steps, together; alone all of them are the player's.
  const p = useMemo(() => perspectiveOf(table), [table]);
  const view = useMemo(() => seenBy(auth, p), [auth, p]);
  const [focus, setFocus] = useState<Focus>({ kind: 'none' });
  const [note, setNote] = useState<string | null>(null);
  const [beat, setBeat] = useState<{ list: readonly BurstFrame[]; i: number } | null>(null);
  const [story, setStory] = useState<readonly StoryLine[]>([]);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  /** The turn's new cards, until the player does anything at all. */
  // A game opened again in the middle of a turn has nothing new to show.
  const [unread, setUnread] = useState(() => session.getView().game['phase'] !== 'command');
  /** What this turn's draw brought: the view carries no list of it, so it is what was not there before. */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  /** The full cards, and the messages: each a layer the back gesture and the one close put away. */
  const [about, setAbout] = useState<PathogenCardSubject | null>(null);
  const [aboutCell, setAboutCell] = useState<CellCardSubject | null>(null);
  const [messages, setMessages] = useState<'system' | 'table' | null>(null);
  const [atTable, setAtTable] = useState(false);
  useNavLayer('pathogen-card', about !== null, () => setAbout(null));
  useNavLayer('cell-card', aboutCell !== null, () => setAboutCell(null));
  useNavLayer('drawer', messages !== null, () => setMessages(null));
  useNavLayer('table', atTable, () => setAtTable(false));
  const covered = useNavState().depth > 0;
  // THE LESSON'S PLACE. A ref beside the state, because an action is answered after the render that sent it.
  const [guidePos, setGuidePos] = useState<GuidePos>(guide?.start ?? GUIDE_START);
  const guideNow = useRef({ guide, pos: guidePos });
  guideNow.current = { guide, pos: guidePos };
  const moveGuide = useCallback((pos: GuidePos): void => {
    guideNow.current.pos = pos;
    setGuidePos(pos);
    const l = guideNow.current.guide;
    if (l && pos.at === 'done') l.onChapter?.(chapterOf(l.lesson, pos));
  }, []);

  useEffect(() => {
    const on = (): void => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // WHAT ARRIVES, IN ITS ORDER. Together, the others go on acting while a spread plays here, so a view that
  // comes while beats are shown waits its turn (docs/FINDINGS.md #89). `shown` is the last one put up.
  const shown = useRef(session.getView().game);
  const latest = useRef(session.getView().game);
  const waiting = useRef<SessionView[]>([]);
  const playing = useRef(false);
  const show = useCallback((v: SessionView): void => {
    const was = shown.current;
    const now = v.game;
    shown.current = now;
    // Together the cards are read before the points are handed out, and not again after.
    if (now['multiplayer'] === true && now['phase'] !== 'infection') setUnread(false);
    // A draw: nothing drawn before, something now.
    if (!was['drawn'] && now['drawn']) {
      const old = new Set(germsOf(was).map((iv) => iv.id));
      setFresh(
        new Set(
          germsOf(now)
            .map((iv) => iv.id)
            .filter((id) => !old.has(id)),
        ),
      );
      setUnread(true);
    }
    setAuth(v);
  }, []);
  /** The next beat, or the end of them, and then what has been waiting. */
  const step = useCallback((all = false): void => {
    setBeat((b) => {
      if (b && !all && b.i + 1 < b.list.length) return { ...b, i: b.i + 1 };
      playing.current = false;
      return null;
    });
  }, []);
  useEffect(() => {
    if (beat) return;
    const next = waiting.current.shift();
    if (next) show(next);
  }, [beat, auth, show]);
  useEffect(
    () =>
      session.subscribe((ev) => {
        if (ev.kind === 'view') {
          latest.current = ev.view.game;
          if (playing.current || waiting.current.length > 0) waiting.current.push(ev.view);
          else show(ev.view);
        }
        if (ev.kind === 'burst') {
          const was = latest.current;
          const frames = ev.frames as readonly BurstFrame[];
          const play = beatsToPlay(was, frames);
          setStory(spreadStory(was, frames));
          if (play.length === 0) return;
          playing.current = true;
          setBeat((b) => (b ? { ...b, list: [...b.list, ...play] } : { list: play, i: 0 }));
        }
      }),
    [session, show],
  );

  // Each beat is said as it is shown, for a screen reader (`Announcer`).
  const [beatStore] = useState(createFrameStore);
  useEffect(() => {
    const now = beat?.list[beat.i];
    beatStore.set(
      beat && now
        ? { view: now.view, label: now.label, n: beat.i + 1, of: beat.list.length, dice: now.dice }
        : null,
    );
  }, [beat, beatStore]);

  // THE SPREAD, a beat at a time at the ruled pace; a tap skips ahead.
  useEffect(() => {
    if (!beat) return;
    const f = beat.list[beat.i];
    const dice = Array.isArray(f?.dice) && f.dice.length > 0;
    const id = setTimeout(() => step(), dice ? DICE_MS : FRAME_MS);
    return () => clearTimeout(id);
  }, [beat, step]);

  const g: ViewState = beat?.list[beat.i]?.view ?? view.game;
  const phase = String(view.game['phase'] ?? '');
  const over = beat === null && (Boolean(view.game['won']) || Boolean(view.game['lost']));
  const drawn = view.game['drawn'] ?? null;
  // The view carries no list of what a turn drew, so it is what was not in the body before the draw.
  const arrivals = useMemo(
    () => germsOf(view.game).filter((iv) => fresh.has(iv.id)),
    [view, fresh],
  );
  const crisis = revealCrisis(view.game, effectChips(view));
  // THE CELLS ARE THE PLAYER'S AS SOON AS THE CARDS ARE DEALT. The cards stand beside the board until the
  // first thing done, and nothing waits for them to be put away: a stage where a cell or an antibody
  // could not be pressed, and said nothing, is what he met on 26 December.
  const reading =
    unread &&
    beat === null &&
    // Together the cards are seen as they are dealt, and the captain's next step ends the wait.
    (phase === 'command' || (p.together && phase === 'infection' && drawn !== null)) &&
    !over &&
    (arrivals.length > 0 || crisis !== null || story.length > 0);

  // THE GAME'S LAST SOUND, and the shell's turn, once the last spread has been seen.
  const ended = useRef(false);
  useEffect(() => {
    if (!over || ended.current) return;
    ended.current = true;
    kitAudio.answer(view.game['won'] ? 'win' : 'loss');
    onGameEnd(view.game);
  }, [over, view, onGameEnd]);

  // The next turn's cards are dealt when the spread has been seen, as in the game itself. Each step once.
  // Not under a chapter's card or the lesson's last word, nor while the menu or a card is over the game.
  const held = (guide !== null && holdsTheDraw(guide.lesson, guidePos)) || covered;
  const dealt = useRef('');
  useEffect(() => {
    // The captain's steps are the captain's alone; together they are taken by hand, but for the draw.
    if (beat || over || held || phase !== 'infection' || !p.captain) return;
    if (drawn !== null && p.together) return;
    const step = `${String(view.game['turn'])}:${drawn === null ? 'draw' : 'begin'}`;
    if (dealt.current === step) return;
    dealt.current = step;
    void session.sendAction({ action: drawn === null ? 'draw' : 'beginCommand' });
  }, [session, view, beat, over, held, phase, drawn, p]);

  const send = useCallback(
    async (action: Record<string, unknown>, sound: KitSound): Promise<void> => {
      const was = session.getView();
      setUnread(false);
      const out = await session.sendAction(action);
      if (out.ok) {
        setNote(null);
        kitAudio.answer(sound);
        const { guide: l, pos } = guideNow.current;
        if (l) {
          const next = afterAccepted(l.lesson, pos, was, action);
          if (next.kind === 'to') moveGuide(next.pos);
          else if (next.kind === 'parted') l.onEnd('parted');
        }
      } else {
        kitAudio.answer('refuse');
        setNote(engineText(out.error ?? ''));
      }
    },
    [session, moveGuide],
  );

  const hold = useCallback(
    (f: Focus): void => {
      setFocus(f);
      setNote(null);
      setUnread(false);
      const cell = f.kind === 'cell' ? f.cell : null;
      const resident = f.kind === 'organ' ? f.organ : null;
      session.setSelection({ cell, family: null, resident });
    },
    [session],
  );

  // WHAT HAPPENS AT THE TABLE, said as it happens and kept to be read again: who went, who came back, who was
  // handed what, a fixed message, and a refusal of something done there.
  const nameOfId = useCallback(
    (id: number): string =>
      table?.room.members.find((m) => m.id === id)?.name ?? text('table.someone'),
    [table],
  );
  const tableWas = useRef<Table | null>(null);
  const [tableNews, setTableNews] = useState<{ at: number; text: string }[]>([]);
  useEffect(() => {
    if (table === null) return;
    const lines = tableChanges(tableWas.current, table);
    tableWas.current = table;
    if (lines.length === 0) return;
    setNote(lines.join(' '));
    const at = Date.now();
    setTableNews((was) => [...was, ...lines.map((x) => ({ at, text: x }))]);
  }, [table]);
  // SIGNALS: about a germ, for the turn they are given in. Its name is kept, for the record of the table.
  const [signals, setSignals] = useState<
    { at: number; from: number; signal: Signal; about: string; name: string; turn: number }[]
  >([]);
  const pointed = useRef(tableSaid.length);
  useEffect(() => {
    const fresh = tableSaid.slice(pointed.current).flatMap((m) => {
      const iv = germsOf(latest.current).find((q) => q.id === m.about);
      return isSignal(m.message) && iv
        ? [
            {
              at: m.at,
              from: m.from,
              signal: m.message,
              about: iv.id,
              name: nameOf(iv),
              turn: Number(latest.current['turn'] ?? 0),
            },
          ]
        : [];
    });
    pointed.current = tableSaid.length;
    if (fresh.length === 0) return;
    setSignals((was) => [...was, ...fresh]);
    const last = fresh.filter((m) => m.from !== table?.me).at(-1);
    if (!last) return;
    kitAudio.answer('tap');
    setNote(
      text('chat.saidBy', {
        name: nameOfId(last.from),
        text: SIGNAL_WORDS[last.signal].of(last.name),
      }),
    );
  }, [tableSaid, table, nameOfId]);
  const heard = useRef(tableSaid.length);
  useEffect(() => {
    const last = tableSaid
      .slice(heard.current)
      .filter((m) => m.from !== table?.me)
      .at(-1);
    heard.current = tableSaid.length;
    const words = last ? sayText(last.message) : null;
    if (last && words !== null)
      setNote(text('chat.saidBy', { name: nameOfId(last.from), text: words }));
  }, [tableSaid, table, nameOfId]);
  useEffect(() => {
    if (tableRefusal !== null) setNote(refusalText(tableRefusal.code, tableRefusal.detail));
  }, [tableRefusal]);
  useEffect(() => {
    if (note === null) return;
    const id = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(id);
  }, [note]);
  const tableLines: TableLine[] = [
    ...tableNews.map((x) => ({ ...x, mine: false })),
    ...signals.map((x) => ({
      at: x.at,
      text: text('chat.saidBy', {
        name: nameOfId(x.from),
        text: SIGNAL_WORDS[x.signal].of(x.name),
      }),
      mine: x.from === table?.me,
    })),
    ...tableSaid.flatMap((m) => {
      const words = sayText(m.message);
      return words === null
        ? []
        : [
            {
              at: m.at,
              text: text('chat.saidBy', { name: nameOfId(m.from), text: words }),
              mine: m.from === table?.me,
            },
          ];
    }),
  ];

  // THE CAPTAIN HANDS OUT THE ACTION POINTS, on a draft that Confirm sends (`play/table.ts`).
  const planning = beat === null ? planningModel(auth) : null;
  const share = phase === 'allocation' ? (planning?.allocation ?? null) : null;
  const budgets = Object.fromEntries((share?.budgets ?? []).map((b) => [b.pid, b.ap]));
  const [draft, setDraft] = useState<Readonly<Record<string, number>>>({});
  const [confirming, setConfirming] = useState(false);
  // It opens on a share that fits what each player's pieces can do now, and is the captain's to change.
  useEffect(() => {
    if (phase !== 'allocation' || !p.captain || table === null) {
      setDraft({});
      return;
    }
    const slot = planningModel(auth).allocation;
    if (!slot) return;
    const plan = suggestShare(
      auth,
      slot.pool,
      table.room.members.map((m) => ({ pid: pidOf(m.id), holds: new Set<string>(m.seats) })),
    );
    setDraft(Object.fromEntries(Object.entries(plan).filter(([pid]) => pid !== slot.captain)));
    // Once, as the points come to be handed out: what the captain then changes is theirs.
  }, [phase]);
  const confirm = async (): Promise<void> => {
    setConfirming(true);
    const players = ((auth.game['players'] as unknown[] | undefined) ?? []).map(String);
    for (const a of [
      ...allocationActions(draft, budgets, players),
      { action: 'confirmAllocation' },
    ]) {
      const out = await session.sendAction({ ...a });
      if (!out.ok) {
        kitAudio.answer('refuse');
        setNote(engineText(out.error ?? ''));
        break;
      }
    }
    setConfirming(false);
  };
  /** Who this player waits for, when the next step is the captain's and this is not the captain. */
  const waitFor = p.together && !p.captain ? (p.captainName ?? text('table.theCaptain')) : null;

  const command = phase === 'command' && beat === null && !over;
  const offered = useMemo(
    () => (command ? offeredActions(view, p.seats) : null),
    [view, command, p],
  );
  const attacks = useMemo(() => (command ? attacksNow(view, p.seats) : null), [view, command, p]);
  const groups = useMemo(() => groupsOf(germsOf(g)), [g]);
  const reached = useMemo(
    () => (command ? reachedNext(view) : new Map<string, number>()),
    [view, command],
  );
  const inHand = focus.kind === 'cell' || focus.kind === 'organ';
  const aim = focus.kind === 'cell' ? (focus.aim ?? null) : null;
  const glow = useMemo(
    () =>
      inHand && offered && aim === null
        ? [
            // A step is lit once, however many ways there are to it.
            ...new Map(
              offered.board.flatMap((o) =>
                o.kind !== 'attack' && o.located
                  ? [
                      [
                        `${laneOf(o.located)}:${String(o.located.step ?? 0)}`,
                        { place: o.located, hop: o.kind === 'hop' },
                      ] as const,
                    ]
                  : [],
              ),
            ).values(),
          ]
        : [],
    [inHand, offered, aim],
  );
  const inReach = useMemo(
    () =>
      new Set(
        inHand && offered
          ? offered.board.flatMap((o) =>
              o.kind === 'attack' && o.invaderId && (aim === null || o.action === aim)
                ? [o.invaderId]
                : [],
            )
          : [],
      ),
    [inHand, offered, aim],
  );
  const newOnes = useMemo(() => {
    if (!reading) return new Set<string>();
    const ids = new Set(arrivals.map((a) => a.id));
    return new Set(groups.filter((q) => q.ids.some((id) => ids.has(id))).map((q) => q.key));
  }, [reading, arrivals, groups]);

  const portrait = size.h > size.w;
  const panelW = size.w >= 1000 ? 280 : 206;
  const boardW = size.w - panelW - 8;
  // The S25's browser with its bars showing has 274 px: what the panel can do without there goes.
  const short = size.h < 310;
  const organNames = Object.keys(organsOf(view.game)).join(' ');
  const layout = useMemo(
    () => oval(boardW, size.h, organNames.split(' ')),
    [boardW, size.h, organNames],
  );

  const moveTo = (place: { zone?: unknown }): void => {
    const o = offered?.board.find(
      (x) =>
        x.kind !== 'attack' &&
        x.located !== undefined &&
        laneOf(x.located) === laneOf(place) &&
        Number(x.located.step ?? 0) === Number((place as { step?: unknown }).step ?? 0),
    );
    if (o) void send(o.params, 'move');
  };

  const attackSound = (action: string): KitSound =>
    action === 'tag'
      ? 'coat'
      : action === 'engulf' || action === 'resengulf' || action === 'nodeengulf'
        ? 'engulf'
        : 'hurt';

  const onTap = (t: Tap): void => {
    if (beat) {
      step();
      return;
    }
    if (t.kind === 'step') return moveTo(t.place);
    kitAudio.answer('tap');
    if (t.kind === 'germ') {
      // With a piece in hand and one thing it can do to this germ, the tap does it.
      const grp = groups.find((q) => q.key === t.key);
      if (inHand && offered && grp) {
        const can = offered.board.filter(
          (o) =>
            o.kind === 'attack' &&
            o.invaderId &&
            grp.ids.includes(o.invaderId) &&
            (aim === null || o.action === aim),
        );
        const verbs = new Set(can.map((o) => o.action));
        const one = can[0];
        if (one && verbs.size === 1) {
          void send(one.params, attackSound(one.action));
          return;
        }
      }
      hold({ kind: 'germ', key: t.key });
    } else if (t.kind === 'cell')
      hold(focus.kind === 'cell' && focus.cell === t.cell ? { kind: 'none' } : t);
    else if (t.kind === 'organ') hold(t);
    else if (t.kind === 'way') hold(t);
    else hold({ kind: 'none' });
  };

  /* ------------------------------------------------ what the panel says ---- */

  const where = (iv: Germ): string => {
    const left = stepsLeft(iv);
    const s = left.n === 1 ? 'step' : 'steps';
    if (iv.zone === 'hub') return 'In the bloodstream. It picks an organ next';
    if (iv.inNode)
      return `Settled in the lymph node of the ${routeDisplayName(String(iv.lane))} way in`;
    if (iv.lodged) return `Living in the ${organDisplayName(String(iv.organ))}, wearing it down`;
    if (left.to === 'blood')
      return `${routeDisplayName(String(iv.lane))}: ${String(left.n)} ${s} from the blood`;
    return `${String(left.n)} ${s} from the ${organDisplayName(String(iv.organ))}`;
  };
  /** How it came, when that was through no door of the body's (as the play screen's new cards say it). */
  const cameFrom = (iv: Germ): string => {
    const how = iv as unknown as { mother?: string; flora?: string; carrier?: string };
    if (iv.unseen) return '';
    if (how.mother)
      return text(
        how.mother === 'placenta' ? 'arrivals.fromMotherPlacenta' : 'arrivals.fromMotherBirth',
      );
    if (how.flora) return text('arrivals.fromFlora', { place: organDisplayName(how.flora) });
    if (how.carrier)
      return text('arrivals.carriedBy', { carrier: diseaseDisplayName(how.carrier) });
    return '';
  };
  const ab = (g['ab'] as Record<string, number> | undefined) ?? {};
  const nameOf = (iv: Germ): string =>
    iv.unseen ? 'Unknown germ' : diseaseDisplayName(iv.disease);

  /** What stands said about a germ this turn: each player's last word on it. */
  const signalled = (q: { ids: readonly string[] }): typeof signals => [
    ...new Map(
      signals
        .filter((x) => x.turn === Number(g['turn'] ?? 0) && q.ids.includes(x.about))
        .map((x) => [x.from, x]),
    ).values(),
  ];
  const germCard = (key: string): ReactElement | null => {
    const grp = groups.find((q) => q.key === key) ?? groups.find((q) => q.ids.includes(key));
    if (!grp) return null;
    const iv = grp.first;
    const offers = grp.ids.flatMap((id) => attacks?.byGerm.get(id) ?? []);
    const rows = [
      ...new Map(offers.map((o) => [`${o.action}:${o.cell ?? o.organ ?? ''}`, o])).values(),
    ];
    const make = antibodyFor(view, iv, p.seats);
    const cls = germClass(iv);
    const net =
      attacks?.net &&
      laneOf(cellsOf(view.game)['neutrophil'] ?? {}) === laneOf(iv) &&
      Number(cellsOf(view.game)['neutrophil']?.step ?? 0) === Number(iv.step ?? 0)
        ? attacks.net
        : null;
    return (
      <Card
        title={
          <>
            {nameOf(iv)}
            {grp.ids.length > 1 ? ` ×${String(grp.ids.length)}` : ''}
          </>
        }
        sub={
          <>
            {iv.unseen ? null : (
              <span style={{ display: 'block' }}>
                <Dot family={cls} /> {typeDisplayName(iv.type)} · {cls}
                {iv.tagged ? ' · coated' : ''}
                {iv.maxhp > 1 ? ` · health ${String(iv.hp)}/${String(iv.maxhp)}` : ''}
              </span>
            )}
            {where(iv)}
          </>
        }
      >
        {net ? (
          <Clay kind="go" hook="act:net" onPress={() => void send(net.params, 'engulf')}>
            <span>
              Cast a NET<Small>Neutrophil, on everything here</Small>
            </span>
            <Ap n={1} />
          </Clay>
        ) : null}
        {rows.map((o) => (
          <Clay
            key={o.id}
            kind="go"
            hook={`act:${o.action}`}
            onPress={() => void send(o.params, attackSound(o.action))}
          >
            <span>
              {o.verb ?? o.label}
              <Small>
                {doer(o)}
                {o.detail ? `, ${o.detail}` : ''}
              </Small>
            </span>
            <Ap n={cost(o)} />
          </Clay>
        ))}
        {make?.offer ? (
          <Clay
            kind="go"
            hook="act:produce"
            onPress={() => void (make.offer && send(make.offer.params, 'coat'))}
          >
            <span>
              Make {make.family}
              <Small>to use on it</Small>
            </span>
            <Ap n={1} />
          </Clay>
        ) : null}
        {signalled(grp).map((x) => (
          <Soft key={`${String(x.from)}${x.signal}`}>
            {text('chat.saidBy', {
              name: x.from === table?.me ? 'You' : nameOfId(x.from),
              text: SIGNAL_WORDS[x.signal].say,
            })}
          </Soft>
        ))}
        {command && table !== null && onSay !== null ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {([p.seats.mine('bcell') && coatable(iv) ? 'canCoat' : 'canTake', 'help'] as const).map(
              (s) => (
                <Clay key={s} kind="rest" hook={`signal:${s}`} onPress={() => onSay(s, iv.id)}>
                  <span style={{ fontSize: 12.5 }}>{SIGNAL_WORDS[s].say}</span>
                </Clay>
              ),
            )}
          </div>
        ) : null}
        {iv.unseen || iv.novel ? null : (
          <Clay
            kind="rest"
            hook="about"
            onPress={() =>
              setAbout({
                disease: iv.disease,
                type: iv.type,
                remembered:
                  ((g['memory'] as Record<string, unknown> | undefined) ?? {})[iv.disease] === true,
                now: invaderNowLine({
                  ...iv,
                  hiddenIn: iv.inMac ? 'macrophage' : null,
                  organ: iv.organ ?? null,
                  stage: iv.stage ?? null,
                }),
              })
            }
          >
            <span>About it</span>
          </Clay>
        )}
        {command && rows.length === 0 && !make?.offer && !net ? (
          <Soft>{iv.unseen ? 'Send a cell next to it to see what it is.' : beatText(iv.type)}</Soft>
        ) : null}
      </Card>
    );
  };

  const organCard = (o: string): ReactElement | null => {
    const now = organsOf(g)[o];
    const res = residentsOf(g)[o];
    if (!now) return null;
    const here = groups.filter((q) => laneOf(q.place) === `organ:${o}`);
    return (
      <Card
        title={organDisplayName(o)}
        sub={
          <>
            Health {now.hp} of {now.max}
            {reached.has(o) ? (
              <b style={{ color: '#9E3A22' }}> · a germ reaches it next turn</b>
            ) : null}
          </>
        }
      >
        {res && focus.kind === 'organ' ? actions() : null}
        {res && focus.kind === 'organ' && offered
          ? offered.buttons
              .filter((b) => b.action === 'resrecall')
              .map((b) => (
                <Clay
                  key={b.id}
                  kind="rest"
                  hook="act:resrecall"
                  marks={{ 'data-dock-move': b.action }}
                  onPress={() => void send(b.params, 'move')}
                >
                  <span>{b.label}</span>
                  <Ap n={1} />
                </Clay>
              ))
          : null}
        {here.map((q) => (
          <Clay key={q.key} kind="rest" onPress={() => hold({ kind: 'germ', key: q.key })}>
            <span>
              {nameOf(q.first)}
              <Small>{where(q.first)}</Small>
            </span>
          </Clay>
        ))}
        <Soft>
          {res
            ? `Its own defender: ${residentDisplayName(o)}. ${glow.length > 0 ? 'Tap a glowing step to send it out.' : ''}`
            : ''}{' '}
          {now.hp < now.max ? `Damaged: ${organEffectText(o)}` : ''}
        </Soft>
      </Card>
    );
  };

  /**
   * EVERY ACTION OF THE PIECE IN HAND, whether or not it can be done now, from the rows the play screen
   * itself has (`dockRows`): with one target it is done at a press; with several the germs it can reach
   * light up, to be tapped; with none it stands flat, with the reason under it.
   */
  const actions = (): ReactElement[] => {
    if (!offered) return [];
    const all: readonly (BoardOffer | ButtonOffer)[] = [...offered.board, ...offered.buttons];
    return dockRows(view, p.seats).map((row) => {
      const one = row.offerId === null ? undefined : all.find((o) => o.id === row.offerId);
      if (one)
        return (
          <Clay
            key={row.action}
            kind="go"
            hook={`act:${row.action}`}
            marks={{ 'data-dock-row': row.action }}
            onPress={() =>
              void send(one.params, row.action === 'net' ? 'engulf' : attackSound(row.action))
            }
          >
            <span>
              {row.verb}
              <Small>
                {row.target ?? ''}
                {row.detail ? ` ${row.detail}` : ''}
              </Small>
            </span>
            <Ap n={'kind' in one ? cost(one) : 1} />
          </Clay>
        );
      if (row.available)
        return (
          <Clay
            key={row.action}
            kind="go"
            hook={`aim:${row.action}`}
            marks={{ 'data-dock-row': row.action }}
            onPress={() => {
              kitAudio.answer('tap');
              if (focus.kind === 'cell') setFocus({ ...focus, aim: row.action });
            }}
          >
            <span>
              {row.verb}
              <Small>{row.target ?? ''}: choose one</Small>
            </span>
          </Clay>
        );
      return (
        <Clay
          key={row.action}
          kind="rest"
          off
          hook={`no:${row.action}`}
          onPress={() => setNote(row.reason)}
        >
          <span>
            {row.label}
            <Small>{row.reason}</Small>
          </span>
        </Clay>
      );
    });
  };

  /** An action chosen first: its germs are lit on the board, and named here. */
  const aimCard = (action: string): ReactElement | null => {
    if (!offered) return null;
    const can = groups.flatMap((q) => {
      const o = offered.board.find(
        (x) => x.action === action && x.invaderId !== undefined && q.ids.includes(x.invaderId),
      );
      return o ? [{ q, o }] : [];
    });
    return (
      <Card title={`${can[0]?.o.verb ?? ''} which?`} sub="Tap a lit germ, or its name here.">
        {can.map(({ q, o }) => (
          <Clay
            key={q.key}
            kind="go"
            hook={`act:${action}`}
            marks={{ 'data-dock-target': `${action}:${String(o.invaderId)}` }}
            onPress={() => void send(o.params, attackSound(action))}
          >
            <span>
              {nameOf(q.first)}
              {q.ids.length > 1 ? ` ×${String(q.ids.length)}` : ''}
              <Small>{where(q.first)}</Small>
            </span>
            <Ap n={cost(o)} />
          </Clay>
        ))}
        <Clay
          kind="rest"
          hook="unaim"
          onPress={() => {
            if (focus.kind === 'cell') hold({ kind: 'cell', cell: focus.cell });
          }}
        >
          <Centre>Back</Centre>
        </Clay>
      </Card>
    );
  };

  const cellCard = (k: string): ReactElement | null => {
    if (!offered) return null;
    if (aim !== null && inReach.size > 0) return aimCard(aim);
    if (k === 'bcell' && p.seats.mine('bcell')) return antibodyCard();
    const c = cellsOf(view.game)[k];
    const ready = view.queries.readyTurn[k];
    return (
      <Card
        title={cellDisplayName(k)}
        sub={
          c?.alive === false
            ? `Spent. Back on turn ${String(ready ?? '?')}`
            : glow.length > 0
              ? 'Drag or tap to a lit step, 1 AP'
              : cellRoleText(k)
        }
      >
        {actions()}
        {offered.buttons
          .filter((b) => b.action === 'recall')
          .map((b) => (
            <Clay
              key={b.id}
              kind="rest"
              hook={`act:${b.action}`}
              marks={{ 'data-dock-move': b.action }}
              onPress={() => void send(b.params, 'move')}
            >
              <span>{b.label}</span>
              <Ap n={1} />
            </Clay>
          ))}
        <Clay kind="rest" hook="about" onPress={() => setAboutCell({ cell: k, now: null })}>
          <span>About it</span>
        </Clay>
        {dockRows(view, p.seats).length === 0 ? (
          <Soft>{offered.reason ?? cellRoleText(k)}</Soft>
        ) : null}
      </Card>
    );
  };

  /** THE B-CELL'S CARD: every class made from here, and every antibody in store used from here. */
  const antibodyCard = (): ReactElement | null => {
    if (!offered) return null;
    const caps = view.queries.perFamily['capFam'] as Record<string, unknown> | undefined;
    return (
      <Card title="Make antibodies" sub={short ? undefined : '1 AP each. Green fits a germ here.'}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          {CLASSES.map((f) => {
            const made = produceFor(view, f, p.seats);
            const fits = groups.some((q) => germClass(q.first) === f && !q.first.unseen);
            const off = made.offer === null;
            return (
              <button
                key={f}
                type="button"
                className="iw-press"
                data-make={f}
                data-family={f}
                data-fits={fits ? '1' : '0'}
                aria-disabled={off}
                aria-label={`Make ${f} antibody: ${familyDisplayName(f)}. In store ${String(ab[f] ?? 0)}`}
                onClick={() =>
                  made.offer ? void send(made.offer.params, 'coat') : setNote(made.reason)
                }
                style={{
                  minHeight: 46,
                  padding: 0,
                  border: 0,
                  borderRadius: 13,
                  display: 'grid',
                  placeItems: 'center',
                  alignContent: 'center',
                  gap: 1,
                  marginBottom: 3,
                  color: off ? '#5C5066' : INK,
                  background: off
                    ? '#E6D3AE'
                    : fits
                      ? 'linear-gradient(#8AF3DA, #55D9BA)'
                      : 'linear-gradient(#FFFAEE, #EBDCC1)',
                  boxShadow: off
                    ? 'inset 0 2px 4px #A98F6699'
                    : `0 3.5px 0 ${fits ? '#2B9B82' : '#A98F66'}, 0 5px 8px #0004`,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, font: LABEL }}>
                  <Dot family={f} d={12} /> {f}
                </span>
                <span style={{ font: '800 12px/1.1 Nunito, sans-serif', opacity: 0.8 }}>
                  {ab[f] ?? 0} of {Number(caps?.[f] ?? 0)}
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {dockRows(view, p.seats).map((row) => {
            const one = offered.board.find((o) => o.id === row.offerId);
            return (
              <button
                key={row.action}
                type="button"
                className="iw-press"
                data-dock-row={row.action}
                data-press={`${one ? 'act' : row.available ? 'aim' : 'no'}:${row.action}`}
                aria-disabled={!row.available}
                onClick={() => {
                  if (one) void send(one.params, attackSound(row.action));
                  else if (row.available)
                    setFocus({ kind: 'cell', cell: 'bcell', aim: row.action });
                  else setNote(row.reason);
                }}
                style={{
                  minHeight: 46,
                  minWidth: 0,
                  padding: '2px 4px',
                  border: 0,
                  borderRadius: 13,
                  marginBottom: 3,
                  color: row.available ? INK : '#5C5066',
                  background: row.available ? 'linear-gradient(#8AF3DA, #55D9BA)' : '#E6D3AE',
                  boxShadow: row.available
                    ? '0 3.5px 0 #2B9B82, 0 5px 8px #0004'
                    : 'inset 0 2px 4px #A98F6699',
                }}
              >
                <span style={{ display: 'block', font: LABEL }}>{row.verb}</span>
                <span
                  style={{
                    display: 'block',
                    font: '700 12px/1.15 Nunito, sans-serif',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.available
                    ? `${row.target ?? ''}`
                    : Number(g['ap'] ?? 0) === 0
                      ? 'no AP left'
                      : CLASSES.some((f) => (ab[f] ?? 0) > 0)
                        ? 'none fits'
                        : 'none in store'}
                </span>
              </button>
            );
          })}
        </div>
      </Card>
    );
  };

  const medicineCard = (): ReactElement | null => {
    const all = p.seats.body ? bodyOffers(view).buttons : [];
    return (
      <Card title="Medicines" sub={`Antivenom doses: ${String(view.game['antivenom'] ?? 0)}`}>
        {all
          .filter((b) => (b.amount ?? 1) === 1)
          .map((b) => (
            <Clay
              key={b.id}
              kind="go"
              hook={`act:${b.action}`}
              onPress={() => void send(b.params, 'coat')}
            >
              <span>
                {b.action === 'orderAntivenom'
                  ? `Order antivenom (${String(view.game['avOrder'] ?? 0)} of 3 paid)`
                  : b.action === 'vaccinate'
                    ? `Vaccine: ${diseaseDisplayName(b.disease ?? '')}`
                    : b.label}
              </span>
              <Ap n={1} />
            </Clay>
          ))}
        {all.length === 0 ? <Soft>Nothing to order now.</Soft> : null}
      </Card>
    );
  };

  const nodes = nodesOf(g, view.queries.nodes);
  const wayCard = (r: string): ReactElement => {
    const node = nodes[r];
    const here = groups.filter((q) => laneOf(q.place) === `route:${r}`);
    return (
      <Card
        title={`${routeDisplayName(r)}: a way in`}
        sub={here.length === 0 ? 'Nothing is coming in here now.' : undefined}
      >
        {node ? <Soft>{nodeText(node)}</Soft> : null}
        {here.map((q) => (
          <Clay key={q.key} kind="rest" onPress={() => hold({ kind: 'germ', key: q.key })}>
            <span>
              {nameOf(q.first)}
              {q.ids.length > 1 ? ` ×${String(q.ids.length)}` : ''}
              <Small>{where(q.first)}</Small>
            </span>
          </Clay>
        ))}
      </Card>
    );
  };

  /** What the panel says with nothing in hand: the danger, what is in force, and the two ways on. */
  const restCard = (): ReactElement => {
    const danger = groups.filter(
      (q) =>
        q.first.zone === 'branch' &&
        q.first.organ &&
        reached.has(q.first.organ) &&
        stepsLeft(q.first).n > 0,
    );
    const inForce = effectChips(view);
    return (
      <Card
        title={danger.length > 0 ? 'About to be hurt' : 'Your turn'}
        sub={
          // The captain of a table has three buttons under this, and no room for the line.
          danger.length > 0 || (table !== null && p.seats.body)
            ? undefined
            : Number(g['turn'] ?? 1) > 1
              ? 'No organ is about to be hurt.'
              : p.together
                ? 'Letters say whose piece it is.'
                : 'Tap a cell to move it, the B-Cell for antibodies, or a germ to see what stops it.'
        }
      >
        {danger.slice(0, 4).map((q) => (
          <Clay
            key={q.key}
            kind="rest"
            hook="danger"
            onPress={() => hold({ kind: 'germ', key: q.key })}
          >
            <span>
              {nameOf(q.first)}
              <Small>reaches the {organDisplayName(String(q.first.organ))}</Small>
            </span>
            <span style={{ color: '#9E3A22', fontSize: 13 }}>−1</span>
          </Clay>
        ))}
        {inForce.map((c) => (
          <div
            key={c.id}
            data-in-force={c.id}
            style={{
              font: '700 13px/1.25 Nunito, sans-serif',
              color: c.kind === 'bad' ? '#8E3520' : c.kind === 'good' ? '#1C6B58' : '#4A3E50',
            }}
          >
            {c.text}
            {c.duration ? ` · ${c.duration}` : ''}
          </div>
        ))}
        {/* Always in sight, whatever is above them: what is in force can be longer than the panel. */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            // Three of them, played together, would cover what they stand under.
            position: table ? 'static' : 'sticky',
            bottom: -9,
            background: '#F4E3C3',
            paddingBottom: 4,
          }}
        >
          {table ? (
            <Clay kind="rest" hook="table" onPress={() => setAtTable(true)}>
              <span style={{ fontSize: 13 }}>Players</span>
            </Clay>
          ) : null}
          <Clay kind="rest" hook="messages" onPress={() => setMessages(table ? 'table' : 'system')}>
            <span style={{ fontSize: 13 }}>Messages</span>
          </Clay>
          {p.seats.body ? (
            <div style={{ display: 'grid', ...(table ? { gridColumn: '1 / -1' } : { order: -1 }) }}>
              <Clay kind="rest" hook="medicine" onPress={() => hold({ kind: 'medicine' })}>
                <span style={{ fontSize: 13 }}>Medicines</span>
              </Clay>
            </div>
          ) : null}
        </div>
      </Card>
    );
  };

  const newCards = (): ReactElement => (
    <Card
      title={arrivals.length > 0 ? 'New infections' : crisis ? crisis.name : 'A new turn'}
      sub={
        arrivals.length > 0 && crisis ? (
          <b data-reveal-crisis="">
            {crisis.name}. {crisis.effects.join('. ')}
          </b>
        ) : (
          (crisis?.why ?? undefined)
        )
      }
    >
      <div
        data-arrivals-grid=""
        style={{ borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 6 }}
      >
        {arrivals.map((iv) => {
          const { piece } = pieceFor(iv.type, germClass(iv), false);
          return (
            <div
              key={iv.id}
              data-new-card={iv.disease}
              style={{ display: 'flex', gap: 9, alignItems: 'center' }}
            >
              <img
                src={`/art/clay/board/${iv.unseen ? 'unknown' : piece}@3x.webp`}
                alt=""
                style={{ width: 46, height: 46, margin: -4, flexShrink: 0 }}
              />
              <span style={{ font: '900 15px/1.15 Nunito, sans-serif' }}>
                {nameOf(iv)}
                <Small>
                  {iv.unseen ? 'Your eyes are damaged' : typeDisplayName(iv.type)}. {where(iv)}
                  {cameFrom(iv) ? `. ${cameFrom(iv)}` : ''}
                </Small>
              </span>
            </div>
          );
        })}
      </div>
      {story.length > 0 ? (
        <Soft>Last turn: {story.map((l) => engineText(l.label)).join(', ')}.</Soft>
      ) : null}
    </Card>
  );

  /* ------------------------------------------------------- the screen ---- */

  // SIDEWAYS, IN THE WHOLE SCREEN. A browser turns a page by itself only from full screen, and only when
  // a finger asks. What this screen turned, it turns back when it is left.
  const turned = useRef(false);
  useEffect(
    () => () => {
      if (!turned.current || !document.fullscreenElement) return;
      void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );
  const goFull = (): void => {
    kitAudio.answer('tap');
    void document.documentElement
      .requestFullscreen?.()
      .then(() => {
        turned.current = true;
        return (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.(
          'landscape',
        );
      })
      .catch(() => undefined);
  };

  if (portrait)
    return (
      <Middle>
        <div style={{ font: '900 24px/1.2 Nunito, sans-serif' }}>Turn your phone sideways</div>
        <div style={{ font: '600 15px/1.35 Nunito, sans-serif', maxWidth: 320, color: '#C9DCDD' }}>
          The new board is played sideways.
        </div>
        <div style={{ width: 250 }}>
          <Clay kind="main" big hook="turn" onPress={goFull}>
            <Centre>Turn it for me</Centre>
          </Clay>
        </div>
        {onUpright ? (
          <div style={{ width: 250 }}>
            <Clay kind="rest" hook="upright" onPress={onUpright}>
              <Centre>Play on the old board</Centre>
            </Clay>
          </div>
        ) : null}
      </Middle>
    );

  /** The captain hands the points out; the others watch what is confirmed. */
  const shareCard = (slot: NonNullable<typeof share>): ReactElement => {
    const captain = String(slot.captain);
    const left = slot.captain === null ? 0 : poolLeft(draft, budgets, captain);
    return (
      <Card title={text('planning.allocation')}>
        <div data-allocation-left={left} style={{ font: '700 13px/1.25 Nunito, sans-serif' }}>
          {p.captain
            ? text('allocation.left', { n: left })
            : text('planning.pool', { n: slot.pool })}
        </div>
        {slot.budgets.map((b) => {
          const cap = b.pid === slot.captain;
          const n = cap ? left : planned(draft, budgets, b.pid);
          const name = p.nameOf(b.pid);
          const change = (by: 1 | -1): ReactElement => {
            const off = confirming || (by > 0 ? left <= 0 : n <= b.ap);
            return (
              <Clay
                kind="rest"
                off={off}
                hook={`share:${by > 0 ? 'add' : 'remove'}:${b.pid}`}
                label={text(by > 0 ? 'allocation.addLabel' : 'allocation.removeLabel', { name })}
                onPress={() =>
                  off
                    ? undefined
                    : setDraft((d) =>
                        by > 0
                          ? addPoint(d, budgets, captain, b.pid)
                          : removePoint(d, budgets, b.pid),
                      )
                }
              >
                <Centre>{by > 0 ? '+' : '−'}</Centre>
              </Clay>
            );
          };
          return (
            <div
              key={b.pid}
              data-share={b.pid}
              style={{
                display: 'grid',
                gridTemplateColumns: p.captain && !cap ? '1fr 46px 22px 46px' : '1fr auto',
                alignItems: 'center',
                gap: 4,
                minHeight: 46,
                font: '800 14px/1.2 Nunito, sans-serif',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
              {p.captain && !cap ? (
                <>
                  {change(-1)}
                  <span style={{ textAlign: 'center' }}>{n}</span>
                  {change(1)}
                </>
              ) : (
                <span>{n} AP</span>
              )}
            </div>
          );
        })}
      </Card>
    );
  };

  // THE LESSON'S BEAT: what to say and what to light, by the same rules as on the board before.
  const lesson = guide
    ? guideBeat(
        guide.lesson,
        guidePos,
        beat ? 'spread' : reading ? 'arrivals' : phase === 'command' ? 'command' : 'waiting',
        view,
      )
    : null;
  const f = beat?.list[beat.i];
  const dice = Array.isArray(f?.dice) ? (f.dice as unknown[]).length : 0;
  const ap = Number((p.together ? view.game : g)['ap'] ?? 0);
  // Together the pips are this player's own share, and there is no telling what it was.
  const apMax = p.together ? ap : Math.max(ap, Number(view.game['apMax'] ?? 0));
  const panel = beat ? (
    <Card title={engineText(f?.label ?? '')} sub={dice > 0 ? 'Rolling dice' : undefined} />
  ) : share !== null ? (
    shareCard(share)
  ) : reading ? (
    newCards()
  ) : focus.kind === 'germ' ? (
    (germCard(focus.key) ?? restCard())
  ) : focus.kind === 'cell' ? (
    cellCard(focus.cell)
  ) : focus.kind === 'organ' ? (
    organCard(focus.organ)
  ) : focus.kind === 'way' ? (
    wayCard(focus.route)
  ) : focus.kind === 'medicine' ? (
    medicineCard()
  ) : (
    restCard()
  );
  /** Whose each piece is, by the first letter of their name, together; nothing on this player's own. */
  const owners: Record<string, string> = {};
  if (table)
    for (const m of table.room.members)
      if (m.id !== table.me)
        for (const seat of m.seats) owners[String(seat)] = Array.from(m.name)[0] ?? '?';
  const undo = command && view.undo.available;

  return (
    <div
      data-oval=""
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        color: '#F4E8D2',
        background: 'radial-gradient(ellipse at 40% 30%, #143B41, #0A2127)',
      }}
    >
      <style>{OVAL_CSS}</style>
      <div
        style={{
          position: 'absolute',
          left: 3,
          top: 3,
          width: boardW - 4,
          height: size.h - 6,
          borderRadius: 20,
          background:
            'radial-gradient(circle at 18% 12%, #3A777A55, transparent 34%), radial-gradient(circle at 84% 88%, #0A262BAA, transparent 42%), radial-gradient(ellipse at 50% 46%, #2C666A, #1B464B 62%, #133439)',
          boxShadow:
            'inset 0 2px 1px #FFFFFF33, inset 0 -5px 10px #0007, inset 0 0 0 4px #17404599, 0 4px 10px #000A',
        }}
      />
      <Announcer store={beatStore} game={view.game} playing={beat !== null} />
      <Spoken
        groups={groups}
        cells={cellsOf(g)}
        residents={residentsOf(g)}
        organs={organsOf(g)}
        nodes={nodes}
        glow={glow}
        onTap={onTap}
      />
      <BoardPicture
        layout={layout}
        nodes={nodes}
        groups={groups}
        cells={cellsOf(g)}
        residents={residentsOf(g)}
        organs={organsOf(g)}
        glow={glow}
        inReach={inReach}
        selected={
          focus.kind === 'cell'
            ? focus.cell
            : focus.kind === 'germ'
              ? (groups.find((q) => q.ids.includes(focus.key))?.key ?? null)
              : focus.kind === 'organ'
                ? `res:${focus.organ}`
                : null
        }
        reached={reached}
        isNew={newOnes}
        owners={owners}
        signals={Object.fromEntries(
          groups.map((q) => [
            q.key,
            signalled(q).map((x) => ({
              who: Array.from(nameOfId(x.from))[0] ?? '?',
              signal: x.signal,
            })),
          ]),
        )}
        canHold={command}
        onTap={onTap}
      />
      <aside
        style={{
          position: 'absolute',
          right: 8,
          top: 7,
          bottom: 7,
          width: panelW - 6,
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            aria-label="Menu"
            data-press="menu"
            className="iw-press"
            onClick={() => {
              kitAudio.answer('tap');
              onMenu();
            }}
            style={{
              width: 44,
              height: 44,
              border: 0,
              borderRadius: 13,
              background: 'linear-gradient(#FBF2E0, #E9DAC0)',
              boxShadow: '0 4px 0 #A98F66',
              display: 'grid',
              placeItems: 'center',
              marginBottom: 4,
            }}
          >
            <svg width={20} height={16} aria-hidden="true">
              <path
                d="M1 2H19M1 8H19M1 14H19"
                stroke={INK}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            </svg>
          </button>
          <div
            aria-label={`${String(ap)} Action Points left`}
            data-ap={ap}
            data-bar-ap=""
            style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 4, borderRadius: 9 }}
          >
            {p.together && ap === 0 && phase === 'command' ? (
              <span style={{ font: '900 14px Nunito, sans-serif', color: '#A9C6C6' }}>0 AP</span>
            ) : null}
            {Array.from({ length: apMax }, (_, i) => (
              <span
                key={i}
                style={{
                  width: 15,
                  height: 15,
                  borderRadius: '50%',
                  boxShadow:
                    i < ap ? '0 2px 0 #9A6B17, 0 0 7px #FFD35E77' : 'inset 0 2px 3px #000A',
                  background:
                    i < ap ? 'radial-gradient(circle at 40% 30%, #FFE9A8, #EDB64B)' : '#0B1D20',
                }}
              />
            ))}
          </div>
          <div
            data-turn=""
            style={{
              background: '#0B1D20',
              borderRadius: 13,
              padding: '0 9px',
              height: 44,
              display: 'grid',
              placeItems: 'center',
              font: '900 14.5px Nunito, sans-serif',
            }}
          >
            <span aria-hidden="true">{turnShort(g)}</span>
            <span style={SPOKEN_ONLY}>{turnLine(g)}</span>
          </div>
        </div>
        {panel}
        <div style={{ flex: 1 }} />
        {note ? (
          <div
            role="status"
            style={{
              background: '#0B1D20',
              borderRadius: 12,
              padding: '7px 10px',
              font: '700 13px/1.25 Nunito, sans-serif',
              flexShrink: 0,
            }}
          >
            {note}
          </div>
        ) : null}
        {!p.seats.mine('bcell') ||
        share !== null ||
        (command && focus.kind === 'cell') ||
        (short && (reading || focus.kind === 'germ')) ||
        (reading && (arrivals.length > 1 || crisis !== null)) ? null : (
          <button
            type="button"
            className="iw-press"
            data-press="antibodies"
            data-tab="antibodies"
            aria-label={`Antibodies. ${CLASSES.map((c) => `${c} ${String(ab[c] ?? 0)}`).join(', ')}`}
            onClick={() => {
              if (beat) return;
              kitAudio.answer('tap');
              hold({ kind: 'cell', cell: 'bcell' });
            }}
            style={{
              flexShrink: 0,
              minHeight: 50,
              padding: '4px 8px 5px',
              border: 0,
              borderRadius: 14,
              marginBottom: 3,
              background: 'linear-gradient(#2F6167, #20484D)',
              boxShadow: 'inset 0 1px 0 #FFFFFF2E, 0 3.5px 0 #0A2226, 0 5px 8px #0006',
              color: '#FFF1D8',
              display: 'grid',
              gap: 4,
            }}
          >
            <span style={{ font: '900 13.5px/1 Nunito, sans-serif' }}>Antibodies</span>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              {CLASSES.map((c) => (
                <span key={c} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Dot family={c} d={12} />
                  <span
                    style={{
                      font: '900 14px/1 Nunito, sans-serif',
                      color: (ab[c] ?? 0) > 0 ? '#FFF1D8' : '#A9C6C6',
                    }}
                  >
                    {ab[c] ?? 0}
                  </span>
                </span>
              ))}
            </span>
          </button>
        )}
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {command ? (
            <button
              type="button"
              className="iw-press"
              data-press="undo"
              aria-disabled={!undo}
              onClick={() =>
                undo ? void send({ action: 'undo' }, 'tap') : setNote(whyNoUndo(view.undo))
              }
              style={{
                width: 50,
                height: 44,
                border: 0,
                borderRadius: 13,
                background: undo ? 'linear-gradient(#FBF2E0, #E9DAC0)' : '#1B3B40',
                boxShadow: undo ? '0 4px 0 #A98F66' : 'none',
                color: undo ? INK : '#8FB0B1',
                font: '900 12.5px Nunito, sans-serif',
              }}
            >
              Undo
            </button>
          ) : null}
          <div style={{ flex: 1 }}>
            {beat ? (
              <Clay kind="rest" big hook="skip" onPress={() => step(true)}>
                <Centre>Skip ahead</Centre>
              </Clay>
            ) : waitFor !== null && (phase !== 'command' || !reading) ? (
              <div
                data-waiting=""
                style={{
                  minHeight: 46,
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  borderRadius: 14,
                  background: '#1B3B40',
                  color: '#C9DCDD',
                  padding: '4px 8px',
                  font: '800 13px/1.2 Nunito, sans-serif',
                }}
              >
                {text(
                  phase === 'command'
                    ? 'table.waitEnd'
                    : phase === 'allocation'
                      ? 'table.waitAllocate'
                      : drawn !== null
                        ? 'table.waitBegin'
                        : 'table.waitDraw',
                  { name: waitFor },
                )}
              </div>
            ) : p.together && phase !== 'command' ? (
              // The captain's own steps before the turn: the cards are read, then the points handed out.
              <Clay
                kind="main"
                big
                off={confirming || drawn === null}
                hook={share ? 'confirm' : 'plan'}
                onPress={() => {
                  if (confirming || drawn === null) return;
                  if (share) void confirm();
                  else void send({ action: 'beginCommand' }, 'tap');
                }}
              >
                <Centre>
                  <span style={{ fontSize: 15 }}>
                    {text(share ? 'play.beginCommand' : 'reveal.plan')}
                  </span>
                </Centre>
              </Clay>
            ) : reading ? (
              <Clay
                kind="main"
                big
                hook="command"
                marks={{ 'data-dock-next': 'beginCommand' }}
                onPress={() => hold({ kind: 'none' })}
              >
                <Centre>
                  <span style={{ fontSize: 15 }}>{text('play.beginCommand')}</span>
                </Centre>
              </Clay>
            ) : (
              <Clay
                kind="main"
                big
                hook="end"
                marks={{ 'data-dock-next': 'endTurn' }}
                onPress={() => {
                  hold({ kind: 'none' });
                  setStory([]);
                  void send({ action: 'endCommand' }, 'endTurn');
                }}
              >
                <Centre>End turn</Centre>
              </Clay>
            )}
          </div>
        </div>
      </aside>
      {reading && cardsOwnScreen ? (
        <Over>
          <div style={{ width: 340 }}>{newCards()}</div>
          <div style={{ width: 200 }}>
            <Clay kind="main" big hook="command" onPress={() => hold({ kind: 'none' })}>
              <Centre>Start turn</Centre>
            </Clay>
          </div>
        </Over>
      ) : null}
      {messages !== null ? (
        <Drawer kind="log" onClose={() => setMessages(null)}>
          {table !== null && onSay !== null ? (
            <div
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}
            >
              {(['table', 'system'] as const).map((tab) => (
                <Clay
                  key={tab}
                  kind={messages === tab ? 'go' : 'rest'}
                  hook={`tab:${tab}`}
                  onPress={() => setMessages(tab)}
                >
                  <Centre>{text(tab === 'table' ? 'chat.table' : 'chat.system')}</Centre>
                </Clay>
              ))}
            </div>
          ) : null}
          {messages === 'table' && onSay !== null ? (
            <TableMessages lines={tableLines} onSay={onSay} />
          ) : (
            <LogPanel lines={logLinesOf(g)} titled={false} />
          )}
        </Drawer>
      ) : null}
      {atTable && table !== null ? (
        <Drawer kind="table" onClose={() => setAtTable(false)}>
          <TableView
            summary={tableSummary(table)}
            captain={p.captain}
            captainName={p.captainName}
            onGive={(seat, to) => onAssignSeat?.(seat, to)}
          />
        </Drawer>
      ) : null}
      {guide !== null && lesson !== null ? (
        <Spotlight
          sideways
          beatId={lesson.id}
          text={ovalWords(lesson.sayKey)}
          also={lesson.alsoKey !== null ? ovalWords(lesson.alsoKey) : null}
          stops={ovalStops(lesson.id, lesson.stops, lesson.shows)}
          thens={
            lesson.id === 't6.memory' || lesson.id === 't5.antivenom'
              ? [
                  text('guide.then.tap', {
                    action: text(
                      lesson.id === 't6.memory' ? 'action.memoryKill' : 'action.antivenom',
                    ),
                  }),
                ]
              : lesson.then.map((x) =>
                  x === null
                    ? ''
                    : text(x.key, {
                        ...x.params,
                        ...(x.params?.['action'] ? { action: text(x.params['action']) } : {}),
                      }),
                )
          }
          shows={lesson.shows}
          tell={lesson.tell}
          last={lesson.last}
          chapterEnd={lesson.chapterEnd}
          watch={beat !== null}
          count={(() => {
            const c = stepCount(guide.lesson, lesson.id);
            return c ? text('guide.count', c) : '';
          })()}
          onNext={() => {
            if (lesson.last) guide.onEnd('finished');
            else moveGuide(afterTold(guide.lesson, guidePos));
          }}
          onLeave={() => guide.onEnd(lesson.last ? 'declined' : 'left')}
        />
      ) : null}
      {about ? <PathogenCard subject={about} /> : null}
      {aboutCell ? <CellCard subject={aboutCell} /> : null}
    </div>
  );
}

const Small = ({ children }: { children: ReactNode }): ReactElement => (
  <span style={{ display: 'block', font: '700 12px/1.2 Nunito, sans-serif', opacity: 0.8 }}>
    {children}
  </span>
);
const Soft = ({ children }: { children: ReactNode }): ReactElement => (
  <div style={{ font: '600 13px/1.3 Nunito, sans-serif', color: '#4A3E50' }}>{children}</div>
);
export const Centre = ({ children }: { children: ReactNode }): ReactElement => (
  <span style={{ width: '100%', textAlign: 'center' }}>{children}</span>
);
const cover: CSSProperties = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 14,
  textAlign: 'center',
  color: '#FFF1D8',
};
export const Middle = ({ children }: { children: ReactNode }): ReactElement => (
  <div style={{ ...cover, background: '#0E2A30', padding: 16 }}>{children}</div>
);
export const Over = ({ children }: { children: ReactNode }): ReactElement => (
  <div data-over-screen="" style={{ ...cover, background: '#0A1F24E8', zIndex: 40 }}>
    {children}
  </div>
);
