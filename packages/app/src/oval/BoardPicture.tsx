/**
 * THE OVAL BOARD, DRAWN. It is told where things stand (`layouts.ts`) and what is there, and
 * draws it: every lane in its place always, thin and faint while nothing is on it, thick and bright when
 * something is. A piece keeps its element from turn to turn, so a move is the browser's own glide.
 *
 * A TAP IS READ BY WHERE IT LANDS, to the nearest thing worth tapping, so that two places closer than a
 * finger still each answer. A glowing step wins a tie: it is what a player
 * with a cell in hand is reaching for.
 */
import type { CSSProperties, PointerEvent, ReactElement } from 'react';
import { memo, useEffect, useRef, useState } from 'react';

import { ResidentCellGlyph } from '../prototypes/cellArt';
import { RESIDENTS } from '../prototypes/cellMetrics';
import { CELLS, whereIs, laneOf, type Layout, type Placed, type Pt } from './layouts';
import type { GermGroup, NodeNow, OrganNow, ResidentNow, Unit } from './model';
import { SHARE } from './share';

export type Tap =
  | { readonly kind: 'step'; readonly place: Placed }
  | { readonly kind: 'germ'; readonly key: string }
  | { readonly kind: 'cell'; readonly cell: string }
  | { readonly kind: 'organ'; readonly organ: string }
  | { readonly kind: 'way'; readonly route: string }
  | { readonly kind: 'nothing' };

export interface PictureProps {
  readonly layout: Layout;
  readonly groups: readonly GermGroup[];
  readonly cells: Readonly<Record<string, Unit>>;
  readonly residents: Readonly<Record<string, ResidentNow>>;
  readonly organs: Readonly<Record<string, OrganNow>>;
  /** The lymph nodes, by the way in each stands on, in a body that has them as places. */
  readonly nodes: Readonly<Record<string, NodeNow>>;
  /** Steps the piece in hand may go to. */
  readonly glow: readonly { readonly place: Placed; readonly hop: boolean }[];
  /** Germs the piece in hand can act on now. */
  readonly inReach: ReadonlySet<string>;
  readonly selected: string | null;
  /** Organs something will reach when the turn ends. */
  readonly reached: ReadonlyMap<string, number>;
  readonly isNew: ReadonlySet<string>;
  /** Played together, the first letter of whose a piece is, by its seat; nothing for one's own. */
  readonly owners?: Readonly<Record<string, string>>;
  /** What players have said about a germ this turn, by its piece: whose letter, and which signal. */
  readonly signals?: Readonly<
    Record<string, readonly { readonly who: string; readonly signal: string }[]>
  >;
  /** Whether a cell can be taken in hand now. */
  readonly canHold: boolean;
  readonly onTap: (t: Tap) => void;
}

const art = (piece: string): string => `/art/clay/board/${piece}@3x.webp`;
/** A signal in one sign, beside the letter of whoever gave it. */
const SIGN: Readonly<Record<string, string>> = { canCoat: 'Y', canTake: '✓', help: '!' };
const WAY = ['#8FB6EE', '#3F5F92', '#DCEBFF'] as const;
const ARM = ['#E0AD4E', '#80591E', '#FFEBBE'] as const;
/** Red blood cells in the bloodstream: where, across and down, and how large. For the look alone. */
const RED_CELLS: readonly (readonly [number, number, number])[] = Array.from(
  { length: 34 },
  (_, i) => [(i * 0.618034 + 0.03) % 1, (i * 0.754878 + 0.11) % 1, 0.13 + 0.05 * ((i * 7) % 3)],
);
/** A dark edge round a germ, so that it reads on a lit lane, a quiet one and the board alike. */
const OUTLINE = 'drop-shadow(0 0 1.3px #06181B)';
const glide = 'transform 420ms cubic-bezier(.3,1.25,.5,1), opacity 220ms';

/** A picture placed so that what can be SEEN of it is `d` across: the renders have air round them. */
function Picture({
  piece,
  d,
  style,
}: {
  piece: string;
  d: number;
  style?: CSSProperties;
}): ReactElement {
  const s = d / (SHARE[piece] ?? 0.7);
  return (
    <img
      src={art(piece)}
      alt=""
      draggable={false}
      style={{ position: 'absolute', left: -s / 2, top: -s / 2, width: s, height: s, ...style }}
    />
  );
}

/** A thing on the board, by its middle. */
const at = (p: Pt, z: number, more?: CSSProperties): CSSProperties => ({
  position: 'absolute',
  left: 0,
  top: 0,
  zIndex: z,
  transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`,
  transition: glide,
  ...more,
});

export const CellPiece = memo(function CellPiece({
  cell,
  d,
  picked = false,
  spent = false,
}: {
  cell: string;
  d: number;
  picked?: boolean;
  spent?: boolean;
}): ReactElement {
  // The picture is the cell on its base; the base is 86% of it across, the rest is for its shadow.
  const w = d / 0.86;
  return (
    <div style={{ filter: spent ? 'grayscale(1) brightness(.55)' : undefined }}>
      {picked ? (
        <div
          style={{
            position: 'absolute',
            left: -d / 2,
            top: -d / 2,
            width: d,
            height: d,
            borderRadius: '50%',
            boxShadow: '0 0 0 3px #FFE08A, 0 0 16px 6px #FFE08ACC',
          }}
        />
      ) : null}
      <img
        src={`/art/clay/oval/cell-${cell}.webp`}
        alt=""
        draggable={false}
        style={{ position: 'absolute', left: -w / 2, top: -w / 2, width: w, height: w }}
      />
    </div>
  );
});

function Health({ d, organ, warn }: { d: number; organ: OrganNow; warn: boolean }): ReactElement {
  const r = d / 2 + 2.5;
  const seg = 250 / organ.max;
  const q = (deg: number): string =>
    `${(r * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
  return (
    <svg
      width={1}
      height={1}
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
      aria-hidden="true"
    >
      {warn ? (
        <circle r={r + 4} fill="none" stroke="#FF6B4A" strokeWidth={3} className="iw-warn" />
      ) : null}
      {Array.from({ length: organ.max }, (_, k) => (
        <path
          key={k}
          d={`M${q(145 + k * seg + 6)}A${r} ${r} 0 0 1 ${q(145 + (k + 1) * seg - 6)}`}
          fill="none"
          strokeLinecap="round"
          stroke={k < organ.hp ? '#5ADFC0' : '#E8674A'}
          strokeWidth={k < organ.hp ? 3.6 : 2}
          opacity={k < organ.hp ? 1 : 0.9}
        />
      ))}
    </svg>
  );
}

/** Whose a piece is, in a game played together. */
const Owner = ({ of, d }: { of: string | undefined; d: number }): ReactElement | null =>
  of === undefined ? null : (
    <span
      data-owner={of}
      style={{
        position: 'absolute',
        left: -d / 2 - 3,
        top: -d / 2 - 3,
        width: 16,
        height: 16,
        borderRadius: '50%',
        background: '#FFF1D8',
        color: '#2C2233',
        font: '900 11px/16px Nunito, sans-serif',
        textAlign: 'center',
        boxShadow: '0 1px 3px #0009',
      }}
    >
      {of}
    </span>
  );
/** What the lesson's light finds a thing by: its own size, round, and never in a finger's way. */
const Mark = ({
  d,
  ...hooks
}: { d: number } & Readonly<Record<`data-${string}`, string>>): ReactElement => (
  <div
    {...hooks}
    style={{
      position: 'absolute',
      left: -d / 2,
      top: -d / 2,
      width: d,
      height: d,
      borderRadius: '50%',
      pointerEvents: 'none',
    }}
  />
);

export function BoardPicture(p: PictureProps): ReactElement {
  const L = p.layout;
  const busy = new Set<string>();
  for (const g of p.groups) busy.add(laneOf(g.place));
  for (const c of Object.values(p.cells)) if (c.zone !== 'hub') busy.add(laneOf(c));
  for (const [o, r] of Object.entries(p.residents)) if (r.step > 0) busy.add(`organ:${o}`);
  for (const [o, v] of Object.entries(p.organs)) if (v.hp < v.max) busy.add(`organ:${o}`);

  // Pieces that share a place stand side by side.
  const stand = new Map<string, number>();
  const spot = (place: Placed, i: number, n: number): Pt => {
    const q = whereIs(L, place);
    if (!q) return L.hub[Math.min(i, L.hub.length - 1)] ?? L.hub[0] ?? [0, 0];
    if (n <= 1) return q;
    const lane = L.lanes[laneOf(place)];
    const dx = lane ? lane.coin[0] - lane.from[0] : 1;
    const dy = lane ? lane.coin[1] - lane.from[1] : 0;
    const d = Math.hypot(dx, dy) || 1;
    const off = (i - (n - 1) / 2) * L.size.germ * 0.92;
    // Across the lane, not along it, so a piece never looks a step on from where it is.
    return [q[0] - (dy / d) * off, q[1] + (dx / d) * off];
  };
  const placeKey = (x: Placed): string =>
    `${laneOf(x)}:${laneOf(x) === 'hub' ? 0 : String(x.step ?? 0)}`;
  const many = new Map<string, number>();
  const out = Object.entries(p.cells).filter(([, c]) => c.zone !== 'hub');
  const away = Object.entries(p.residents).filter(([, r]) => r.step > 0);
  const count = (x: Placed): void => {
    const k = placeKey(x);
    many.set(k, (many.get(k) ?? 0) + 1);
  };
  out.forEach(([, c]) => count(c));
  away.forEach(([o, r]) => count({ zone: 'branch', organ: o, step: r.step }));
  p.groups.forEach((g) => count(g.place));
  const next = (x: Placed): Pt => {
    const k = placeKey(x);
    const i = stand.get(k) ?? 0;
    stand.set(k, i + 1);
    return spot(x, i, many.get(k) ?? 1);
  };

  const cellAt: [string, Pt][] = out.map(([k, c]) => [k, next(c)]);
  const residentAt: [string, Pt][] = away.map(([o, r]) => [
    o,
    next({ zone: 'branch', organ: o, step: r.step }),
  ]);
  const groupAt: [GermGroup, Pt][] = p.groups.map((g) => [g, next(g.place)]);
  const homeCells = CELLS.filter((k) => p.cells[k]?.zone === 'hub');

  const nodeAt = Object.entries(p.nodes).flatMap(([lane, n]): [string, NodeNow, Pt][] => {
    const q = whereIs(L, { zone: 'route', lane, step: n.step });
    return q ? [[lane, n, q]] : [];
  });
  const targets: [Pt, Tap, number][] = [
    ...p.glow.flatMap((g): [Pt, Tap, number][] => {
      const q = whereIs(L, g.place) ?? [L.dish.x + L.dish.w / 2, L.dish.y + L.dish.h / 2];
      return [[q, { kind: 'step', place: g.place }, -9]];
    }),
    ...groupAt.map(([g, q]): [Pt, Tap, number] => [q, { kind: 'germ', key: g.key }, -3]),
    ...cellAt.map(([k, q]): [Pt, Tap, number] => [q, { kind: 'cell', cell: k }, 0]),
    ...residentAt.map(([o, q]): [Pt, Tap, number] => [q, { kind: 'organ', organ: o }, 0]),
    ...homeCells.map((k): [Pt, Tap, number] => [
      L.cells[k] ?? [0, 0],
      { kind: 'cell', cell: k },
      0,
    ]),
    ...Object.values(L.lanes).map((lane): [Pt, Tap, number] => {
      const [kind, key = ''] = lane.id.split(':');
      return [
        lane.coin,
        kind === 'route' ? { kind: 'way', route: key } : { kind: 'organ', organ: key },
        0,
      ];
    }),
    ...nodeAt.map(([lane, , q]): [Pt, Tap, number] => [q, { kind: 'way', route: lane }, 6]),
  ];
  const nearest = (x: number, y: number, only?: Tap['kind']): Tap => {
    let best: Tap = { kind: 'nothing' };
    let least = only ? 36 : 30;
    for (const [q, t, bonus] of targets) {
      if (only && t.kind !== only) continue;
      const d = Math.hypot(q[0] - x, q[1] - y) + bonus;
      if (d < least) {
        least = d;
        best = t;
      }
    }
    return best;
  };
  // A PRESS TAKES A CELL IN HAND AT ONCE, so that it can be dragged to a step in one motion or let go
  // and its step tapped. A finger that slides a little is still a tap on what it went down on.
  const press = useRef<{ x: number; y: number; on: Tap; took: boolean } | null>(null);
  const [drag, setDrag] = useState<{ cell: string; to: Pt } | null>(null);
  const spotOf = (e: PointerEvent<HTMLDivElement>): Pt => {
    const box = e.currentTarget.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const down = (e: PointerEvent<HTMLDivElement>): void => {
    const [x, y] = spotOf(e);
    const on = nearest(x, y);
    const took = on.kind === 'cell' && p.selected !== on.cell && p.canHold;
    press.current = { x, y, on, took };
    // The lesson's light presses for the player, and its press is no pointer that can be held.
    if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    if (took) p.onTap(on);
  };
  const move = (e: PointerEvent<HTMLDivElement>): void => {
    const was = press.current;
    if (!was || was.on.kind !== 'cell' || !p.canHold) return;
    const [x, y] = spotOf(e);
    if (drag !== null || Math.hypot(x - was.x, y - was.y) > 24)
      setDrag({ cell: was.on.cell, to: [x, y] });
  };
  const up = (e: PointerEvent<HTMLDivElement>): void => {
    const was = press.current;
    press.current = null;
    setDrag(null);
    if (!was) return;
    if (drag !== null) {
      const [x, y] = spotOf(e);
      const to = nearest(x, y, 'step');
      if (to.kind === 'step') p.onTap(to);
      return;
    }
    if (!was.took) p.onTap(was.on);
  };

  // WHAT JUST LEFT, AND WHAT JUST GOT HURT, kept for a moment so that they are seen to.
  const before = useRef<{ groups: Map<string, [GermGroup, Pt]>; hp: Record<string, number> }>({
    groups: new Map(),
    hp: {},
  });
  const [gone, setGone] = useState<readonly { k: string; g: GermGroup; q: Pt }[]>([]);
  const [hurt, setHurt] = useState<ReadonlyMap<string, number>>(new Map());
  const shown = groupAt.map(([g, q]) => `${g.key}@${q.map(Math.round).join()}`).join('|');
  const health = Object.entries(p.organs)
    .map(([o, v]) => `${o}${String(v.hp)}`)
    .join();
  useEffect(() => {
    const now = new Map(groupAt.map(([g, q]): [string, [GermGroup, Pt]] => [g.key, [g, q]]));
    const ids = new Set(p.groups.flatMap((g) => g.ids));
    const left = [...before.current.groups.values()].filter(
      ([g]) => !g.ids.some((i) => ids.has(i)),
    );
    const hit = new Map<string, number>();
    for (const [o, v] of Object.entries(p.organs)) {
      const was = before.current.hp[o];
      if (was !== undefined && v.hp < was) hit.set(o, was - v.hp);
    }
    before.current = {
      groups: now,
      hp: Object.fromEntries(Object.entries(p.organs).map(([o, v]) => [o, v.hp])),
    };
    if (left.length === 0 && hit.size === 0) return;
    setGone(left.map(([g, q]) => ({ k: g.key, g, q })));
    setHurt(hit);
    const id = setTimeout(() => {
      setGone([]);
      setHurt(new Map());
    }, 750);
    return () => clearTimeout(id);
    // `shown` and `health` say, in a word each, everything this reads.
  }, [shown, health]);

  const order = Object.values(L.lanes)
    .filter((l) => l.id.startsWith('route:') || p.organs[l.id.slice(6)] !== undefined)
    .sort((a, b) => Number(busy.has(a.id)) - Number(busy.has(b.id)));
  const { dish, size } = L;
  const rim = (o: number): { x: number; y: number; width: number; height: number; rx: number } => ({
    x: dish.x - o,
    y: dish.y - o,
    width: dish.w + 2 * o,
    height: dish.h + 2 * o,
    rx: dish.h / 2 + o,
  });

  return (
    <div
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        press.current = null;
        setDrag(null);
      }}
      data-board="oval"
      // A screen reader has the same board as a list beside it (`Spoken.tsx`).
      aria-hidden="true"
      style={{
        position: 'relative',
        width: L.w,
        height: L.h,
        touchAction: 'none',
        userSelect: 'none',
        cursor: 'pointer',
      }}
    >
      <svg width={L.w} height={L.h} style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
        <defs>
          <radialGradient id="bead" cx="0.4" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#FFFDF6" />
            <stop offset="1" stopColor="#E9D3A8" />
          </radialGradient>
          <linearGradient id="rimlight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F0929F" />
            <stop offset="0.45" stopColor="#CF5D72" />
            <stop offset="1" stopColor="#A23F55" />
          </linearGradient>
          <radialGradient id="blood" cx="0.5" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#6B2333" />
            <stop offset="1" stopColor="#3A111C" />
          </radialGradient>
          <clipPath id="indish">
            <rect {...rim(-1)} />
          </clipPath>
        </defs>
        {order.map((lane) => {
          const on = busy.has(lane.id);
          const way = lane.id.startsWith('route:');
          const [col, edge, light] = way ? WAY : ARM;
          const [a, b] = [lane.from, lane.coin];
          const line = (dy: number, w: number, stroke: string, o = 1): ReactElement => (
            <path
              d={`M${a[0]} ${a[1] + dy}L${b[0]} ${b[1] + dy}`}
              stroke={stroke}
              strokeWidth={w}
              opacity={o}
            />
          );
          return on ? (
            // Lit: a rounded tube standing on the board, with beads for its steps.
            <g key={lane.id} strokeLinecap="round">
              {line(3.5, 13, '#04141799')}
              {line(1, 12.5, edge)}
              {line(0, 9.5, col)}
              {line(-2.4, 2.6, light, 0.75)}
              {lane.steps.map((q, i) => (
                <g key={i}>
                  <circle cx={q[0]} cy={q[1] + 1.2} r={5.2} fill={edge} />
                  <circle cx={q[0]} cy={q[1]} r={4.6} fill="url(#bead)" />
                </g>
              ))}
            </g>
          ) : (
            // Quiet: a groove pressed into the board.
            <g key={lane.id} strokeLinecap="round">
              {line(1.2, 7.5, '#4C8285', 0.42)}
              {line(0, 6.5, '#0E2C31')}
              {line(0.9, 4, '#1B474C')}
              {lane.steps.map((q, i) => (
                <circle key={i} cx={q[0]} cy={q[1] + 0.4} r={2.7} fill="#6FA3A3" />
              ))}
            </g>
          );
        })}
        <g>
          <rect {...rim(7)} y={dish.y - 7 + 5} fill="#04141788" />
          <rect {...rim(7)} fill="#7A2C3E" />
          <rect {...rim(5.6)} fill="url(#rimlight)" />
          <rect {...rim(0.5)} fill="#2A0D16" />
          <rect {...rim(-1)} fill="url(#blood)" />
          <g clipPath="url(#indish)">
            {RED_CELLS.map(([x, y, c], i) => (
              <g key={i} opacity={0.5}>
                <circle
                  cx={dish.x + x * dish.w}
                  cy={dish.y + y * dish.h}
                  r={c * size.cell}
                  fill="#8E2F40"
                />
                <circle
                  cx={dish.x + x * dish.w}
                  cy={dish.y + y * dish.h}
                  r={c * size.cell * 0.5}
                  fill="#6A2231"
                />
              </g>
            ))}
          </g>
          <rect {...rim(-1)} fill="none" stroke="#1A0A10" strokeOpacity={0.55} strokeWidth={5} />
        </g>
      </svg>
      {Object.values(L.lanes).map((lane) => {
        const [kind, key = ''] = lane.id.split(':');
        const on = busy.has(lane.id);
        if (kind === 'route')
          return (
            <div key={lane.id} style={at(lane.coin, 2, { opacity: on ? 1 : 0.84 })}>
              <Picture piece={`entry-${key}`} d={on ? size.wayBusy : size.way} />
            </div>
          );
        const organ = p.organs[key];
        if (!organ) return null;
        const warn = p.reached.has(key);
        const d = on || warn ? size.coinBusy : size.coin;
        const res = p.residents[key];
        const spec = RESIDENTS.find((r) => r.organ === key);
        return (
          <div
            key={lane.id}
            style={at(lane.coin, on || warn ? 4 : 2, {
              opacity: organ.hp <= 0 ? 0.45 : 1,
              filter: organ.hp <= 0 ? 'grayscale(1)' : undefined,
            })}
          >
            <div className={hurt.has(key) ? 'iw-shake' : undefined}>
              <Picture piece={`organ-${key}`} d={d} />
            </div>
            {hurt.has(key) ? (
              <span className="iw-minus" aria-hidden="true">
                −{hurt.get(key)}
              </span>
            ) : null}
            {res ? <Mark d={d} data-resident={key} /> : null}
            {on || warn ? <Health d={d} organ={organ} warn={warn} /> : null}
            {on && res && spec && res.step === 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: d * 0.2,
                  top: d * 0.14,
                  width: 17,
                  height: 17,
                  borderRadius: '50%',
                  background: '#10272B',
                  boxShadow: '0 0 0 1.5px #F4E3C3',
                  display: 'grid',
                  placeItems: 'center',
                  opacity: res.ate ? 0.55 : 1,
                }}
              >
                <ResidentCellGlyph resident={spec} size={15} />
              </div>
            ) : null}
          </div>
        );
      })}
      {/* THE LYMPH NODES: a bean on the crossing of its way in, its health round it, and a dashed ring when
          nothing crosses. */}
      {nodeAt.map(([lane, n, q]) => (
        <div
          key={`node${lane}`}
          data-lymph-node={lane}
          data-hp={n.hp}
          data-closed={n.closed ? 'true' : undefined}
          style={at(q, 3)}
        >
          <div
            style={{
              position: 'absolute',
              left: -7,
              top: -5.5,
              width: 14,
              height: 11,
              borderRadius: '7px 7px 6px 6px',
              background:
                n.hp <= 0 ? '#5B6A68' : 'radial-gradient(circle at 38% 28%, #E9F7D8, #9CC77E)',
              boxShadow: '0 0 0 1.5px #10272B, 0 2px 3px #0008',
            }}
          />
          {/* A node nothing has touched says nothing but that it is there. */}
          {n.hp < n.max || n.held > 0 || n.closed ? <Health d={18} organ={n} warn={false} /> : null}
          {n.closed ? (
            <svg
              width={1}
              height={1}
              style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
              aria-hidden="true"
            >
              <circle r={16} fill="none" stroke="#FF6B4A" strokeWidth={2} strokeDasharray="4 3" />
            </svg>
          ) : null}
        </div>
      ))}
      {p.glow.map((g, i) => {
        const q = whereIs(L, g.place) ?? [dish.x + dish.w / 2, dish.y + dish.h / 2];
        const c = g.hop ? '#8FD3E8' : '#FFD35E';
        // From the blood every lane is open, twenty-two of them: small lit steps, not a chain of rings.
        const r = p.glow.length > 8 ? 6.5 : 10;
        return (
          <div key={`glow${String(i)}`} style={{ ...at(q, 5), transition: 'none' }}>
            <Mark
              d={24}
              data-at={
                p.selected?.startsWith('res:')
                  ? `resmove:${String(g.place.organ)}:${String(g.place.step)}`
                  : `move:${g.place.zone === 'route' ? `route:${String(g.place.lane)}` : `branch:${String(g.place.organ)}`}:${String(g.place.step)}`
              }
            />
            <div
              className="iw-glow"
              data-glow={`${laneOf(g.place)}:${String(g.place.step ?? 0)}`}
              style={{
                position: 'absolute',
                left: -r,
                top: -r,
                width: 2 * r,
                height: 2 * r,
                borderRadius: '50%',
                background: `radial-gradient(circle at 40% 30%, #FFFBE8, ${c} 60%)`,
                boxShadow: `0 0 0 2px #0B262BCC, 0 0 9px 3px ${c}AA`,
              }}
            />
          </div>
        );
      })}
      {CELLS.map((k) => {
        const home = L.cells[k];
        if (!home || p.cells[k] === undefined || homeCells.includes(k)) return null;
        return (
          <div key={`home${k}`} style={at(home, 3)}>
            <div
              style={{
                position: 'absolute',
                left: -16,
                top: -16,
                width: 32,
                height: 32,
                boxSizing: 'border-box',
                borderRadius: '50%',
                border: '2px dashed #7DA3A477',
              }}
            />
          </div>
        );
      })}
      {CELLS.map((k) => {
        const c = p.cells[k];
        if (!c) return null;
        const q = homeCells.includes(k) ? L.cells[k] : cellAt.find(([key]) => key === k)?.[1];
        if (!q) return null;
        return (
          <div
            key={k}
            data-piece={k}
            style={
              drag?.cell === k
                ? { ...at(drag.to, 12), transition: 'none' }
                : at(q, p.selected === k ? 9 : 8)
            }
          >
            <Mark d={homeCells.includes(k) ? size.cell : size.out} data-cell={k} />
            <div key={q.map(Math.round).join()} className="iw-hop">
              <CellPiece
                cell={k}
                d={homeCells.includes(k) ? size.cell : size.out}
                picked={p.selected === k}
                spent={c.alive === false}
              />
              <Owner of={p.owners?.[k]} d={homeCells.includes(k) ? size.cell : size.out} />
            </div>
          </div>
        );
      })}
      {residentAt.map(([o, q]) => {
        const spec = RESIDENTS.find((r) => r.organ === o);
        const d = size.out * 0.84;
        return spec ? (
          <div key={`res${o}`} style={at(q, 7)}>
            <Mark d={d} data-resident={o} />
            <div
              style={{
                position: 'absolute',
                left: -d / 2,
                top: -d / 2,
                width: d,
                height: d,
                borderRadius: '50%',
                background: '#10272B',
                boxShadow: p.selected === `res:${o}` ? '0 0 0 3px #FFE08A' : '0 0 0 2px #F4E3C3',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ResidentCellGlyph resident={spec} size={d * 0.86} />
            </div>
          </div>
        ) : null;
      })}
      {groupAt.map(([g, q]) => {
        // A count stands on the side away from the step, so two stacks on one step both show theirs.
        const mid = whereIs(L, g.place) ?? q;
        const off = Math.hypot(q[0] - mid[0], q[1] - mid[1]);
        const side: Pt = off > 1 ? [(q[0] - mid[0]) / off, (q[1] - mid[1]) / off] : [0.7, -0.7];
        const long = /^(bacteria|worm|parasite|toxin)/.test(g.piece);
        const n = many.get(placeKey(g.place)) ?? 1;
        const d = n > 1 && laneOf(g.place) !== 'hub' ? size.germ * 0.84 : size.germ;
        const reach = g.ids.some((id) => p.inReach.has(id));
        const picked = p.selected === g.key;
        const legal = p.glow.some((x) => placeKey(x.place) === placeKey(g.place));
        return (
          <div
            key={g.key}
            data-germ={g.first.disease}
            data-lit={reach ? '1' : undefined}
            style={at(q, 6)}
          >
            <Mark d={d * 1.12} data-invader-ids={g.ids.join(' ')} />
            <div
              className={p.isNew.has(g.key) ? 'iw-new' : undefined}
              style={{
                position: 'absolute',
                left: -d * 0.56,
                top: -d * 0.56,
                width: d * 1.12,
                height: d * 1.12,
                borderRadius: '50%',
                background: picked || reach || legal ? '#0B2226B0' : undefined,
                boxShadow: picked
                  ? '0 0 0 3px #FFE08A, 0 0 12px #FFE08ACC'
                  : reach
                    ? '0 0 0 2.5px #6FE9CB, 0 0 10px #3FD6B4AA'
                    : legal
                      ? '0 0 0 2.5px #FFD35E, 0 0 9px #FFD35E99'
                      : undefined,
              }}
            />
            <div key={q.map(Math.round).join()} className="iw-hop">
              <Picture
                piece={g.piece}
                d={!long ? d * 1.16 : laneOf(g.place) === 'hub' ? d * 1.24 : d * 1.6}
                style={{ filter: OUTLINE }}
              />
            </div>
            {(p.signals?.[g.key] ?? []).map((s, i) => (
              <span
                key={`${s.who}${String(i)}`}
                data-signal={s.signal}
                className="iw-hop"
                style={{
                  position: 'absolute',
                  left: -d * 0.5 - 14,
                  top: -d * 0.5 - 13 - i * 17,
                  height: 17,
                  padding: '0 6px',
                  borderRadius: '9px 9px 2px 9px',
                  background: '#FFF1D8',
                  color: '#2C2233',
                  font: '900 11.5px/17px Nunito, sans-serif',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 0 0 1.5px #10272B, 0 2px 4px #0009',
                }}
              >
                {s.who} {SIGN[s.signal] ?? ''}
              </span>
            ))}
            {g.ids.length > 1 ? (
              <span
                style={{
                  position: 'absolute',
                  left: side[0] * d * 0.55 - 9,
                  top: side[1] * d * 0.55 - 9,
                  minWidth: 18,
                  height: 18,
                  padding: '0 3px',
                  borderRadius: 9,
                  background: '#FFF1D8',
                  color: '#2C2233',
                  fontSize: 12,
                  fontWeight: 900,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 2px 3px #0008',
                }}
              >
                {g.ids.length}
              </span>
            ) : null}
          </div>
        );
      })}
      {gone.map(({ k, g, q }) => (
        <div key={`gone${k}`} style={{ ...at(q, 7), transition: 'none', pointerEvents: 'none' }}>
          <div className="iw-gone">
            <Picture piece={g.piece} d={size.germ * 1.2} />
          </div>
          <div className="iw-burst" />
        </div>
      ))}
    </div>
  );
}
