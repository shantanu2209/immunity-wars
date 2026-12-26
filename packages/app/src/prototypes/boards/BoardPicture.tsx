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
import { memo } from 'react';

import { CellGlyph, ResidentCellGlyph } from '../cellArt';
import { CELL_SPECS, RESIDENTS } from '../cellMetrics';
import { CELLS, whereIs, laneOf, type Layout, type Placed, type Pt } from './layouts';
import type { GermGroup, OrganNow, ResidentNow, Unit } from './model';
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
  /** Steps the piece in hand may go to. */
  readonly glow: readonly { readonly place: Placed; readonly hop: boolean }[];
  /** Germs the piece in hand can act on now. */
  readonly inReach: ReadonlySet<string>;
  readonly selected: string | null;
  /** Organs something will reach when the turn ends. */
  readonly reached: ReadonlyMap<string, number>;
  readonly isNew: ReadonlySet<string>;
  readonly onTap: (t: Tap) => void;
}

const art = (piece: string): string => `/art/clay/board/${piece}@3x.webp`;
const WAY = ['#93B7EA', '#4D6D9C'] as const;
const ARM = ['#DDAE55', '#87662A'] as const;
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
}): ReactElement | null {
  const spec = CELL_SPECS.find((s) => s.key === cell);
  if (!spec) return null;
  // The sketch's own sizes run from 63 to 100%; on a base they are drawn closer, so that the small
  // ones stay readable at this size and are still the small ones.
  const g = d * (0.62 + 0.3 * spec.relativeScale);
  return (
    <div
      style={{
        position: 'absolute',
        left: -d / 2,
        top: -d / 2,
        width: d,
        height: d,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(circle at 50% 30%, #21464B, #10272B 75%)',
        boxShadow: picked
          ? 'inset 0 2px 4px #000A, 0 0 0 3px #FFE08A, 0 0 14px 3px #FFE08ACC'
          : 'inset 0 2px 4px #000A, 0 0 0 2.5px #F4E3C3, 0 3px 5px #0009',
        filter: spent ? 'grayscale(1) brightness(.6)' : undefined,
      }}
    >
      <div style={{ filter: 'url(#clay) drop-shadow(0 2px 2px #0009)', display: 'grid' }}>
        <CellGlyph spec={spec} size={g} />
      </div>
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
  ];
  const tap = (e: PointerEvent<HTMLDivElement>): void => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let best: Tap = { kind: 'nothing' };
    let least = 30;
    for (const [q, t, bonus] of targets) {
      const d = Math.hypot(q[0] - x, q[1] - y) + bonus;
      if (d < least) {
        least = d;
        best = t;
      }
    }
    p.onTap(best);
  };

  const order = Object.values(L.lanes)
    .filter((l) => l.id.startsWith('route:') || p.organs[l.id.slice(6)] !== undefined)
    .sort((a, b) => Number(busy.has(a.id)) - Number(busy.has(b.id)));
  const { dish, size } = L;

  return (
    <div
      onPointerUp={tap}
      data-board="oval"
      style={{
        position: 'relative',
        width: L.w,
        height: L.h,
        touchAction: 'manipulation',
        userSelect: 'none',
        cursor: 'pointer',
      }}
    >
      <svg width={L.w} height={L.h} style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
        <defs>
          <filter id="clay" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b" />
            <feSpecularLighting
              in="b"
              surfaceScale={3}
              specularConstant={0.55}
              specularExponent={16}
              lightingColor="#fff"
              result="s"
            >
              <fePointLight x={6} y={-14} z={34} />
            </feSpecularLighting>
            <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
            <feComposite
              in="SourceGraphic"
              in2="s2"
              operator="arithmetic"
              k1={0}
              k2={1}
              k3={1}
              k4={0}
            />
          </filter>
        </defs>
        {order.map((lane) => {
          const on = busy.has(lane.id);
          const [col, edge] = lane.id.startsWith('route:') ? WAY : ARM;
          const [a, b] = [lane.from, lane.coin];
          const path = (dy: number): string => `M${a[0]} ${a[1] + dy}L${b[0]} ${b[1] + dy}`;
          return (
            <g key={lane.id} strokeLinecap="round">
              <path d={path(1.5)} stroke="#0006" strokeWidth={on ? 13 : 7} />
              <path d={path(0)} stroke={on ? edge : '#3B6B70'} strokeWidth={on ? 11 : 5} />
              {on ? <path d={path(-1)} stroke={col} strokeWidth={7} /> : null}
              {lane.steps.map((q, i) => (
                <circle
                  key={i}
                  cx={q[0]}
                  cy={q[1]}
                  r={on ? 4.6 : 3}
                  fill={on ? '#FFF1D8' : '#7DA3A4'}
                />
              ))}
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: dish.x,
          top: dish.y,
          width: dish.w,
          height: dish.h,
          borderRadius: Math.min(dish.w, dish.h) / 2,
          background: 'linear-gradient(90deg, #10272B, #1A3A3F 50%, #10272B)',
          boxShadow:
            'inset 0 3px 8px #000B, 0 0 0 3.5px #C9566B, 0 0 0 5px #6D2B39, 0 6px 12px #0008',
        }}
      />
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
            <Picture piece={`organ-${key}`} d={d} />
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
      {p.glow.map((g, i) => {
        const q = whereIs(L, g.place) ?? [dish.x + dish.w / 2, dish.y + dish.h / 2];
        const c = g.hop ? '#8FD3E8' : '#FFD35E';
        // From the blood every lane is open, twenty-two of them: small lit steps, not a chain of rings.
        const r = p.glow.length > 8 ? 6.5 : 10;
        return (
          <div key={`glow${String(i)}`} style={{ ...at(q, 5), transition: 'none' }}>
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
                background: c,
                boxShadow: `0 0 0 2px #0D2226, 0 0 8px 3px ${c}99`,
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
          <div key={k} data-piece={k} style={at(q, p.selected === k ? 9 : 8)}>
            <CellPiece
              cell={k}
              d={homeCells.includes(k) ? size.cell : size.out}
              picked={p.selected === k}
              spent={c.alive === false}
            />
          </div>
        );
      })}
      {residentAt.map(([o, q]) => {
        const spec = RESIDENTS.find((r) => r.organ === o);
        const d = size.out * 0.84;
        return spec ? (
          <div key={`res${o}`} style={at(q, 7)}>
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
          <div key={g.key} data-germ={g.first.disease} style={at(q, 6)}>
            <div
              className={p.isNew.has(g.key) ? 'iw-new' : undefined}
              style={{
                position: 'absolute',
                left: -d * 0.56,
                top: -d * 0.56,
                width: d * 1.12,
                height: d * 1.12,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 50% 30%, #1C3B40, #0D2226 80%)',
                boxShadow: picked
                  ? '0 0 0 3px #FFE08A, 0 0 12px #FFE08ACC'
                  : reach
                    ? '0 0 0 2.5px #6FE9CB, 0 0 10px #3FD6B4AA'
                    : legal
                      ? '0 0 0 2.5px #FFD35E, 0 0 9px #FFD35E99'
                      : '0 0 0 1.5px #5F8F91, 0 2px 4px #0008',
              }}
            />
            <Picture piece={g.piece} d={long ? d * 1.42 : d} />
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
    </div>
  );
}
