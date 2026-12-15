/**
 * THE CELL CARD (P2.5 item 12, block c) — the pathogen card's shape for the player's own
 * pieces. Every field is CONTENT: `CELL_CARDS[cell]` (role, home, best against, deficiency,
 * an optional fact — one entry per cell key, Kartik's science, a missing field rendering
 * nothing), `UM[cell]` for the name and its one-line tag. The ~7 labels here are `ui.json`.
 *
 * "Right now" is the one line about THIS cell rather than the cell type: spent or offline,
 * and when it is back — the same line the piece strip and the inspect sheet show.
 */
import { CELL_CARDS, NK_HITS, SPEED, UM } from '@immunity-wars/content';
import { useRef, type CSSProperties, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitPiece } from '../kit/Piece';
import { KitChip, kitCardStyle } from '../kit/Surface';
import { COLOUR, TYPE } from '../kit/tokens';
import { FLOAT_RESERVE } from '../nav/NavHost';
import { modalProps, useModal } from '../nav/modal';
import { cellDisplayName, cellRoleText, libraryText } from '../names';
import { TutorAskButton } from '../tutor/Tutor';
import { SAY, TONE } from './onCard';

export interface CellCardSubject {
  cell: string;
  /** Spent / offline and its return, already localised — or null. */
  now: string | null;
}

interface Fields {
  role?: string;
  home?: string;
  bestAgainst?: string;
  deficiency?: string;
  fact?: string;
}

const LABEL: CSSProperties = SAY.label;

export function CellCard({ subject }: { subject: CellCardSubject }): ReactElement {
  const { cell } = subject;
  const card = (CELL_CARDS as Record<string, Fields | undefined>)[cell] ?? {};
  const tag = cellRoleText(cell) || undefined;
  void UM;
  const speed = (SPEED as Record<string, number | undefined>)[cell] ?? null;
  const local = (field: string, text: string | undefined): string | undefined =>
    text ? libraryText(`cellCard.${cell}.${field}`, text) : text;
  const fields = [
    ['cellCard.role', local('role', card.role)],
    ['cellCard.home', local('home', card.home)],
    ['cellCard.bestAgainst', local('bestAgainst', card.bestAgainst)],
    ['cellCard.deficiency', local('deficiency', card.deficiency)],
  ] as const;
  const filled = fields.some(([, text]) => text) || Boolean(card.fact);
  // A dialog to a screen reader too, with what is behind it not read (`nav/modal.ts`).
  const layer = useRef<HTMLDivElement | null>(null);
  useModal(layer);

  return (
    <div
      ref={layer}
      {...modalProps(t('cellCard.title'))}
      style={{
        outline: 'none',
        // A FULL WINDOW, as the pathogen card is (Shantanu, 20 September 2026).
        position: 'fixed',
        inset: 0,
        background: COLOUR.table,
        overflowY: 'auto',
        zIndex: 40,
        padding: `14px 12px ${FLOAT_RESERVE}`,
        boxSizing: 'border-box',
      }}
    >
      <div
        data-cell-card-open={cell}
        style={{
          ...kitCardStyle,
          ...SAY.body,
          maxWidth: 560,
          margin: '0 auto 10px',
          padding: '12px 14px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <KitPiece name={cell} view="card" size={84} label="" style={{ flex: '0 0 auto' }} />
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <div style={{ ...TYPE.title, overflowWrap: 'anywhere' }}>{cellDisplayName(cell)}</div>
            {tag ? (
              <div style={{ marginTop: 6 }}>
                <KitChip>{tag}</KitChip>
              </div>
            ) : null}
          </div>
        </div>
        {subject.now !== null ? (
          <div style={{ marginTop: 8 }}>
            <div style={LABEL}>{t('card.nowLabel')}</div>
            <div style={{ color: TONE.note, fontWeight: 800 }}>{subject.now}</div>
          </div>
        ) : null}
        {fields.map(([key, text]) =>
          text ? (
            <div key={key} style={{ marginTop: 8 }}>
              <div style={LABEL}>{t(key)}</div>
              <div>{text}</div>
            </div>
          ) : null,
        )}
        {speed !== null ? (
          // HOW FAR IT MOVES, and the NK Cell's odds (piece 5, §19): they were said beside the
          // selected cell until the middle kept only what a turn needs. The numbers are content's.
          <div data-cell-card-speed={speed} style={{ marginTop: 8 }}>
            <div style={LABEL}>{t('cellCard.speed')}</div>
            <div>{speed}</div>
          </div>
        ) : null}
        {cell === 'nk' ? (
          <div style={{ marginTop: 8 }}>
            <div style={LABEL}>{t('cellCard.dice')}</div>
            <div>{t('actions.hitsOn', { n: NK_HITS })}</div>
          </div>
        ) : null}
        {card.fact ? (
          <div style={{ marginTop: 8, fontStyle: 'italic', color: COLOUR.inkSoft }}>
            {local('fact', card.fact)}
          </div>
        ) : null}
        {!filled ? (
          <div style={{ marginTop: 8, color: COLOUR.inkSoft }}>{t('cellCard.empty')}</div>
        ) : null}
        {/* Only in the UAT build, which has the AI tutor (docs/LOOK_PLAN.md §49). */}
        <TutorAskButton subject={{ name: cellDisplayName(cell) }} />
      </div>
    </div>
  );
}
