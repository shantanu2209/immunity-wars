/**
 * THE OVAL BOARD AS A LIST, for a screen reader (docs/LOOK_PLAN.md sections 39 and 91). The board is pictures,
 * and a tap on it is read by where the finger lands, so beside it, and not seen, stands the same board in
 * words: where the piece in hand may go, and everything that stands on it. Every press goes the way a tap
 * on the board goes, so it can do no more than a finger may. The words are the catalogue's.
 */
import type { ReactElement } from 'react';

import {
  SPOKEN_ONLY,
  cellDisplayName,
  diseaseDisplayName,
  organDisplayName,
  residentDisplayName,
  t,
  whereText,
} from '@immunity-wars/ui';

import type { Tap } from './BoardPicture';
import { CELLS, type Placed } from './layouts';
import type { GermGroup, NodeNow, OrganNow, ResidentNow, Unit } from './model';

export function Spoken({
  groups,
  cells,
  residents,
  organs,
  nodes,
  glow,
  onTap,
}: {
  groups: readonly GermGroup[];
  cells: Readonly<Record<string, Unit>>;
  residents: Readonly<Record<string, ResidentNow>>;
  organs: Readonly<Record<string, OrganNow>>;
  nodes: Readonly<Record<string, NodeNow>>;
  glow: readonly { readonly place: Placed; readonly hop: boolean }[];
  onTap: (tap: Tap) => void;
}): ReactElement {
  const line = (key: string, where: string, what: string, tap: Tap): ReactElement => (
    <button key={key} type="button" data-board-place={key} onClick={() => onTap(tap)}>
      {t('board.place', { where, what })}
    </button>
  );
  return (
    <div data-board-list="" data-spoken-only="" style={SPOKEN_ONLY}>
      {glow.length > 0 ? (
        <div role="group" aria-label={t('board.movesLabel')} data-board-moves="">
          {glow.map((g) => {
            const where = whereText(g.place);
            return (
              <button
                key={where}
                type="button"
                data-board-move={where}
                onClick={() => onTap({ kind: 'step', place: g.place })}
              >
                {t(g.hop ? 'board.hopTo' : 'board.moveTo', { where })}
              </button>
            );
          })}
        </div>
      ) : null}
      <div role="group" aria-label={t('board.placesLabel')} data-board-places="">
        {groups.map((g) => {
          const name =
            g.first.novel === true || g.first.unseen === true
              ? t('inspect.unknown')
              : diseaseDisplayName(g.first.disease);
          return line(
            g.key,
            whereText(g.place),
            g.ids.length > 1 ? `${name} ×${String(g.ids.length)}` : name,
            { kind: 'germ', key: g.key },
          );
        })}
        {CELLS.flatMap((k) => {
          const c = cells[k];
          return c ? [line(k, whereText(c), cellDisplayName(k), { kind: 'cell', cell: k })] : [];
        })}
        {Object.entries(organs).map(([o, v]) =>
          line(
            `organ:${o}`,
            organDisplayName(o),
            `${String(v.hp)}/${String(v.max)}${residents[o] ? `, ${residentDisplayName(o)}` : ''}`,
            { kind: 'organ', organ: o },
          ),
        )}
        {Object.entries(nodes).map(([lane, n]) =>
          line(`node:${lane}`, whereText({ zone: 'route', lane, step: n.step }), nodeText(n), {
            kind: 'way',
            route: lane,
          }),
        )}
      </div>
    </div>
  );
}

/** How a lymph node is, in the words the board before has for it. */
export const nodeText = (n: NodeNow): string =>
  [
    t('inspect.lymphNode', { hp: n.hp, max: n.max, held: n.held }),
    ...(n.closed ? [t('inspect.lymphNodeClosed')] : []),
    ...(n.ate ? [t('inspect.lymphNodeAte')] : []),
  ].join('. ');
