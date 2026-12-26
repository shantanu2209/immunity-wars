/**
 * THE OVAL BOARD, PLAYED: the board Shantanu chose on 26 December 2026, with a whole game on it. The real
 * engine through the real session, the whole body, and everything a player does in a turn.
 *
 * On UAT only, until it is built into the play screen. Its words are in English and not in the catalogue
 * for that reason: they move there with it.
 */
import { FAMILIES, MODES } from '@immunity-wars/content';
import {
  LocalSession,
  MemoryStorage,
  poolFor,
  seededDice,
  type BurstFrame,
  type SessionView,
  type ViewState,
} from '@immunity-wars/session';
import {
  beatText,
  beatsToPlay,
  bodyOffers,
  cellDisplayName,
  cellRoleText,
  diseaseDisplayName,
  dockRows,
  effectChips,
  engineText,
  familyDisplayName,
  offeredActions,
  organDisplayName,
  organEffectText,
  pieceFor,
  produceFor,
  residentDisplayName,
  revealCrisis,
  routeDisplayName,
  spreadStory,
  turnShort,
  typeDisplayName,
  type BoardOffer,
  type ButtonOffer,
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

import { BUSY_PLACED, BUSY_WRITTEN } from './opening';
import { UatReportModal } from '../../UatReportModal';
import { ReportActionLog, buildUatReport, downloadUatReport } from '../../uatReport';
import { BoardPicture, type Tap } from './BoardPicture';
import { laneOf, oval } from './layouts';
import {
  antibodyFor,
  attacksNow,
  cellsOf,
  germClass,
  germsOf,
  groupsOf,
  organsOf,
  reachedNext,
  residentsOf,
  stepsLeft,
  type Germ,
} from './model';

type Difficulty = 'training' | 'normal' | 'hard';
type Opening = 'new' | 'busy';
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

/** A fresh deal each game; `?deal=7` in the address plays that one again, for looking into something. */
const dealNo = (): number =>
  Number(new URLSearchParams(location.search).get('deal') ?? 0) ||
  1 + Math.floor(Math.random() * 1e9);

/** The build a report names. */
const UAT_BUILD = import.meta.env.VITE_UAT_BUILD ?? import.meta.env.MODE;

/** Why there is nothing to take back, in the words of what was last done. */
const whyNoUndo = (u: SessionView['undo'] | undefined): string =>
  u?.reason === 'committed'
    ? 'Undo takes back moves. The last thing you did was an action, and those stay done.'
    : u?.reason === 'revealed'
      ? 'That move showed you what a hidden germ is, so it stays done.'
      : 'No move to take back yet.';

async function newGame(difficulty: Difficulty, opening: Opening): Promise<LocalSession> {
  const mode = MODES.find((m) => m.id === 'fullBody');
  const pool = mode ? poolFor(mode.packs) : undefined;
  return Promise.resolve(
    LocalSession.createGame(
      {
        difficulty,
        ...(pool ? { pool } : {}),
        ...(opening === 'busy' ? { placed: [...BUSY_PLACED], written: [...BUSY_WRITTEN] } : {}),
      },
      {
        storage: new MemoryStorage(),
        saveId: 'oval-board',
        rails: { dice: seededDice(dealNo()) },
      },
    ),
  );
}

/* ---------------------------------------------- the panel's parts ---- */

function Clay({
  children,
  onPress,
  kind,
  big = false,
  off = false,
  hook,
}: {
  children: ReactNode;
  onPress: () => void;
  kind: 'go' | 'main' | 'rest';
  big?: boolean;
  off?: boolean;
  hook?: string;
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

export function BoardPlay(): ReactElement {
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [opening, setOpening] = useState<Opening>('new');
  const [started, setStarted] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cardsOwnScreen, setCardsOwnScreen] = useState(false);
  const [view, setView] = useState<SessionView | null>(null);
  const [focus, setFocus] = useState<Focus>({ kind: 'none' });
  const [note, setNote] = useState<string | null>(null);
  const [beat, setBeat] = useState<{ list: readonly BurstFrame[]; i: number } | null>(null);
  const [story, setStory] = useState<readonly StoryLine[]>([]);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  /** The turn's new cards, until the player does anything at all. */
  const [unread, setUnread] = useState(true);
  const [known, setKnown] = useState<ReadonlySet<string>>(new Set());
  const session = useRef<LocalSession | null>(null);
  /** What was done, for a report of this very game (UAT only, as this page is). */
  const log = useRef(new ReportActionLog());
  const [reporting, setReporting] = useState(false);
  const before = useRef<ViewState | null>(null);

  useEffect(() => {
    const on = (): void => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const start = useCallback((d: Difficulty, o: Opening): void => {
    void newGame(d, o).then((s) => {
      session.current?.dispose();
      log.current.clear();
      session.current = log.current.attach(s);
      setBeat(null);
      setStory([]);
      setNote(null);
      setFocus({ kind: 'none' });
      s.subscribe((ev) => {
        if (ev.kind === 'view') setView(ev.view);
        if (ev.kind === 'burst') {
          const was = before.current ?? {};
          const play = beatsToPlay(was, ev.frames);
          setStory(spreadStory(was, ev.frames));
          if (play.length > 0) setBeat({ list: play, i: 0 });
        }
      });
      setView(s.getView());
      setKnown(new Set(germsOf(s.getView().game).map((iv) => iv.id)));
      setUnread(true);
      void s.sendAction({ action: 'draw' });
    });
  }, []);
  useEffect(() => {
    start(difficulty, opening);
  }, [difficulty, opening, start]);

  // THE SPREAD, a beat at a time at the ruled pace; a tap skips ahead.
  useEffect(() => {
    if (!beat) return;
    const f = beat.list[beat.i];
    const dice = Array.isArray(f?.dice) && f.dice.length > 0;
    const id = setTimeout(
      () => setBeat(beat.i + 1 < beat.list.length ? { ...beat, i: beat.i + 1 } : null),
      dice ? DICE_MS : FRAME_MS,
    );
    return () => clearTimeout(id);
  }, [beat]);

  const g: ViewState = beat?.list[beat.i]?.view ?? view?.game ?? {};
  const phase = String(view?.game['phase'] ?? '');
  const over =
    view !== null && beat === null && (Boolean(view.game['won']) || Boolean(view.game['lost']));
  const drawn = view?.game['drawn'] ?? null;
  // The view carries no list of what a turn drew, so it is what was not in the body before the draw.
  const arrivals = useMemo(
    () => germsOf(view?.game ?? {}).filter((iv) => !known.has(iv.id)),
    [view, known],
  );
  const crisis = view ? revealCrisis(view.game, effectChips(view)) : null;
  // THE CELLS ARE THE PLAYER'S AS SOON AS THE CARDS ARE DEALT. The cards stand beside the board until the
  // first thing done, and nothing waits for them to be put away: a stage where a cell or an antibody
  // could not be pressed, and said nothing, is what he met on 26 December.
  const reading =
    unread &&
    beat === null &&
    phase === 'command' &&
    !over &&
    (arrivals.length > 0 || crisis !== null || story.length > 0);

  // The next turn's cards are dealt when the spread has been seen, as in the game itself.
  useEffect(() => {
    const s = session.current;
    if (!s || !view || beat || over) return;
    if (phase === 'infection' && drawn === null) {
      setKnown(new Set(germsOf(view.game).map((iv) => iv.id)));
      setUnread(true);
      void s.sendAction({ action: 'draw' });
    } else if (phase === 'infection') void s.sendAction({ action: 'beginCommand' });
  }, [view, beat, over, phase, drawn]);

  const send = useCallback(
    async (action: Record<string, unknown>, sound: KitSound): Promise<void> => {
      const s = session.current;
      if (!s) return;
      before.current = s.getView().game;
      setUnread(false);
      const out = await s.sendAction(action);
      if (out.ok) {
        setNote(null);
        kitAudio.answer(sound);
      } else {
        kitAudio.answer('refuse');
        setNote(engineText(out.error ?? ''));
      }
    },
    [],
  );

  const hold = useCallback((f: Focus): void => {
    setFocus(f);
    setNote(null);
    setUnread(false);
    const s = session.current;
    if (!s) return;
    const cell = f.kind === 'cell' ? f.cell : null;
    const resident = f.kind === 'organ' ? f.organ : null;
    s.setSelection({ cell, family: null, resident });
  }, []);

  const command = view !== null && phase === 'command' && beat === null && !over;
  const offered = useMemo(() => (view && command ? offeredActions(view) : null), [view, command]);
  const attacks = useMemo(() => (view && command ? attacksNow(view) : null), [view, command]);
  const groups = useMemo(() => groupsOf(germsOf(g)), [g]);
  const reached = useMemo(
    () => (view && command ? reachedNext(view) : new Map<string, number>()),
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
  const layout = useMemo(() => oval(boardW, size.h), [boardW, size.h]);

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
      setBeat(beat.i + 1 < beat.list.length ? { ...beat, i: beat.i + 1 } : null);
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
  const ab = (g['ab'] as Record<string, number> | undefined) ?? {};
  const nameOf = (iv: Germ): string =>
    iv.unseen ? 'Unknown germ' : diseaseDisplayName(iv.disease);

  const germCard = (key: string): ReactElement | null => {
    const grp = groups.find((q) => q.key === key) ?? groups.find((q) => q.ids.includes(key));
    if (!grp || !view) return null;
    const iv = grp.first;
    const offers = grp.ids.flatMap((id) => attacks?.byGerm.get(id) ?? []);
    const rows = [
      ...new Map(offers.map((o) => [`${o.action}:${o.cell ?? o.organ ?? ''}`, o])).values(),
    ];
    const make = antibodyFor(view, iv);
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
              Make {make.family} antibody<Small>then coat or neutralise it</Small>
            </span>
            <Ap n={1} />
          </Clay>
        ) : null}
        {command && rows.length === 0 && !make?.offer && !net ? (
          <Soft>{iv.unseen ? 'Send a cell next to it to see what it is.' : beatText(iv.type)}</Soft>
        ) : null}
      </Card>
    );
  };

  const organCard = (o: string): ReactElement | null => {
    if (!view) return null;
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
    if (!view || !offered) return [];
    const all: readonly (BoardOffer | ButtonOffer)[] = [...offered.board, ...offered.buttons];
    return dockRows(view).map((row) => {
      const one = row.offerId === null ? undefined : all.find((o) => o.id === row.offerId);
      if (one)
        return (
          <Clay
            key={row.action}
            kind="go"
            hook={`act:${row.action}`}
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
    if (!view || !offered) return null;
    if (aim !== null && inReach.size > 0) return aimCard(aim);
    if (k === 'bcell') return antibodyCard();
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
              onPress={() => void send(b.params, 'move')}
            >
              <span>To the blood</span>
              <Ap n={1} />
            </Clay>
          ))}
        {dockRows(view).length === 0 ? <Soft>{offered.reason ?? cellRoleText(k)}</Soft> : null}
      </Card>
    );
  };

  /** THE B-CELL'S CARD: every class made from here, and every antibody in store used from here. */
  const antibodyCard = (): ReactElement | null => {
    if (!view || !offered) return null;
    const caps = view.queries.perFamily['capFam'] as Record<string, unknown> | undefined;
    return (
      <Card title="Make antibodies" sub={short ? undefined : '1 AP each. Green fits a germ here.'}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          {CLASSES.map((f) => {
            const made = produceFor(view, f);
            const fits = groups.some((q) => germClass(q.first) === f && !q.first.unseen);
            const off = made.offer === null;
            return (
              <button
                key={f}
                type="button"
                className="iw-press"
                data-make={f}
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
          {dockRows(view).map((row) => {
            const one = offered.board.find((o) => o.id === row.offerId);
            return (
              <button
                key={row.action}
                type="button"
                className="iw-press"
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
    if (!view) return null;
    const all = bodyOffers(view).buttons;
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

  const wayCard = (r: string): ReactElement => {
    const here = groups.filter((q) => laneOf(q.place) === `route:${r}`);
    return (
      <Card
        title={`${routeDisplayName(r)}: a way in`}
        sub={here.length === 0 ? 'Nothing is coming in here now.' : undefined}
      >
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

  const restCard = (): ReactElement => {
    const danger = groups.filter(
      (q) =>
        q.first.zone === 'branch' &&
        q.first.organ &&
        reached.has(q.first.organ) &&
        stepsLeft(q.first).n > 0,
    );
    return danger.length > 0 ? (
      <Card title="If you end the turn now" sub="These reach an organ and damage it:">
        {danger.slice(0, 4).map((q) => (
          <Clay
            key={q.key}
            kind="rest"
            hook="danger"
            onPress={() => hold({ kind: 'germ', key: q.key })}
          >
            <span>
              {nameOf(q.first)}
              <Small>to the {organDisplayName(String(q.first.organ))}</Small>
            </span>
            <span style={{ color: '#9E3A22', fontSize: 13 }}>−1</span>
          </Clay>
        ))}
      </Card>
    ) : (
      <Card
        title="Your turn"
        sub="Tap a cell to move it, the B-Cell to make antibodies, or a germ to see what can stop it. No organ is about to be hurt."
      />
    );
  };

  const newCards = (): ReactElement => (
    <Card
      title={arrivals.length > 0 ? 'New infections' : crisis ? crisis.name : 'A new turn'}
      sub={
        arrivals.length > 0 && crisis ? (
          <b>
            {crisis.name}. {crisis.effects.join('. ')}
          </b>
        ) : (
          (crisis?.why ?? undefined)
        )
      }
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
              </Small>
            </span>
          </div>
        );
      })}
      {story.length > 0 ? (
        <Soft>Last turn: {story.map((l) => engineText(l.label)).join(', ')}.</Soft>
      ) : null}
    </Card>
  );

  /* ------------------------------------------------------- the screen ---- */

  const goFull = (): void => {
    setStarted(true);
    kitAudio.answer('tap');
    const el = document.documentElement;
    void el
      .requestFullscreen?.()
      .then(() =>
        (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.(
          'landscape',
        ),
      )
      .catch(() => undefined);
  };

  if (!started)
    return (
      <Middle>
        <div style={{ font: '900 26px/1.15 Nunito, sans-serif' }}>The oval board</div>
        <div
          style={{
            font: '600 15px/1.35 Nunito, sans-serif',
            maxWidth: 440,
            color: '#C9DCDD',
          }}
        >
          A whole game on it, with the whole body. The menu has the difficulty, and a busy body to
          start from.
        </div>
        <div style={{ width: 180 }}>
          <Clay kind="main" big hook="start" onPress={goFull}>
            <Centre>Play</Centre>
          </Clay>
        </div>
        <a href="/" style={{ color: '#9FC0C2', font: '700 14px Nunito, sans-serif', padding: 12 }}>
          Back to the game
        </a>
      </Middle>
    );
  if (portrait)
    return (
      <Middle>
        <div style={{ font: '900 22px/1.2 Nunito, sans-serif' }}>Turn your phone sideways</div>
      </Middle>
    );

  const f = beat?.list[beat.i];
  const dice = Array.isArray(f?.dice) ? (f.dice as unknown[]).length : 0;
  const ap = Number(g['ap'] ?? 0);
  const apMax = Math.max(ap, Number(view?.game['apMax'] ?? 0));
  const panel = beat ? (
    <Card title={engineText(f?.label ?? '')} sub={dice > 0 ? 'Rolling dice' : undefined} />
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
  const undo = command && view.undo.available;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: 'radial-gradient(ellipse at 40% 30%, #143B41, #0A2127)',
      }}
    >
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
      <BoardPicture
        layout={layout}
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
              setMenu(true);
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
            style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 4 }}
          >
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
            {turnShort(g)}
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
        {(command && focus.kind === 'cell') || (short && reading) ? null : (
          <button
            type="button"
            className="iw-press"
            data-press="antibodies"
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
                undo ? void send({ action: 'undo' }, 'tap') : setNote(whyNoUndo(view?.undo))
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
              <Clay kind="rest" big hook="skip" onPress={() => setBeat(null)}>
                <Centre>Skip ahead</Centre>
              </Clay>
            ) : reading ? (
              <Clay kind="main" big hook="command" onPress={() => hold({ kind: 'none' })}>
                <Centre>Start turn</Centre>
              </Clay>
            ) : (
              <Clay
                kind="main"
                big
                hook="end"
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
      {over ? (
        <Over>
          <div
            data-over={view.game['won'] ? 'won' : 'lost'}
            style={{
              font: '900 34px/1.1 Nunito, sans-serif',
              color: view.game['won'] ? '#6FE9CB' : '#F58A6E',
            }}
          >
            {view.game['won'] ? 'The body is safe' : 'The body is lost'}
          </div>
          <div style={{ font: '700 16px Nunito, sans-serif' }}>
            {view.game['won']
              ? `Cleared on turn ${String(view.game['turn'])}`
              : `${organDisplayName(String((view.game['lost'] as { organ?: string } | null)?.organ ?? 'brain'))} failed on turn ${String(view.game['turn'])}`}
          </div>
          <div style={{ width: 220 }}>
            <Clay kind="main" big hook="again" onPress={() => start(difficulty, opening)}>
              <Centre>Play it again</Centre>
            </Clay>
          </div>
        </Over>
      ) : null}
      {menu ? (
        <Over>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px 12px',
              width: Math.min(440, size.w - 40),
            }}
          >
            <Pick
              title="Game"
              now={opening}
              all={{ new: 'From turn 1', busy: 'A busy body' }}
              set={setOpening}
            />
            <Pick
              title="Difficulty"
              now={difficulty}
              all={{ training: 'Easy', normal: 'Normal', hard: 'Hard' }}
              set={setDifficulty}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div style={{ width: 190 }}>
              <Clay kind="rest" hook="cards" onPress={() => setCardsOwnScreen(!cardsOwnScreen)}>
                <span style={{ fontSize: 13.5 }}>
                  New cards: {cardsOwnScreen ? 'own screen' : 'beside the board'}
                </span>
              </Clay>
            </div>
            <div style={{ width: 130 }}>
              <Clay
                kind="rest"
                hook="medicine"
                onPress={() => {
                  setMenu(false);
                  hold({ kind: 'medicine' });
                }}
              >
                <Centre>Medicines</Centre>
              </Clay>
            </div>
            <div style={{ width: 140 }}>
              <Clay
                kind="rest"
                hook="report"
                onPress={() => {
                  setMenu(false);
                  setReporting(true);
                }}
              >
                <Centre>Report issue</Centre>
              </Clay>
            </div>
            <div style={{ width: 130 }}>
              <Clay
                kind="rest"
                hook="restart"
                onPress={() => {
                  setMenu(false);
                  start(difficulty, opening);
                }}
              >
                <Centre>Start again</Centre>
              </Clay>
            </div>
            <div style={{ width: 130 }}>
              <Clay
                kind="main"
                hook="close"
                onPress={() => {
                  kitAudio.answer('tap');
                  setMenu(false);
                }}
              >
                <Centre>Play</Centre>
              </Clay>
            </div>
          </div>
        </Over>
      ) : null}
      {reporting ? (
        <UatReportModal
          build={UAT_BUILD}
          screen="oval"
          turn={Number(view?.game['turn'] ?? 0)}
          phase={phase}
          actionCount={log.current.list().length}
          onCancel={() => setReporting(false)}
          onDownload={(text) => {
            downloadUatReport(
              buildUatReport({
                session: session.current,
                view: view?.game ?? null,
                build: UAT_BUILD,
                screen: 'oval',
                note: text,
                actions: log.current.list(),
                viewport: `${String(size.w)}x${String(size.h)}`,
              }),
            );
            setReporting(false);
          }}
        />
      ) : null}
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
const Centre = ({ children }: { children: ReactNode }): ReactElement => (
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
const Middle = ({ children }: { children: ReactNode }): ReactElement => (
  <div style={{ ...cover, background: '#0E2A30', padding: 16 }}>{children}</div>
);
const Over = ({ children }: { children: ReactNode }): ReactElement => (
  <div data-over-screen="" style={{ ...cover, background: '#0A1F24E8', zIndex: 40 }}>
    {children}
  </div>
);

function Pick<T extends string>({
  title,
  now,
  all,
  set,
}: {
  title: string;
  now: T;
  all: Readonly<Record<T, string>>;
  set: (v: T) => void;
}): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ font: '800 13px Nunito, sans-serif', color: '#9FC0C2' }}>{title}</div>
      {(Object.keys(all) as T[]).map((k) => (
        <button
          key={k}
          type="button"
          data-pick={k}
          aria-pressed={now === k}
          onClick={() => {
            kitAudio.answer('tap');
            set(k);
          }}
          style={{
            minHeight: 44,
            border: 0,
            borderRadius: 13,
            background: now === k ? 'linear-gradient(#7BECD1, #5ADFC0)' : '#F4E3C3',
            color: INK,
            font: '900 15px Nunito, sans-serif',
          }}
        >
          {all[k]}
        </button>
      ))}
    </div>
  );
}
