/**
 * THE PATHOGEN CARD — most of Kartik's science, as one scrolling card (ruled 4 September 2026,
 * COMMAND_SURFACE_PLAN §4: its own piece between CP3 and CP4; P2.6's disease library is this
 * component with an index).
 *
 * Every field is CONTENT data and none is engine: `DZINFO` (discovered / causes / found /
 * prevent / treat), `DZSTATS` (the four stat bars and the tier), `FACT` (present for ~30
 * diseases; nothing renders when absent), `TROPISM` (the organs it can infect, or any),
 * `FAMILY` → `FAMILIES` (the antigen class and its one-line biology), `UI_` (the type name),
 * and `BEAT_BY_TYPE` — legacy's UI constant, moved into content for this card and pinned
 * against legacy like every other extracted table. The disease prose is the diseases
 * namespace, Kartik's science, translated with the pack; the ~20 labels here are `ui.json`.
 *
 * A novel pathogen (Pathogen X) never gets a card: it is masked everywhere as unknown, and
 * the entry points do not offer one.
 *
 * "Right now" is the one line that is about THIS invader rather than the disease: the malaria
 * stage, or a parasite hiding inside a resident macrophage — the two invader states the
 * board-state sweep deferred to the card, because the card is what explains them.
 *
 * DRAWN IN CLAY since stage L4 of the look (docs/LOOK_PLAN.md §14): a card of the kit's cream on
 * the table, with the pathogen's own piece at its head, seen at an angle as a card sees it, in the
 * colour of its antigen class.
 */
import {
  BEAT_BY_TYPE,
  DECK_MASTER,
  DZINFO,
  DZSTATS,
  FACT,
  FAMILIES,
  FAMILY,
  ORGANS,
  TROPISM,
} from '@immunity-wars/content';
import { useRef, type CSSProperties, type ReactElement } from 'react';

import { classOf, pieceFor } from '../board/clay';
import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { KitPiece } from '../kit/Piece';
import { KitChip, KitMeter, kitCardStyle } from '../kit/Surface';
import { COLOUR, TYPE } from '../kit/tokens';
import { FLOAT_RESERVE } from '../nav/NavHost';
import { modalProps, useModal } from '../nav/modal';
import { antibodiesDo, counterSentence } from '../play/counters';
import {
  beatText,
  diseaseDisplayName,
  familyDisplayName,
  libraryText,
  organDisplayName,
  tierDisplayName,
  typeDisplayName,
} from '../names';
import { TutorAskButton } from '../tutor/Tutor';
import { SAY, TONE } from './onCard';

export interface PathogenCardSubject {
  disease: string;
  type: string;
  /** `view.memory[disease]` — the body has beaten this before. */
  remembered: boolean;
  /** The one line about this invader rather than the disease, already localised — or null. */
  now: string | null;
}

const LABEL: CSSProperties = SAY.label;
const ROW: CSSProperties = {
  display: 'flex',
  gap: 10,
  padding: '6px 0',
  borderTop: `1.5px solid ${COLOUR.creamEdge}`,
};

export function PathogenCard({
  subject,
  extraNote,
  whyBoxes,
  onWhy,
}: {
  subject: PathogenCardSubject;
  /** Optional library note shown when this disease is not dealt in today's standard game. */
  extraNote?: string | undefined;
  /**
   * The why boxes that explain this disease's own mechanic, from `whyForDisease`. Passed in
   * rather than computed here, because this component is also the card the INSPECT SHEET opens
   * during play and the library is not reachable from there. Omitting both props is what the
   * play card does, so the link exists exactly where the library is one Back away.
   *
   * Whether the play card should carry it too is a door into the library from mid-game, which
   * is a design change rather than a rendering one, so it is left for Shantanu.
   */
  whyBoxes?: readonly string[];
  onWhy?: (entry: string) => void;
}): ReactElement {
  const { disease, type } = subject;
  const info = (
    DZINFO as Record<
      string,
      { d?: string; c?: string; w?: string; p?: string; r?: string } | undefined
    >
  )[disease];
  const stats = (
    DZSTATS as Record<string, readonly [number, number, number, number, string] | undefined>
  )[disease];
  const factEn = (FACT as Record<string, string | undefined>)[disease];
  const fact = factEn ? libraryText(`fact.${disease}`, factEn) : undefined;
  const tropism = (TROPISM as Record<string, readonly string[] | 'any' | undefined>)[disease];
  const famKey = (FAMILY as Record<string, string | undefined>)[disease];
  const fam = famKey
    ? (FAMILIES as Record<string, { name?: string; bio?: string } | undefined>)[famKey]
    : undefined;
  const beat = beatText(type) || undefined;
  // WHAT ANTIBODIES DO TO IT, by its kind (../play/counters.ts; FINDINGS #129): the one line the
  // new card's back said until Gate 2's polish (docs/LOOK_PLAN.md §33), above the paragraph it
  // summarises. In the colour of what works when they work on it; plain when they cannot.
  const variant = (DECK_MASTER as readonly { dz: string; variant?: boolean }[]).some(
    (c) => c.dz === disease && c.variant === true,
  );
  const counter = famKey ? counterSentence(type, variant) : null;
  const does = antibodiesDo(type, variant);
  void BEAT_BY_TYPE;
  // THE ACRONYM IN BRACKETS after the full class name (ruled 6 September 2026): the card
  // teaches the link between "Enveloped virus" and the ENV the antibody panel's chips carry,
  // at the point of use, instead of a permanent legend. Both halves are content's.
  const famLine = fam?.name ? `${familyDisplayName(String(famKey))} (${String(famKey)})` : null;
  const famColour = famKey
    ? (FAMILIES as Record<string, { col?: string } | undefined>)[famKey]?.col
    : undefined;
  // The piece the board draws this disease with: its kind, in its class's colour.
  const piece = pieceFor(type, classOf(disease, false), false).piece;
  const organName = organDisplayName;
  void ORGANS;
  // A dialog to a screen reader too, with what is behind it not read (`nav/modal.ts`).
  const layer = useRef<HTMLDivElement | null>(null);
  useModal(layer);

  return (
    <div
      ref={layer}
      {...modalProps(t('card.title'))}
      style={{
        outline: 'none',
        // A FULL WINDOW (Shantanu, 20 September 2026): nothing else can be done while a card is
        // open, so nothing of the screen behind it shows. It scrolls, and keeps its last lines clear
        // of the floating close that closes it (for-P2.7.md §9, ruling 8).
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
        style={{
          ...kitCardStyle,
          ...SAY.body,
          maxWidth: 560,
          margin: '0 auto 10px',
          padding: '12px 14px 16px',
        }}
      >
        {/* The name goes under the picture when there is not room for it beside: at 200% page
            zoom it had 34 px, and broke two letters to a line (seen at stage L5). */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <KitPiece name={piece} view="card" size={84} label="" style={{ flex: '0 0 auto' }} />
          <div style={{ flex: '1 1 9rem', minWidth: 0 }}>
            <div style={{ ...TYPE.title, overflowWrap: 'anywhere' }}>
              {diseaseDisplayName(disease)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              <KitChip>{typeDisplayName(type)}</KitChip>
              {famLine !== null ? <KitChip dot={famColour}>{famLine}</KitChip> : null}
            </div>
          </div>
        </div>
        {counter !== null ? (
          <div
            data-card-counter={does ?? ''}
            style={{
              marginTop: 8,
              fontSize: '0.8125rem',
              fontWeight: 800,
              ...(does === 'neither' ? {} : { color: TONE.good }),
            }}
          >
            {t(counter, { family: String(famKey) })}
          </div>
        ) : null}
        {subject.remembered ? (
          <div style={{ marginTop: 8, fontSize: '0.8125rem', color: TONE.good, fontWeight: 800 }}>
            {t('card.memory')}
          </div>
        ) : null}
        {extraNote ? (
          <div
            data-card-extra=""
            style={{
              marginTop: 8,
              padding: '6px 10px',
              borderRadius: 10,
              background: COLOUR.creamSunk,
              color: COLOUR.inkSoft,
              fontSize: '0.8125rem',
              fontWeight: 700,
            }}
          >
            {extraNote}
          </div>
        ) : null}
        {subject.now !== null ? (
          <div style={{ marginTop: 8 }}>
            <div style={LABEL}>{t('card.nowLabel')}</div>
            <div style={{ color: TONE.note, fontWeight: 800 }}>{subject.now}</div>
          </div>
        ) : null}
        {fam?.bio ? (
          <div style={{ marginTop: 8 }}>
            <div style={LABEL}>{t('card.family')}</div>
            <div>{libraryText(`family.${String(famKey)}.bio`, fam.bio)}</div>
          </div>
        ) : null}
        <div style={{ marginTop: 8 }}>
          <div style={LABEL}>{t('card.canInfect')}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {tropism === 'any' ? (
              <KitChip tone="now">{t('card.anyOrgan')}</KitChip>
            ) : (
              (tropism ?? []).map((o) => <KitChip key={o}>{organName(o)}</KitChip>)
            )}
          </div>
        </div>
        {fact ? (
          <div style={{ marginTop: 8, fontStyle: 'italic', color: COLOUR.inkSoft }}>{fact}</div>
        ) : null}
        {beat ? (
          <div
            style={{
              marginTop: 10,
              padding: '8px 10px',
              borderRadius: 12,
              background: COLOUR.mintSoft,
              color: COLOUR.mintInk,
            }}
          >
            <div style={{ ...TYPE.label, color: COLOUR.mintInk }}>{t('card.beatIt')}</div>
            <div style={{ fontWeight: 700 }}>{beat}</div>
          </div>
        ) : null}
        {stats ? (
          <div style={{ marginTop: 10 }}>
            <div style={{ ...LABEL, marginBottom: 6 }}>
              {t('card.tier')} {t('inspect.sep')} {tierDisplayName(stats[4])}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(6.5rem, 1fr))',
                gap: '8px 12px',
              }}
            >
              <KitMeter label={t('card.contagion')} value={stats[0]} />
              <KitMeter label={t('card.severity')} value={stats[1]} />
              <KitMeter label={t('card.speed')} value={stats[2]} />
              <KitMeter label={t('card.cunning')} value={stats[3]} />
            </div>
          </div>
        ) : null}
        {info ? (
          <div style={{ marginTop: 10 }}>
            {(
              [
                ['card.discovered', info.d && libraryText(`library.${disease}.d`, info.d)],
                ['card.causes', info.c && libraryText(`library.${disease}.c`, info.c)],
                ['card.found', info.w && libraryText(`library.${disease}.w`, info.w)],
                ['card.prevent', info.p && libraryText(`library.${disease}.p`, info.p)],
                ['card.treat', info.r && libraryText(`library.${disease}.r`, info.r)],
              ] as const
            ).map(([key, text]) =>
              text ? (
                // The fact goes under its label when there is not room beside it (200% page zoom).
                <div key={key} style={{ ...ROW, flexWrap: 'wrap' }}>
                  <span style={{ ...LABEL, flex: '0 0 6em' }}>{t(key)}</span>
                  <span style={{ flex: '1 1 9rem', minWidth: 0 }}>{text}</span>
                </div>
              ) : null,
            )}
          </div>
        ) : null}
        {onWhy && whyBoxes && whyBoxes.length > 0
          ? whyBoxes.map((key) => (
              <KitButton
                key={key}
                style={{ marginTop: 14, justifyContent: 'flex-start', textAlign: 'left' }}
                onPress={() => onWhy(key)}
                data-card-why={key}
              >
                {t(`library.why.${key}.title`)}
              </KitButton>
            ))
          : null}
        {/* Only in the UAT build, which has the AI tutor (docs/LOOK_PLAN.md §49). */}
        <TutorAskButton subject={{ name: diseaseDisplayName(disease) }} />
      </div>
    </div>
  );
}
