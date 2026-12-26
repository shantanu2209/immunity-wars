/**
 * STEP 2 INTERACTIVE LANDSCAPE BOARD LAB (`/boards.html`).
 *
 * Playable against the REAL `LocalSession` engine and `offeredActions(view)`.
 * Updated after Claude's review of PR #293:
 * - Real engine phases (`infection` + `drawn` -> `beginCommand`; `command` -> `endCommand`).
 * - Included in the UAT build so Shantanu can play all 3 boards on the S25.
 * - Uses the game's real `/art/clay/board/*@3x.webp` pictures (cells, germs, organs, entries).
 * - Two identical deterministic seeded openings across all 3 boards (Turn 1 and Busy ~Turn 7).
 * - Full-screen board: all switches live behind ONE `Controls` button.
 * - All 22 lanes fit simultaneously inside the viewport (faint & slim when quiet, expanded when busy).
 * - One-tap 7-cell dock with 44px targets on all 3 layouts, plus Pointer Events drag-and-drop.
 * - Round layout uses spaced clay pictures on clean concentric rings with no clipped text.
 */
import { DZINFO, MODES, ORGANS } from '@immunity-wars/content';
import {
  LocalSession,
  MemoryStorage,
  poolFor,
  seededDice,
  type SessionView,
} from '@immunity-wars/session';
import { offeredActions, type BoardOffer } from '@immunity-wars/ui';
import { COLOUR, RADIUS, TYPE } from '@immunity-wars/ui/kit';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from 'react';

import {
  BUSY_PLACED,
  BUSY_WRITTEN,
  CELL_LABELS,
  SEVEN_CELLS,
  SIZE_PRESETS,
  buildLanes,
  cellArtPath,
  computeLaneStatuses,
  entryArtPath,
  invaderArtPath,
  laneIdOf,
  laneRowWeight,
  laneStepsLeftToRight,
  locationKey,
  nextPhaseButton,
  organArtPath,
  type BoardMode,
  type GermStyle,
  type LaneDescriptor,
  type NewCardMode,
  type OpeningId,
  type PoolChoice,
  type SizePresetId,
} from './boardLayout';

interface InvaderItem {
  id: string;
  disease: string;
  type: string;
  novel: boolean;
  tagged: boolean;
  hp: number;
  maxhp: number;
  zone: string;
  lane?: string;
  organ?: string;
  step?: number;
}

interface CellItem {
  key: string;
  zone: string;
  lane?: string;
  organ?: string;
  step?: number;
  alive: boolean;
}

async function createSeededOpening(
  poolChoice: PoolChoice,
  opening: OpeningId,
): Promise<LocalSession> {
  const mode = MODES.find((m) => m.id === (poolChoice === 'fullBody' ? 'fullBody' : 'standard'));
  const pool = mode && mode.id !== 'standard' ? poolFor(mode.packs) : undefined;
  const session = LocalSession.createGame(
    {
      difficulty: 'normal',
      ...(pool ? { pool } : {}),
      ...(opening === 'turn7' ? { placed: [...BUSY_PLACED], written: [...BUSY_WRITTEN] } : {}),
    },
    {
      storage: new MemoryStorage(),
      saveId: `board-lab-${poolChoice}-${opening}`,
      rails: { dice: seededDice(20261226) },
    },
  );
  await session.sendAction({ action: 'draw' });
  return session;
}

function germFrameStyle(germStyle: GermStyle): CSSProperties {
  if (germStyle === 'outlined') {
    return {
      borderRadius: '50%',
      background: 'rgba(255,247,232,0.16)',
      boxShadow: '0 0 0 2px #FFF7E8, 0 2px 6px rgba(0,0,0,0.65)',
    };
  }
  if (germStyle === 'dark-base') {
    return {
      borderRadius: '50%',
      background: 'rgba(10,10,14,0.88)',
      boxShadow: `0 0 0 1.5px ${COLOUR.coral}, 0 2px 6px rgba(0,0,0,0.7)`,
    };
  }
  return {};
}

function ChipBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        minHeight: 40,
        border: `1.5px solid ${active ? COLOUR.mint : COLOUR.creamSunkEdge}`,
        background: active ? COLOUR.mint : COLOUR.well,
        color: active ? COLOUR.mintInk : COLOUR.onDark,
        borderRadius: RADIUS.pill,
        padding: '4px 11px',
        fontFamily: TYPE.family,
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
}

export function BoardLab(): ReactElement {
  const [boardMode, setBoardMode] = useState<BoardMode>('fixed-map');
  const [poolChoice, setPoolChoice] = useState<PoolChoice>('fullBody');
  const [opening, setOpening] = useState<OpeningId>('turn7');
  const [presetId, setPresetId] = useState<SizePresetId>('fill');
  const [cardMode, setCardMode] = useState<NewCardMode>('on-board');
  const [germStyle, setGermStyle] = useState<GermStyle>('outlined');
  const [selectedLaneId, setSelectedLaneId] = useState<string>('route:nose');
  const [controlsOpen, setControlsOpen] = useState<boolean>(false);
  const [statusNote, setStatusNote] = useState<string>(
    'Tap a cell below, then tap or drag onto a glowing slot.',
  );
  const [cardDismissedForKey, setCardDismissedForKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ cellKey: string; x: number; y: number } | null>(
    null,
  );

  const sessionRef = useRef<LocalSession | null>(null);
  const [view, setView] = useState<SessionView | null>(null);

  const bootSession = useCallback((choice: PoolChoice, op: OpeningId) => {
    void createSeededOpening(choice, op).then((s) => {
      sessionRef.current?.dispose();
      sessionRef.current = s;
      s.subscribe((ev) => {
        if (ev.kind === 'view') setView(ev.view);
      });
      const v = s.getView();
      setView(v);
      setCardDismissedForKey(null);
      const invs = Array.isArray(v.game['invaders']) ? (v.game['invaders'] as InvaderItem[]) : [];
      const firstInv = invs[0];
      if (firstInv) {
        if (firstInv.zone === 'route' && firstInv.lane) setSelectedLaneId(`route:${firstInv.lane}`);
        else if (firstInv.zone === 'branch' && firstInv.organ)
          setSelectedLaneId(`organ:${firstInv.organ}`);
      }
      setStatusNote(
        `${op === 'turn7' ? 'Busy Turn ~7' : 'Turn 1'} · ${choice === 'fullBody' ? '16 organs' : '7 organs'} · ${invs.length} germs`,
      );
    });
  }, []);

  useEffect(() => {
    bootSession(poolChoice, opening);
    return () => {
      sessionRef.current?.dispose();
    };
  }, [bootSession, poolChoice, opening]);

  const send = useCallback(async (action: Record<string, unknown>, label: string) => {
    const s = sessionRef.current;
    if (!s) return;
    const out = await s.sendAction(action);
    setStatusNote(out.ok ? `OK: ${label}` : `Refused: ${out.error ?? 'rejected'}`);
  }, []);

  const selectCell = useCallback((cellKey: string) => {
    const s = sessionRef.current;
    if (!s) return;
    s.setSelection({ cell: cellKey, family: null, resident: null });
    setStatusNote(`${CELL_LABELS[cellKey] ?? cellKey} selected`);
  }, []);

  const preset = useMemo(
    () => SIZE_PRESETS.find((p) => p.id === presetId) ?? SIZE_PRESETS[0]!,
    [presetId],
  );

  const game = view?.game ?? {};
  const organsMap = useMemo(
    () => (game['organs'] as Record<string, { hp?: number; max?: number }> | undefined) ?? {},
    [game],
  );
  const organKeys = useMemo(() => Object.keys(organsMap), [organsMap]);
  const lanes = useMemo(() => buildLanes(organKeys), [organKeys]);

  const invaders: InvaderItem[] = useMemo(() => {
    const raw = (game['invaders'] as unknown[] | undefined) ?? [];
    return raw.map((x) => {
      const iv = x as Record<string, unknown>;
      return {
        id: String(iv['id'] ?? ''),
        disease: String(iv['disease'] ?? '?'),
        type: String(iv['type'] ?? 'virus'),
        novel: iv['novel'] === true,
        tagged: iv['tagged'] === true,
        hp: Number(iv['hp'] ?? 1),
        maxhp: Number(iv['maxhp'] ?? 1),
        zone: String(iv['zone'] ?? 'hub'),
        lane: typeof iv['lane'] === 'string' ? iv['lane'] : undefined,
        organ: typeof iv['organ'] === 'string' ? iv['organ'] : undefined,
        step: typeof iv['step'] === 'number' ? iv['step'] : 0,
      };
    });
  }, [game]);

  const cells: CellItem[] = useMemo(() => {
    const raw = (game['cells'] as Record<string, Record<string, unknown>> | undefined) ?? {};
    return Object.entries(raw).map(([key, c]) => ({
      key,
      zone: String(c['zone'] ?? 'hub'),
      lane: typeof c['lane'] === 'string' ? c['lane'] : undefined,
      organ: typeof c['organ'] === 'string' ? c['organ'] : undefined,
      step: typeof c['step'] === 'number' ? c['step'] : 0,
      alive: c['alive'] !== false,
    }));
  }, [game]);

  const laneStatuses = useMemo(
    () => computeLaneStatuses(lanes, invaders, cells, organsMap, selectedLaneId),
    [lanes, invaders, cells, organsMap, selectedLaneId],
  );

  const selectedCellKey = view?.selection.cell ?? null;
  const offered = useMemo(() => (view ? offeredActions(view) : null), [view]);

  const moveOffersBySlot = useMemo(() => {
    const map = new Map<string, BoardOffer>();
    if (!offered) return map;
    for (const o of offered.board) {
      if ((o.kind === 'move' || o.kind === 'hop') && o.located) {
        map.set(locationKey(o.located), o);
      }
    }
    return map;
  }, [offered]);

  const attackOffersByInvader = useMemo(() => {
    const map = new Map<string, BoardOffer>();
    if (!offered) return map;
    for (const o of offered.board) {
      if (o.kind === 'attack' && o.invaderId) {
        map.set(o.invaderId, o);
      }
    }
    return map;
  }, [offered]);

  const phase = String(game['phase'] ?? 'infection');
  const turn = Number(game['turn'] ?? 1);
  const ap = Number(game['ap'] ?? 0);
  const drawn =
    (game['drawn'] as { dz?: string; name?: string; type?: string; lane?: string } | null) ?? null;
  const phaseBtn = nextPhaseButton(phase, drawn !== null);
  const drawnKey = drawn ? `${turn}:${phase}:${drawn.dz ?? drawn.name ?? ''}` : null;
  const showDrawnCard = drawn !== null && drawnKey !== null && cardDismissedForKey !== drawnKey;
  const drawnInfo = drawn?.dz
    ? (DZINFO as Record<string, { b?: string; t?: string }>)[drawn.dz]
    : undefined;

  const selectedLane: LaneDescriptor = lanes.find((l) => l.id === selectedLaneId) ?? lanes[0]!;

  const moveRef = useRef(moveOffersBySlot);
  moveRef.current = moveOffersBySlot;
  const atkRef = useRef(attackOffersByInvader);
  atkRef.current = attackOffersByInvader;

  const startCellDrag = (cellKey: string, e: ReactPointerEvent<HTMLButtonElement>) => {
    selectCell(cellKey);
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) moved = true;
      if (moved) setDragState({ cellKey, x: ev.clientX, y: ev.clientY });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        setDragState(null);
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const invEl = el?.closest?.('[data-drop-invader]') as HTMLElement | null;
        if (invEl?.dataset['dropInvader']) {
          const atk = atkRef.current.get(invEl.dataset['dropInvader']);
          if (atk) {
            void send(atk.params, atk.label);
            return;
          }
        }
        const slotEl = el?.closest?.('[data-drop-key]') as HTMLElement | null;
        const dk = slotEl?.dataset['dropKey'];
        if (dk) {
          const mv = moveRef.current.get(dk);
          if (mv) void send(mv.params, mv.label);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const renderCellPic = (cellKey: string, px: number): ReactElement => (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        width: px,
        height: px,
        flexShrink: 0,
      }}
    >
      <img
        alt=""
        draggable={false}
        src="/art/clay/board/base@3x.webp"
        style={{ position: 'absolute', inset: 0, width: px, height: px, pointerEvents: 'none' }}
      />
      <img
        alt={CELL_LABELS[cellKey] ?? cellKey}
        draggable={false}
        src={cellArtPath(cellKey)}
        style={{ position: 'absolute', inset: 0, width: px, height: px, pointerEvents: 'none' }}
      />
    </span>
  );

  const renderSlot = (slotKey: string, label: string, slim = false): ReactElement => {
    const moveOffer = moveOffersBySlot.get(slotKey);
    const slotCells = cells.filter((c) => locationKey(c) === slotKey);
    const slotInv = invaders.filter((iv) => locationKey(iv) === slotKey);
    const isDrop = moveOffer !== undefined;
    const isHarm = slotInv.length > 0;
    const iconPx = slim ? 16 : 38;

    return (
      <div
        key={slotKey}
        data-drop-key={slotKey}
        onClick={() => {
          if (moveOffer) void send(moveOffer.params, moveOffer.label);
        }}
        style={{
          flex: 1,
          minWidth: slim ? 18 : 44,
          minHeight: slim ? 10 : 44,
          borderRadius: slim ? 4 : 9,
          background: isDrop
            ? 'rgba(255, 224, 138, 0.22)'
            : isHarm
              ? 'rgba(232, 103, 74, 0.16)'
              : COLOUR.well,
          border: isDrop
            ? `2px solid ${COLOUR.glow}`
            : isHarm
              ? `1.5px solid ${COLOUR.coral}`
              : '1px solid rgba(159, 192, 194, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          padding: slim ? 0 : 2,
          overflow: 'hidden',
          cursor: moveOffer ? 'pointer' : 'default',
        }}
        title={label}
      >
        {!slim ? (
          <span style={{ fontSize: 9, color: COLOUR.onDarkSoft, fontWeight: 800, lineHeight: 1 }}>
            {label}
          </span>
        ) : null}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 1,
          }}
        >
          {slotInv.map((iv) => {
            const atk = attackOffersByInvader.get(iv.id);
            return (
              <button
                key={iv.id}
                type="button"
                data-drop-invader={iv.id}
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (atk) void send(atk.params, atk.label);
                  else setStatusNote(`${iv.disease} (${iv.type}) HP ${iv.hp}/${iv.maxhp}`);
                }}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  width: slim ? 16 : iconPx,
                  height: slim ? 16 : iconPx,
                  cursor: 'pointer',
                  outline: atk ? `2px solid ${COLOUR.glow}` : undefined,
                  borderRadius: '50%',
                  ...germFrameStyle(germStyle),
                }}
                title={`${iv.disease} (${iv.type}) HP ${iv.hp}/${iv.maxhp}`}
              >
                <img
                  alt={iv.disease}
                  draggable={false}
                  src={invaderArtPath(iv.type, iv.disease, iv.novel, iv.tagged)}
                  style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
                />
              </button>
            );
          })}
          {slotCells.map((c) => {
            const sel = selectedCellKey === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onPointerDown={(ev) => {
                  ev.stopPropagation();
                  startCellDrag(c.key, ev);
                }}
                style={{
                  border: sel ? `2px solid ${COLOUR.glow}` : 'none',
                  borderRadius: '50%',
                  background: 'transparent',
                  padding: 0,
                  width: slim ? 16 : 40,
                  height: slim ? 16 : 40,
                  cursor: 'grab',
                  opacity: c.alive ? 1 : 0.45,
                  touchAction: 'none',
                }}
                title={CELL_LABELS[c.key] ?? c.key}
              >
                {renderCellPic(c.key, slim ? 14 : 38)}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const legalLaneIds = useMemo(() => {
    const set = new Set<string>();
    if (!offered) return set;
    for (const o of offered.board) {
      if ((o.kind === 'move' || o.kind === 'hop') && o.located) {
        set.add(laneIdOf(o.located));
      } else if (o.kind === 'attack' && o.invaderId) {
        const iv = invaders.find((x) => x.id === o.invaderId);
        if (iv) set.add(laneIdOf(iv));
      }
    }
    return set;
  }, [offered, invaders]);

  const gameWon = game['won'] === true;
  const gameLost = Boolean(game['lost']);

  const renderZoomedLane = (lane: LaneDescriptor): ReactElement => {
    const keys = laneStepsLeftToRight(lane);
    const org = lane.kind === 'organ' ? organsMap[lane.key] : undefined;
    const def =
      lane.kind === 'organ' ? (ORGANS as Record<string, { effect?: string }>)[lane.key] : undefined;

    return (
      <div
        style={{
          flex: 1,
          minWidth: 0,
          background: COLOUR.board,
          borderRadius: 10,
          border: '1px solid rgba(159, 192, 194, 0.25)',
          padding: 6,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          minHeight: 0,
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <img
              alt=""
              src={lane.kind === 'route' ? entryArtPath(lane.key) : organArtPath(lane.key)}
              style={{ width: 24, height: 24, flexShrink: 0 }}
            />
            <strong
              style={{
                fontSize: 12.5,
                color: COLOUR.onDark,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {lane.label}
            </strong>
          </div>
          {org ? (
            <span
              style={{
                fontSize: 11,
                fontWeight: 900,
                padding: '2px 7px',
                borderRadius: RADIUS.pill,
                background: (org.hp ?? 0) < (org.max ?? 1) ? COLOUR.coral : COLOUR.mintSoft,
                color: (org.hp ?? 0) < (org.max ?? 1) ? COLOUR.onDark : COLOUR.mintInk,
                flexShrink: 0,
              }}
            >
              HP {org.hp}/{org.max}
            </span>
          ) : null}
        </div>
        <div style={{ display: 'flex', gap: 3, flex: 1, minHeight: 44, alignItems: 'stretch' }}>
          {keys.map((k) => renderSlot(k.key, k.label))}
        </div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center', minHeight: 44 }}>
          <span style={{ fontSize: 10, fontWeight: 800, color: COLOUR.onDarkSoft, flexShrink: 0 }}>
            Hub
          </span>
          <div style={{ flex: 1, display: 'flex' }}>{renderSlot('hub', 'Bloodstream', false)}</div>
        </div>
        {def?.effect ? (
          <div
            style={{
              fontSize: 9.5,
              color: COLOUR.onDarkSoft,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {def.effect}
          </div>
        ) : null}
      </div>
    );
  };

  const renderFixedMap = (): ReactElement => {
    const routes = lanes.filter((l) => l.kind === 'route');
    const organs = lanes.filter((l) => l.kind === 'organ');
    return (
      <div style={{ display: 'flex', gap: 6, flex: 1, minHeight: 0 }}>
        <div
          style={{
            width: '44%',
            background: COLOUR.board,
            borderRadius: 10,
            border: '1px solid rgba(159, 192, 194, 0.25)',
            padding: 4,
            display: 'flex',
            gap: 4,
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 3,
              flex: 1,
              alignContent: 'center',
            }}
          >
            {routes.map((l) => {
              const st = laneStatuses[l.id];
              const active = l.id === selectedLaneId;
              const legal = legalLaneIds.has(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLaneId(l.id)}
                  title={l.label}
                  aria-label={l.label}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    borderRadius: 8,
                    padding: 2,
                    border: active
                      ? `2.5px solid ${COLOUR.glow}`
                      : legal
                        ? `2px solid ${COLOUR.mint}`
                        : '1px solid rgba(255,255,255,0.14)',
                    boxShadow: legal ? `0 0 8px ${COLOUR.mint}` : undefined,
                    background: st?.urgent ? 'rgba(232,103,74,0.34)' : COLOUR.well,
                    cursor: 'pointer',
                    position: 'relative',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <img alt="" src={entryArtPath(l.key)} style={{ width: 34, height: 34 }} />
                  {st && st.invaderCount > 0 ? (
                    <span
                      style={{
                        position: 'absolute',
                        top: 1,
                        right: 2,
                        fontSize: 9,
                        fontWeight: 900,
                        color: COLOUR.onDark,
                        background: COLOUR.coral,
                        borderRadius: 999,
                        padding: '0 3px',
                      }}
                    >
                      {st.invaderCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div style={{ width: '1px', background: 'rgba(159,192,194,0.22)' }} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: organs.length > 8 ? 'repeat(4, 1fr)' : 'repeat(2, 1fr)',
              gridAutoRows: '1fr',
              gap: 3,
              flex: 1.5,
              alignContent: 'stretch',
            }}
          >
            {organs.map((l) => {
              const st = laneStatuses[l.id];
              const active = l.id === selectedLaneId;
              const legal = legalLaneIds.has(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLaneId(l.id)}
                  title={l.label}
                  aria-label={l.label}
                  style={{
                    minWidth: 32,
                    minHeight: 44,
                    borderRadius: 7,
                    padding: 1,
                    border: active
                      ? `2.5px solid ${COLOUR.glow}`
                      : legal
                        ? `2px solid ${COLOUR.mint}`
                        : '1px solid rgba(255,255,255,0.12)',
                    boxShadow: legal ? `0 0 8px ${COLOUR.mint}` : undefined,
                    background: st?.critical
                      ? 'rgba(232,103,74,0.58)'
                      : st?.damaged
                        ? 'rgba(232,103,74,0.3)'
                        : COLOUR.well,
                    cursor: 'pointer',
                    position: 'relative',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <img
                    alt=""
                    src={organArtPath(l.key)}
                    style={{ width: '88%', height: '88%', maxWidth: 38, maxHeight: 38 }}
                  />
                  {st && st.invaderCount > 0 ? (
                    <span
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        fontSize: 8.5,
                        fontWeight: 900,
                        background: COLOUR.coral,
                        color: COLOUR.onDark,
                        borderRadius: 999,
                        padding: '0 3px',
                      }}
                    >
                      {st.invaderCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        {renderZoomedLane(selectedLane)}
      </div>
    );
  };

  /**
   * Round layout: real clay entry & organ pictures spaced on clean concentric rings
   * so thumbs never cover three items and no organ name is clipped.
   */
  const renderRoundMap = (): ReactElement => {
    const routes = lanes.filter((l) => l.kind === 'route');
    const organs = lanes.filter((l) => l.kind === 'organ');
    return (
      <div style={{ display: 'flex', gap: 6, flex: 1, minHeight: 0 }}>
        <div
          style={{
            width: '46%',
            background: COLOUR.board,
            borderRadius: 10,
            border: '1px solid rgba(159, 192, 194, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            minHeight: 0,
          }}
        >
          {/* Rings */}
          {organs.length > 10 ? (
            <div
              style={{
                position: 'absolute',
                left: 4,
                bottom: 2,
                fontSize: 9,
                fontWeight: 800,
                color: COLOUR.gold,
                background: 'rgba(14,42,48,0.82)',
                padding: '1px 5px',
                borderRadius: 6,
                zIndex: 4,
              }}
            >
              Note: 16 organs on ring &lt;44px
            </div>
          ) : null}
          <svg
            viewBox="0 0 100 100"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            <circle
              cx={50}
              cy={50}
              r={43}
              fill="none"
              stroke="rgba(143,211,232,0.22)"
              strokeWidth={0.6}
            />
            <circle
              cx={50}
              cy={50}
              r={27}
              fill="none"
              stroke="rgba(244,232,210,0.18)"
              strokeWidth={0.6}
            />
          </svg>
          {/* Hub */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: COLOUR.well,
              border: `1.5px solid ${COLOUR.creamEdge}`,
              display: 'grid',
              placeItems: 'center',
              fontSize: 10,
              fontWeight: 900,
              color: COLOUR.onDark,
            }}
            title="Bloodstream Hub"
          >
            {invaders.filter((i) => i.zone === 'hub').length}
          </div>
          {/* Outer entry coin ring */}
          {routes.map((r, i) => {
            const ang = (i / routes.length) * Math.PI * 2 - Math.PI / 2;
            const left = 50 + Math.cos(ang) * 42;
            const top = 50 + Math.sin(ang) * 41;
            const st = laneStatuses[r.id];
            const active = r.id === selectedLaneId;
            const legal = legalLaneIds.has(r.id);
            return (
              <button
                key={r.id}
                type="button"
                aria-label={r.label}
                title={r.label}
                onClick={() => setSelectedLaneId(r.id)}
                style={{
                  position: 'absolute',
                  left: `${left}%`,
                  top: `${top}%`,
                  transform: 'translate(-50%, -50%)',
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  padding: 2,
                  border: active
                    ? `2.5px solid ${COLOUR.glow}`
                    : legal
                      ? `2px solid ${COLOUR.mint}`
                      : `1.5px solid ${st?.urgent ? COLOUR.coral : COLOUR.lymph}`,
                  boxShadow: legal ? `0 0 8px ${COLOUR.mint}` : undefined,
                  background: st?.urgent ? 'rgba(232,103,74,0.34)' : COLOUR.well,
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <img alt="" src={entryArtPath(r.key)} style={{ width: '90%', height: '90%' }} />
              </button>
            );
          })}
          {/* Inner organ coin ring — real pictures, zero clipped text */}
          {organs.map((o, i) => {
            const ang = (i / organs.length) * Math.PI * 2 - Math.PI / 2;
            const rPct = organs.length > 10 ? 27 : 25;
            const left = 50 + Math.cos(ang) * rPct;
            const top = 50 + Math.sin(ang) * rPct;
            const st = laneStatuses[o.id];
            const active = o.id === selectedLaneId;
            const legal = legalLaneIds.has(o.id);
            const sz = organs.length > 10 ? 28 : 36;
            return (
              <button
                key={o.id}
                type="button"
                aria-label={o.label}
                title={o.label}
                onClick={() => setSelectedLaneId(o.id)}
                style={{
                  position: 'absolute',
                  left: `${left}%`,
                  top: `${top}%`,
                  transform: 'translate(-50%, -50%)',
                  width: sz,
                  height: sz,
                  borderRadius: '50%',
                  padding: 1,
                  border: active
                    ? `2.5px solid ${COLOUR.glow}`
                    : legal
                      ? `2px solid ${COLOUR.mint}`
                      : `1px solid ${st?.damaged ? COLOUR.coral : COLOUR.creamEdge}`,
                  boxShadow: legal ? `0 0 8px ${COLOUR.mint}` : undefined,
                  background:
                    st?.critical || st?.damaged ? 'rgba(232,103,74,0.48)' : COLOUR.tableLit,
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <img alt="" src={organArtPath(o.key)} style={{ width: '88%', height: '88%' }} />
              </button>
            );
          })}
        </div>
        {renderZoomedLane(selectedLane)}
      </div>
    );
  };

  /** All 22 lanes fit simultaneously inside the viewport (NO scroll). Quiet lanes fold slim & faint. */
  const renderExpanding22 = (): ReactElement => (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        overflow: 'hidden',
        background: COLOUR.board,
        borderRadius: 10,
        padding: 3,
      }}
    >
      {lanes.map((lane) => {
        const st = laneStatuses[lane.id];
        const weight = laneRowWeight(lane.id, st, selectedLaneId);
        const expanded = weight >= 1.65;
        const steps = laneStepsLeftToRight(lane);
        return (
          <div
            key={lane.id}
            onClick={() => setSelectedLaneId(lane.id)}
            style={{
              flex: `${weight} 1 0`,
              minHeight: 0,
              display: 'flex',
              alignItems: 'stretch',
              gap: 3,
              borderRadius: 4,
              padding: '0 3px',
              opacity: expanded ? 1 : 0.48,
              background:
                lane.id === selectedLaneId
                  ? 'rgba(255,224,138,0.14)'
                  : st?.urgent
                    ? 'rgba(232,103,74,0.2)'
                    : 'rgba(14,42,48,0.35)',
              cursor: 'pointer',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: 66,
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              <img
                alt=""
                src={lane.kind === 'route' ? entryArtPath(lane.key) : organArtPath(lane.key)}
                style={{ width: expanded ? 18 : 10, height: expanded ? 18 : 10, flexShrink: 0 }}
              />
              {expanded ? (
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 800,
                    color: st?.damaged ? COLOUR.coralLit : COLOUR.onDark,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {lane.label}
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: 2, flex: 1, minHeight: 0 }}>
              {steps.map((s) => renderSlot(s.key, s.label, !expanded))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const frameStyle: CSSProperties =
    preset.width && preset.height
      ? {
          width: preset.width,
          height: preset.height,
          border: `2px solid ${COLOUR.gold}`,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
          margin: 'auto',
        }
      : {
          width: '100vw',
          height: '100dvh',
        };

  return (
    <div
      style={{
        width: '100vw',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: COLOUR.table,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          ...frameStyle,
          background: COLOUR.table,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          padding: 4,
          gap: 4,
        }}
      >
        {/* Slim 44px top bar — all switches live behind ONE Controls button */}
        <div
          style={{
            height: 44,
            minHeight: 44,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: COLOUR.well,
            borderRadius: 10,
            padding: '0 6px',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            style={{
              minWidth: 44,
              minHeight: 38,
              borderRadius: 8,
              border: `1.5px solid ${controlsOpen ? COLOUR.mint : COLOUR.creamSunkEdge}`,
              background: controlsOpen ? COLOUR.mint : COLOUR.tableLit,
              color: controlsOpen ? COLOUR.mintInk : COLOUR.onDark,
              fontFamily: TYPE.family,
              fontWeight: 900,
              fontSize: 11.5,
              padding: '0 9px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            Controls
          </button>
          <span style={{ fontSize: 12, fontWeight: 900, color: COLOUR.gold, whiteSpace: 'nowrap' }}>
            T{turn}
          </span>
          <span style={{ fontSize: 12, fontWeight: 900, color: COLOUR.mint, whiteSpace: 'nowrap' }}>
            AP {ap}
          </span>
          <span
            style={{
              flex: 1,
              fontSize: 10.5,
              color: COLOUR.onDarkSoft,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {statusNote}
          </span>
          {gameWon || gameLost ? (
            <span
              data-lab-game-ended={gameWon ? 'won' : 'lost'}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                fontWeight: 900,
                fontSize: 12,
                background: gameWon ? COLOUR.mint : COLOUR.coral,
                color: gameWon ? COLOUR.mintInk : COLOUR.onDark,
              }}
            >
              {gameWon ? 'WON' : 'LOST'}
            </span>
          ) : phaseBtn ? (
            <button
              type="button"
              data-lab-phase-btn={phaseBtn.action}
              onClick={() => void send({ action: phaseBtn.action }, phaseBtn.label)}
              style={{
                minHeight: 38,
                minWidth: 68,
                border: 'none',
                borderRadius: 8,
                background: phaseBtn.kind === 'gold' ? COLOUR.gold : COLOUR.mint,
                color: phaseBtn.kind === 'gold' ? COLOUR.ink : COLOUR.mintInk,
                fontFamily: TYPE.family,
                fontWeight: 900,
                fontSize: 12,
                padding: '0 12px',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {phaseBtn.label}
            </button>
          ) : null}
        </div>

        {/* Collapsible controls drawer (keeps board full-screen during play!) */}
        {controlsOpen ? (
          <div
            style={{
              position: 'absolute',
              top: 52,
              left: 8,
              right: 8,
              zIndex: 30,
              background: COLOUR.table,
              border: `2px solid ${COLOUR.mint}`,
              borderRadius: 12,
              padding: 10,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              alignItems: 'center',
              boxShadow: '0 16px 40px rgba(0,0,0,0.65)',
            }}
          >
            <ChipBtn
              active={boardMode === 'fixed-map'}
              onClick={() => {
                setBoardMode('fixed-map');
                setControlsOpen(false);
              }}
            >
              Fixed map
            </ChipBtn>
            <ChipBtn
              active={boardMode === 'round-map'}
              onClick={() => {
                setBoardMode('round-map');
                setControlsOpen(false);
              }}
            >
              Round
            </ChipBtn>
            <ChipBtn
              active={boardMode === 'expanding-22'}
              onClick={() => {
                setBoardMode('expanding-22');
                setControlsOpen(false);
              }}
            >
              All 22
            </ChipBtn>
            <span style={{ opacity: 0.4 }}>|</span>
            <ChipBtn
              active={opening === 'turn1'}
              onClick={() => {
                setOpening('turn1');
                setControlsOpen(false);
              }}
            >
              Opening: T1
            </ChipBtn>
            <ChipBtn
              active={opening === 'turn7'}
              onClick={() => {
                setOpening('turn7');
                setControlsOpen(false);
              }}
            >
              Opening: Busy T7
            </ChipBtn>
            <span style={{ opacity: 0.4 }}>|</span>
            <ChipBtn active={poolChoice === 'standard'} onClick={() => setPoolChoice('standard')}>
              7 organs
            </ChipBtn>
            <ChipBtn active={poolChoice === 'fullBody'} onClick={() => setPoolChoice('fullBody')}>
              16 organs
            </ChipBtn>
            <span style={{ opacity: 0.4 }}>|</span>
            {SIZE_PRESETS.map((p) => (
              <ChipBtn key={p.id} active={presetId === p.id} onClick={() => setPresetId(p.id)}>
                {p.label}
              </ChipBtn>
            ))}
            <span style={{ opacity: 0.4 }}>|</span>
            <ChipBtn active={cardMode === 'on-board'} onClick={() => setCardMode('on-board')}>
              Card: on board
            </ChipBtn>
            <ChipBtn active={cardMode === 'own-screen'} onClick={() => setCardMode('own-screen')}>
              Card: own screen
            </ChipBtn>
            <span style={{ opacity: 0.4 }}>|</span>
            <ChipBtn active={germStyle === 'now'} onClick={() => setGermStyle('now')}>
              Germ: now
            </ChipBtn>
            <ChipBtn active={germStyle === 'outlined'} onClick={() => setGermStyle('outlined')}>
              Germ: outline
            </ChipBtn>
            <ChipBtn active={germStyle === 'dark-base'} onClick={() => setGermStyle('dark-base')}>
              Germ: dark base
            </ChipBtn>
            <span style={{ opacity: 0.4 }}>|</span>
            <ChipBtn
              active={false}
              onClick={() => {
                bootSession(poolChoice, opening);
                setControlsOpen(false);
              }}
            >
              Reset
            </ChipBtn>
          </div>
        ) : null}

        {/* Main board area */}
        <div style={{ display: 'flex', gap: 4, flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1, display: 'flex', minWidth: 0, minHeight: 0 }}>
            {boardMode === 'fixed-map'
              ? renderFixedMap()
              : boardMode === 'round-map'
                ? renderRoundMap()
                : renderExpanding22()}
          </div>

          {cardMode === 'on-board' && showDrawnCard && drawn ? (
            <div
              style={{
                width: 146,
                background: COLOUR.cream,
                color: COLOUR.ink,
                borderRadius: 10,
                padding: 7,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontSize: 10.5,
                overflow: 'auto',
                flexShrink: 0,
              }}
            >
              <strong style={{ color: COLOUR.coralInk }}>NEW: {drawn.dz ?? drawn.name}</strong>
              {drawn.type ? <span>{drawn.type}</span> : null}
              {drawn.lane ? <span>Entry: {drawn.lane}</span> : null}
              {drawnInfo?.b ? <span style={{ fontSize: 9.5 }}>{drawnInfo.b}</span> : null}
              <button
                type="button"
                onClick={() => setCardDismissedForKey(drawnKey)}
                style={{
                  marginTop: 'auto',
                  minHeight: 36,
                  background: COLOUR.mint,
                  color: COLOUR.mintInk,
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Got it
              </button>
            </div>
          ) : null}
        </div>

        {/* One-tap 7-cell dock (44px min height, reachable in 1 tap on ALL 3 layouts!) */}
        <div
          style={{
            height: 46,
            minHeight: 46,
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 4,
            flexShrink: 0,
          }}
        >
          {SEVEN_CELLS.map((ck) => {
            const c = cells.find((item) => item.key === ck);
            const sel = selectedCellKey === ck;
            return (
              <button
                key={ck}
                type="button"
                aria-label={CELL_LABELS[ck] ?? ck}
                title={CELL_LABELS[ck] ?? ck}
                onPointerDown={(ev) => startCellDrag(ck, ev)}
                style={{
                  minHeight: 44,
                  minWidth: 44,
                  borderRadius: 9,
                  border: sel ? `2px solid ${COLOUR.glow}` : '1px solid rgba(159,192,194,0.28)',
                  background: sel ? 'rgba(255,224,138,0.18)' : COLOUR.well,
                  color: COLOUR.onDark,
                  padding: '2px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  cursor: 'grab',
                  opacity: c?.alive === false ? 0.45 : 1,
                  touchAction: 'none',
                  overflow: 'hidden',
                }}
              >
                {renderCellPic(ck, 36)}
              </button>
            );
          })}
        </div>

        {/* Own-screen modal card option */}
        {cardMode === 'own-screen' && showDrawnCard && drawn ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(4,18,22,0.82)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 12,
              zIndex: 25,
            }}
          >
            <div
              style={{
                background: COLOUR.cream,
                color: COLOUR.ink,
                borderRadius: 14,
                padding: 14,
                maxWidth: 340,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <strong style={{ fontSize: 16, color: COLOUR.coralInk }}>
                {drawn.dz ?? drawn.name}
              </strong>
              <span style={{ fontSize: 12 }}>
                {drawn.type ?? 'card'} · Entry: {drawn.lane ?? 'body'}
              </span>
              {drawnInfo?.b ? <p style={{ fontSize: 12, margin: 0 }}>{drawnInfo.b}</p> : null}
              <button
                type="button"
                onClick={() => setCardDismissedForKey(drawnKey)}
                style={{
                  alignSelf: 'flex-end',
                  minHeight: 44,
                  background: COLOUR.mint,
                  color: COLOUR.mintInk,
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px 14px',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Close card
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Floating drag ghost */}
      {dragState ? (
        <div
          style={{
            position: 'fixed',
            left: dragState.x - 22,
            top: dragState.y - 22,
            pointerEvents: 'none',
            zIndex: 100,
            filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.6))',
          }}
        >
          {renderCellPic(dragState.cellKey, 44)}
        </div>
      ) : null}
    </div>
  );
}
