/**
 * STEP 2 INTERACTIVE LANDSCAPE BOARD LAB (`/boards.html`).
 *
 * All three landscape board layouts run against the REAL `LocalSession` engine and REAL
 * `offeredActions(view)` queries (zero fake rules). Designed so Shantanu and Kartik can compare
 * readability, drag-and-drop feel, card placement, and germ contrast directly at S25 landscape
 * sizes (`780x360`, `697x330`, and the `697x274` Chrome-bars floor).
 *
 * Colour rule tested here: coral is STRICTLY reserved for harm (damage, critical organs, attack
 * threats); non-harm actions (`End turn`, `Draw`, `New game`) use mint, gold, or cream.
 */
import { DZINFO, MODES, ORGANS } from '@immunity-wars/content';
import { LocalSession, MemoryStorage, poolFor, type SessionView } from '@immunity-wars/session';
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
  SIZE_PRESETS,
  buildLanes,
  computeLaneStatuses,
  laneRowWeight,
  locationKey,
  type BoardMode,
  type GermStyle,
  type LaneDescriptor,
  type NewCardMode,
  type PoolChoice,
  type SizePresetId,
} from './boardLayout';

const CELL_SHORT: Record<string, string> = {
  macrophage: 'Mac',
  neutrophil: 'Neu',
  bcell: 'B',
  tcell: 'Tc',
  helper: 'Th',
  nk: 'NK',
  eosinophil: 'Eos',
};

const CELL_COLOR: Record<string, string> = {
  macrophage: '#E8B84B',
  neutrophil: '#5FB8E8',
  bcell: '#66D9B8',
  tcell: '#F29A63',
  helper: '#E597D6',
  nk: '#A98BFF',
  eosinophil: '#C9DF6B',
};

const GERM_COLOR: Record<string, string> = {
  virus: '#F06A5A',
  hidden: '#D985E8',
  bacteria: '#F2A354',
  fungus: '#D8B979',
  parasite: '#E66AA0',
  worm: '#D17863',
  malaria: '#E85D75',
  toxin: '#B8E05A',
  venom: '#FF7043',
};

interface InvaderItem {
  id: string;
  disease: string;
  type: string;
  hp: number;
  maxhp: number;
  zone: string;
  lane?: string;
  organ?: string;
  step?: number;
  tagged?: boolean;
}

interface CellItem {
  key: string;
  zone: string;
  lane?: string;
  organ?: string;
  step?: number;
  alive: boolean;
}

function makeSession(poolChoice: PoolChoice): LocalSession {
  const mode = MODES.find((m) => m.id === (poolChoice === 'fullBody' ? 'fullBody' : 'standard'));
  const pool = mode && mode.id !== 'standard' ? poolFor(mode.packs) : undefined;
  return LocalSession.createGame(
    { difficulty: 'normal', ...(pool ? { pool } : {}) },
    { storage: new MemoryStorage(), saveId: 'board-lab' },
  );
}

function germBadgeStyle(type: string, germStyle: GermStyle, size: number): CSSProperties {
  const fill = GERM_COLOR[type] ?? COLOUR.coral;
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: size,
    height: size,
    padding: '0 4px',
    borderRadius: 6,
    fontSize: Math.max(9, Math.round(size * 0.42)),
    fontWeight: 900,
    lineHeight: 1,
    cursor: 'pointer',
    userSelect: 'none',
    flexShrink: 0,
  };
  if (germStyle === 'outlined') {
    return {
      ...base,
      background: fill,
      color: '#17111C',
      border: '2px solid #FFF7E8',
      boxShadow: '0 0 0 1px rgba(0,0,0,0.65)',
    };
  }
  if (germStyle === 'dark-base') {
    return {
      ...base,
      background: '#16111B',
      color: fill,
      border: `2px solid ${fill}`,
      boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
    };
  }
  return {
    ...base,
    background: fill,
    color: '#1A1320',
    border: '1px solid rgba(255,255,255,0.22)',
  };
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
        border: `1px solid ${active ? COLOUR.mint : COLOUR.creamSunkEdge}`,
        background: active ? COLOUR.mint : COLOUR.well,
        color: active ? COLOUR.mintInk : COLOUR.onDark,
        borderRadius: RADIUS.pill,
        padding: '3px 9px',
        fontFamily: TYPE.family,
        fontSize: 11,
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
  const [presetId, setPresetId] = useState<SizePresetId>('s25-330');
  const [cardMode, setCardMode] = useState<NewCardMode>('on-board');
  const [germStyle, setGermStyle] = useState<GermStyle>('outlined');
  const [selectedLaneId, setSelectedLaneId] = useState<string>('route:nose');
  const [statusNote, setStatusNote] = useState<string>('Real engine ready. Tap or drag any cell.');
  const [cardDismissedForKey, setCardDismissedForKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    cellKey: string;
    x: number;
    y: number;
  } | null>(null);

  const sessionRef = useRef<LocalSession | null>(null);
  const [view, setView] = useState<SessionView | null>(null);

  const bootSession = useCallback((choice: PoolChoice) => {
    sessionRef.current?.dispose();
    const s = makeSession(choice);
    sessionRef.current = s;
    s.subscribe((ev) => {
      if (ev.kind === 'view') setView(ev.view);
    });
    setView(s.getView());
    setCardDismissedForKey(null);
    setStatusNote(`Started real ${choice === 'fullBody' ? '16-organ full body' : '7-organ standard'} game.`);
    // Run initial draw so the board immediately shows real incoming germs to test!
    void s.sendAction({ action: 'draw' }).then((out) => {
      if (!out.ok) setStatusNote(out.error ?? 'Could not draw');
    });
  }, []);

  useEffect(() => {
    bootSession(poolChoice);
    return () => {
      sessionRef.current?.dispose();
    };
  }, [bootSession, poolChoice]);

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
  }, []);

  const preset = useMemo(
    () => SIZE_PRESETS.find((p) => p.id === presetId) ?? SIZE_PRESETS[0]!,
    [presetId],
  );

  const game = view?.game ?? {};
  const organsMap = useMemo(
    () =>
      (game['organs'] as Record<string, { hp?: number; max?: number }> | undefined) ?? {},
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
        hp: Number(iv['hp'] ?? 1),
        maxhp: Number(iv['maxhp'] ?? 1),
        zone: String(iv['zone'] ?? 'hub'),
        lane: typeof iv['lane'] === 'string' ? iv['lane'] : undefined,
        organ: typeof iv['organ'] === 'string' ? iv['organ'] : undefined,
        step: typeof iv['step'] === 'number' ? iv['step'] : 0,
        tagged: iv['tagged'] === true,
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

  const phase = String(game['phase'] ?? 'draw');
  const turn = Number(game['turn'] ?? 1);
  const ap = Number(game['ap'] ?? 0);
  const drawn = (game['drawn'] as { dz?: string; name?: string; type?: string; lane?: string } | null) ?? null;
  const drawnKey = drawn ? `${turn}:${phase}:${drawn.dz ?? drawn.name ?? ''}` : null;
  const showDrawnCard =
    drawn !== null && drawnKey !== null && cardDismissedForKey !== drawnKey;
  const drawnInfo = drawn?.dz
    ? (DZINFO as Record<string, { b?: string; t?: string }>)[drawn.dz]
    : undefined;

  const selectedLane: LaneDescriptor =
    lanes.find((l) => l.id === selectedLaneId) ?? lanes[0]!;

  // Drag-and-drop Pointer Events (works identically on desktop mouse & Android touch!)
  // Reading from refs guarantees freshly-computed legal targets immediately after pointerdown selects the cell.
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
          if (mv) {
            void send(mv.params, mv.label);
          }
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const chipSize = Math.max(22, Math.round(preset.cellSize * 0.56));
  const germSize = Math.max(16, Math.round(preset.cellSize * 0.36));

  const renderSlot = (slotKey: string, label: string, compact = false): ReactElement => {
    const moveOffer = moveOffersBySlot.get(slotKey);
    const slotCells = cells.filter((c) => locationKey(c) === slotKey);
    const slotInv = invaders.filter((iv) => locationKey(iv) === slotKey);
    const isDrop = moveOffer !== undefined;
    const isHarm = slotInv.length > 0;

    return (
      <div
        key={slotKey}
        data-drop-key={slotKey}
        onClick={() => {
          if (moveOffer) void send(moveOffer.params, moveOffer.label);
        }}
        style={{
          flex: 1,
          minWidth: compact ? 22 : 42,
          minHeight: compact ? 22 : 42,
          borderRadius: 8,
          background: isDrop
            ? 'rgba(255, 224, 138, 0.18)'
            : isHarm
              ? 'rgba(232, 103, 74, 0.16)'
              : COLOUR.well,
          border: isDrop
            ? `2px solid ${COLOUR.glow}`
            : isHarm
              ? `1.5px solid ${COLOUR.coral}`
              : '1px solid rgba(159, 192, 194, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          padding: compact ? 1 : 3,
          position: 'relative',
          cursor: moveOffer ? 'pointer' : 'default',
        }}
        title={label}
      >
        {!compact ? (
          <span style={{ fontSize: 9, color: COLOUR.onDarkSoft, fontWeight: 800, lineHeight: 1 }}>
            {label}
          </span>
        ) : null}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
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
                  else setStatusNote(`${iv.disease} (${iv.type}, HP ${iv.hp}/${iv.maxhp})`);
                }}
                style={{
                  ...germBadgeStyle(iv.type, germStyle, compact ? 14 : germSize),
                  outline: atk ? `2px solid ${COLOUR.glow}` : undefined,
                }}
                title={`${iv.disease} (${iv.type}) HP ${iv.hp}/${iv.maxhp}`}
              >
                {compact ? iv.type.slice(0, 1).toUpperCase() : iv.disease.slice(0, 4)}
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
                  width: compact ? 18 : chipSize,
                  height: compact ? 18 : chipSize,
                  borderRadius: '50%',
                  background: CELL_COLOR[c.key] ?? COLOUR.cream,
                  color: COLOUR.ink,
                  border: sel ? `2.5px solid ${COLOUR.glow}` : `2px solid ${COLOUR.cream}`,
                  fontFamily: TYPE.family,
                  fontSize: compact ? 8 : Math.max(9, Math.round(chipSize * 0.34)),
                  fontWeight: 900,
                  cursor: 'grab',
                  opacity: c.alive ? 1 : 0.45,
                  padding: 0,
                  flexShrink: 0,
                  touchAction: 'none',
                }}
                title={`${c.key} — tap or drag to move`}
              >
                {CELL_SHORT[c.key] ?? c.key.slice(0, 2)}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderZoomedLane = (lane: LaneDescriptor): ReactElement => {
    const keys =
      lane.kind === 'route'
        ? Array.from({ length: lane.steps }, (_, i) => ({
            key: `route:${lane.key}:${i}`,
            label: i === 0 ? 'In' : i === lane.steps - 1 ? 'Hub' : `${i + 1}`,
          }))
        : Array.from({ length: lane.steps }, (_, i) => ({
            key: `organ:${lane.key}:${i}`,
            label: i === 0 ? 'Hub' : i === lane.steps - 1 ? 'Organ' : `${i + 1}`,
          }));
    const org = lane.kind === 'organ' ? organsMap[lane.key] : undefined;
    const def = lane.kind === 'organ' ? (ORGANS as Record<string, { effect?: string }>)[lane.key] : undefined;

    return (
      <div
        style={{
          flex: 1,
          minWidth: 0,
          background: COLOUR.board,
          borderRadius: 12,
          border: '1px solid rgba(159, 192, 194, 0.28)',
          padding: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <strong style={{ fontSize: 13, color: COLOUR.onDark }}>
            {lane.label} {lane.kind === 'route' ? '(entry → hub)' : '(hub → organ)'}
          </strong>
          {org ? (
            <span
              style={{
                fontSize: 11,
                fontWeight: 900,
                padding: '2px 7px',
                borderRadius: RADIUS.pill,
                background:
                  (org.hp ?? 0) < (org.max ?? 1) ? COLOUR.coral : COLOUR.mintSoft,
                color: (org.hp ?? 0) < (org.max ?? 1) ? COLOUR.onDark : COLOUR.mintInk,
              }}
            >
              HP {org.hp}/{org.max}
            </span>
          ) : (
            <span style={{ fontSize: 10, color: COLOUR.onDarkSoft, fontWeight: 700 }}>
              Flows left → right
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, flex: 1, alignItems: 'stretch' }}>
          {keys.map((k) => renderSlot(k.key, k.label))}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 10, fontWeight: 800, color: COLOUR.onDarkSoft }}>Hub:</span>
          <div style={{ flex: 1 }}>{renderSlot('hub', 'Bloodstream Hub', false)}</div>
        </div>
        {def?.effect ? (
          <div style={{ fontSize: 10, color: COLOUR.onDarkSoft }}>{def.effect}</div>
        ) : null}
      </div>
    );
  };

  const renderFixedMap = (): ReactElement => {
    const routes = lanes.filter((l) => l.kind === 'route');
    const organs = lanes.filter((l) => l.kind === 'organ');
    return (
      <div style={{ display: 'flex', gap: 8, flex: 1, minHeight: 0 }}>
        <div
          style={{
            width: '44%',
            background: COLOUR.board,
            borderRadius: 12,
            border: '1px solid rgba(159, 192, 194, 0.25)',
            padding: 6,
            display: 'grid',
            gridTemplateColumns: '1fr 0.72fr 1.15fr',
            gap: 5,
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, overflow: 'auto' }}>
            {routes.map((l) => {
              const st = laneStatuses[l.id];
              const active = l.id === selectedLaneId;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLaneId(l.id)}
                  style={{
                    textAlign: 'left',
                    borderRadius: 6,
                    padding: '3px 5px',
                    border: active ? `2px solid ${COLOUR.glow}` : '1px solid rgba(255,255,255,0.12)',
                    background: st?.urgent ? 'rgba(232,103,74,0.28)' : COLOUR.well,
                    color: COLOUR.onDark,
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 3,
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {l.label}
                  </span>
                  {st && st.invaderCount > 0 ? (
                    <span style={{ color: COLOUR.coralLit }}>{st.invaderCount}!</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {renderSlot('hub', 'Hub', true)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: organs.length > 8 ? '1fr 1fr' : '1fr', gap: 3, overflow: 'auto' }}>
            {organs.map((l) => {
              const st = laneStatuses[l.id];
              const active = l.id === selectedLaneId;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLaneId(l.id)}
                  style={{
                    textAlign: 'left',
                    borderRadius: 6,
                    padding: '2px 4px',
                    border: active ? `2px solid ${COLOUR.glow}` : '1px solid rgba(255,255,255,0.12)',
                    background: st?.critical
                      ? 'rgba(232,103,74,0.55)'
                      : st?.damaged
                        ? 'rgba(232,103,74,0.28)'
                        : COLOUR.well,
                    color: COLOUR.onDark,
                    fontSize: 9.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={l.label}
                >
                  {l.label.split(' ')[0]} {st && st.invaderCount > 0 ? `(${st.invaderCount})` : ''}
                </button>
              );
            })}
          </div>
        </div>
        {renderZoomedLane(selectedLane)}
      </div>
    );
  };

  const renderRoundMap = (): ReactElement => {
    const routes = lanes.filter((l) => l.kind === 'route');
    const organs = lanes.filter((l) => l.kind === 'organ');
    return (
      <div style={{ display: 'flex', gap: 8, flex: 1, minHeight: 0 }}>
        <div
          style={{
            width: '40%',
            background: COLOUR.board,
            borderRadius: 12,
            border: '1px solid rgba(159, 192, 194, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 4,
            minHeight: 0,
          }}
        >
          <svg viewBox="0 0 240 240" style={{ width: '100%', height: '100%', maxHeight: 260 }}>
            <circle cx={120} cy={120} r={108} fill="none" stroke="rgba(143,211,232,0.24)" strokeWidth={1.5} />
            <circle cx={120} cy={120} r={66} fill="none" stroke="rgba(244,232,210,0.2)" strokeWidth={1.5} />
            <circle cx={120} cy={120} r={26} fill={COLOUR.well} stroke={COLOUR.creamEdge} strokeWidth={2} />
            <text x={120} y={124} textAnchor="middle" fill={COLOUR.onDark} fontSize={9} fontWeight={900}>
              HUB ({invaders.filter((i) => i.zone === 'hub').length})
            </text>
            {routes.map((r, i) => {
              const ang = ((i / routes.length) * Math.PI * 2) - Math.PI / 2;
              const x = 120 + Math.cos(ang) * 96;
              const y = 120 + Math.sin(ang) * 96;
              const st = laneStatuses[r.id];
              const active = r.id === selectedLaneId;
              return (
                <g key={r.id} onClick={() => setSelectedLaneId(r.id)} style={{ cursor: 'pointer' }}>
                  <line x1={x} y1={y} x2={120} y2={120} stroke={active ? COLOUR.glow : 'rgba(143,211,232,0.28)'} strokeWidth={active ? 2.5 : 1} />
                  <circle
                    cx={x}
                    cy={y}
                    r={18}
                    fill={st?.urgent ? COLOUR.coral : COLOUR.well}
                    stroke={active ? COLOUR.glow : COLOUR.lymph}
                    strokeWidth={active ? 2.5 : 1.5}
                  />
                  <text x={x} y={y + 3} textAnchor="middle" fill={COLOUR.onDark} fontSize={7.5} fontWeight={800}>
                    {r.label.slice(0, 5)}
                  </text>
                </g>
              );
            })}
            {organs.map((o, i) => {
              const ang = ((i / organs.length) * Math.PI * 2) - Math.PI / 2;
              const x = 120 + Math.cos(ang) * 60;
              const y = 120 + Math.sin(ang) * 60;
              const st = laneStatuses[o.id];
              const active = o.id === selectedLaneId;
              return (
                <g key={o.id} onClick={() => setSelectedLaneId(o.id)} style={{ cursor: 'pointer' }}>
                  <circle
                    cx={x}
                    cy={y}
                    r={organs.length > 10 ? 11 : 14}
                    fill={st?.critical || st?.damaged ? COLOUR.coral : COLOUR.tableLit}
                    stroke={active ? COLOUR.glow : COLOUR.creamEdge}
                    strokeWidth={active ? 2.5 : 1}
                  />
                  <text x={x} y={y + 2.5} textAnchor="middle" fill={COLOUR.onDark} fontSize={6.5} fontWeight={800}>
                    {o.label.slice(0, 4)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        {renderZoomedLane(selectedLane)}
      </div>
    );
  };

  const renderExpanding22 = (): ReactElement => (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        overflow: 'auto',
        background: COLOUR.board,
        borderRadius: 12,
        padding: 4,
      }}
    >
      {lanes.map((lane) => {
        const st = laneStatuses[lane.id];
        const weight = laneRowWeight(lane.id, st, selectedLaneId);
        const expanded = weight >= 1.7;
        const keys =
          lane.kind === 'route'
            ? Array.from({ length: lane.steps }, (_, i) => `route:${lane.key}:${i}`)
            : Array.from({ length: lane.steps }, (_, i) => `organ:${lane.key}:${i}`);
        return (
          <div
            key={lane.id}
            onClick={() => setSelectedLaneId(lane.id)}
            style={{
              flex: `${weight} 0 ${expanded ? 34 : 16}px`,
              display: 'flex',
              alignItems: 'stretch',
              gap: 3,
              borderRadius: 6,
              padding: '1px 3px',
              background:
                lane.id === selectedLaneId
                  ? 'rgba(255,224,138,0.12)'
                  : st?.urgent
                    ? 'rgba(232,103,74,0.18)'
                    : 'rgba(14,42,48,0.35)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 82,
                display: 'flex',
                alignItems: 'center',
                fontSize: expanded ? 10.5 : 8.5,
                fontWeight: 800,
                color: st?.damaged ? COLOUR.coralLit : COLOUR.onDark,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                flexShrink: 0,
              }}
            >
              {lane.label}
            </div>
            <div style={{ display: 'flex', gap: 2, flex: 1 }}>
              {keys.map((k, idx) => renderSlot(k, `${idx + 1}`, !expanded))}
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
          border: `3px solid ${COLOUR.gold}`,
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
          margin: '0 auto',
        }
      : {
          width: '100%',
          height: 'calc(100vh - 110px)',
          minHeight: 420,
        };

  return (
    <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Live switcher controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          alignItems: 'center',
          background: COLOUR.well,
          padding: '6px 10px',
          borderRadius: 12,
          border: '1px solid rgba(159, 192, 194, 0.25)',
        }}
      >
        <strong style={{ fontSize: 12, marginRight: 4 }}>Board:</strong>
        <ChipBtn active={boardMode === 'fixed-map'} onClick={() => setBoardMode('fixed-map')}>
          Fixed map + lane
        </ChipBtn>
        <ChipBtn active={boardMode === 'round-map'} onClick={() => setBoardMode('round-map')}>
          Round + lane
        </ChipBtn>
        <ChipBtn active={boardMode === 'expanding-22'} onClick={() => setBoardMode('expanding-22')}>
          All 22 expanding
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
          Cards: on board
        </ChipBtn>
        <ChipBtn active={cardMode === 'own-screen'} onClick={() => setCardMode('own-screen')}>
          Cards: own screen
        </ChipBtn>
        <span style={{ opacity: 0.4 }}>|</span>
        <ChipBtn active={germStyle === 'now'} onClick={() => setGermStyle('now')}>
          Germ: now
        </ChipBtn>
        <ChipBtn active={germStyle === 'outlined'} onClick={() => setGermStyle('outlined')}>
          Germ: outlined
        </ChipBtn>
        <ChipBtn active={germStyle === 'dark-base'} onClick={() => setGermStyle('dark-base')}>
          Germ: dark base
        </ChipBtn>
      </div>

      {/* Preview Frame */}
      <div
        style={{
          ...frameStyle,
          background: COLOUR.table,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          padding: 6,
          gap: 6,
        }}
      >
        {/* Top bar (non-harm controls in mint/gold/cream — coral reserved for harm!) */}
        <div
          style={{
            height: preset.barHeight,
            minHeight: preset.barHeight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            background: COLOUR.well,
            borderRadius: 10,
            padding: '0 8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 900 }}>
            <span style={{ color: COLOUR.gold }}>T{turn}</span>
            <span style={{ color: COLOUR.mint }}>AP {ap}</span>
            <span style={{ color: COLOUR.onDarkSoft, fontSize: 10.5, textTransform: 'uppercase' }}>
              {phase}
            </span>
          </div>
          <div
            style={{
              flex: 1,
              fontSize: 10.5,
              color: COLOUR.onDarkSoft,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              textAlign: 'center',
            }}
          >
            {statusNote}
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            {phase === 'draw' ? (
              <button
                type="button"
                onClick={() => void send({ action: 'draw' }, 'Draw')}
                style={{
                  background: COLOUR.gold,
                  color: COLOUR.ink,
                  border: 'none',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontWeight: 900,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Draw
              </button>
            ) : phase === 'reveal' || phase === 'arrivals' ? (
              <button
                type="button"
                onClick={() => void send({ action: 'beginCommand' }, 'Command')}
                style={{
                  background: COLOUR.mint,
                  color: COLOUR.mintInk,
                  border: 'none',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontWeight: 900,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Command
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send({ action: 'endTurn' }, 'End turn')}
                style={{
                  background: COLOUR.mint,
                  color: COLOUR.mintInk,
                  border: 'none',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontWeight: 900,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                End turn
              </button>
            )}
            <button
              type="button"
              onClick={() => bootSession(poolChoice)}
              style={{
                background: COLOUR.cream,
                color: COLOUR.ink,
                border: 'none',
                borderRadius: 8,
                padding: '4px 8px',
                fontWeight: 800,
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* Main board + optional on-board new card */}
        <div style={{ display: 'flex', gap: 6, flex: 1, minHeight: 0 }}>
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
                width: 158,
                background: COLOUR.cream,
                color: COLOUR.ink,
                borderRadius: 10,
                padding: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontSize: 11,
                overflow: 'auto',
              }}
            >
              <strong style={{ color: COLOUR.coralInk }}>NEW: {drawn.dz ?? drawn.name}</strong>
              {drawn.type ? <span>Type: {drawn.type}</span> : null}
              {drawn.lane ? <span>Entry: {drawn.lane}</span> : null}
              {drawnInfo?.b ? <span style={{ fontSize: 10 }}>{drawnInfo.b}</span> : null}
              <button
                type="button"
                onClick={() => setCardDismissedForKey(drawnKey)}
                style={{
                  marginTop: 'auto',
                  background: COLOUR.mint,
                  color: COLOUR.mintInk,
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 8px',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Got it
              </button>
            </div>
          ) : null}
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
              zIndex: 20,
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
            left: dragState.x - 20,
            top: dragState.y - 20,
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: CELL_COLOR[dragState.cellKey] ?? COLOUR.cream,
            color: COLOUR.ink,
            border: `3px solid ${COLOUR.glow}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            fontSize: 12,
            pointerEvents: 'none',
            zIndex: 100,
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          }}
        >
          {CELL_SHORT[dragState.cellKey] ?? dragState.cellKey.slice(0, 2)}
        </div>
      ) : null}
    </div>
  );
}
