/**
 * HOW TO PLAY: ONE SCREEN THAT PICKS THE MODE (docs/LOOK_PLAN.md section 52, the build plan's
 * first foundation, agreed 17 December 2026).
 *
 * A mode is a way to play, and plays a set of packs (`packages/content/src/packs/`). The modes
 * offered here are those the content marks `choose`, for the way the player came in: New game is
 * alone; a room is together.
 *
 * WHILE THERE IS ONE MODE TO CHOOSE, THIS SCREEN IS NOT SHOWN. Today the standard game is the only
 * one, and a screen with one button on it would be a tap added to every new game for nothing:
 * `shouldChooseMode` says whether it is shown, and the shell goes straight to the difficulty
 * otherwise. So nothing a player sees changes until a second mode exists.
 *
 * A MODE THAT PLAYS A LOCKED PACK THIS DEVICE HAS NOT UNLOCKED is still listed, drawn flat with
 * a line that says so, and cannot be pressed (the third foundation, the unlock layer). Which packs
 * are unlocked is the shell's to say (`packages/app/src/unlocks.ts`); this screen only asks.
 *
 * WHAT IS DIFFERENT IN A MODE (section 84, ruled 22 December 2026): beneath a mode that plays more
 * than the core pack, a quiet button opens a card that says what it adds: each organ beyond
 * today's seven with what damage to it does, each rule beyond the core's, and, for the weakened
 * body, the conditions it may start with and that it is played on Hard. It is read from the
 * packs the mode plays (`modeDifferences`), so a pack added to a mode is said here with no change
 * to this file but a sentence for a new rule.
 *
 * Dumb by design: the shell says which way the player came in, and starts the mode pressed.
 */
import { useState, type CSSProperties, type ReactElement } from 'react';

import { CONDITIONS, MODES, PACKS, type ModeDef, type PackDef } from '@immunity-wars/content';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { KitCard } from '../kit/Surface';
import { COLOUR, TYPE } from '../kit/tokens';
import { conditionDisplayText, organDisplayName, organEffectText } from '../names';

import { LEAD, PAGE, STACK, TITLE } from './chrome';

/** The modes offered to choose, for a player alone or a table together, in the content's order. */
export function choosableModes(
  players: 'alone' | 'together',
  modes: readonly ModeDef[] = MODES,
): readonly ModeDef[] {
  return modes.filter((m) => m.choose && m.players.includes(players));
}

/** Whether the screen is shown at all: only when there is more than one mode to choose. */
export function shouldChooseMode(
  players: 'alone' | 'together',
  modes: readonly ModeDef[] = MODES,
): boolean {
  return choosableModes(players, modes).length > 1;
}

/**
 * Whether a mode may be played on this device: every pack it plays is free or unlocked here. A
 * pack the content does not have keeps the mode shut.
 */
export function modeIsOpen(
  mode: ModeDef,
  isUnlocked: (pack: PackDef) => boolean,
  packs: readonly PackDef[] = PACKS,
): boolean {
  return mode.packs.every((id) => {
    const pack = packs.find((p) => p.id === id);
    return pack !== undefined && isUnlocked(pack);
  });
}

/** The rules beyond the core's that a mode may add, in the order they are said; each has a sentence. */
export const SAID_MECHANICS = [
  'lymphNodes',
  'ownFlora',
  'vectors',
  'acquired',
  'newborn',
  'weakened',
] as const;

export interface ModeDifferences {
  /** Organs beyond the core pack's, in the order the packs bring them. */
  organs: readonly string[];
  /** Rules beyond the core pack's that have a sentence, in `SAID_MECHANICS` order. */
  mechanics: readonly string[];
  /** The conditions a body may start with: only when the mode plays the weakened body. */
  conditions: readonly string[];
  /** The difficulty the mode is always played on, if it names one. */
  difficulty: string | undefined;
}

/** What a mode adds to the standard game, read from the packs it plays. */
export function modeDifferences(mode: ModeDef, packs: readonly PackDef[] = PACKS): ModeDifferences {
  const played = packs.filter((p) => mode.packs.includes(p.id) && p.id !== 'core');
  const organs: string[] = [];
  const mechanics = new Set<string>();
  for (const p of played) {
    for (const o of p.brings.organs) if (!organs.includes(o)) organs.push(o);
    for (const m of p.brings.mechanics) mechanics.add(m);
  }
  return {
    organs,
    mechanics: SAID_MECHANICS.filter((m) => mechanics.has(m)),
    conditions: mechanics.has('weakened') ? Object.keys(CONDITIONS.list) : [],
    difficulty: mode.difficulty,
  };
}

function hasDifferences(d: ModeDifferences): boolean {
  return d.organs.length > 0 || d.mechanics.length > 0 || d.difficulty !== undefined;
}

const HEAD: CSSProperties = { ...TYPE.action, fontWeight: 900, margin: '0.6em 0 0.2em' };
const LIST: CSSProperties = { margin: 0, paddingInlineStart: '1.1em', ...TYPE.body };

/** The card a mode's "What's different here" opens. */
export function ModeDifferencesCard({ mode }: { mode: ModeDef }): ReactElement {
  const d = modeDifferences(mode);
  return (
    <KitCard style={{ textAlign: 'left' }}>
      <div data-mode-differences={mode.id}>
        {d.difficulty !== undefined && (
          <p style={{ ...TYPE.body, margin: 0 }} data-mode-diff-hard>
            {t('mode.diff.hard')}
          </p>
        )}
        {d.organs.length > 0 && (
          <>
            <h2 style={HEAD}>{t('mode.diff.organs')}</h2>
            <ul style={LIST}>
              {d.organs.map((o) => (
                <li key={o} data-mode-diff-organ={o}>
                  <b>{organDisplayName(o)}</b>
                  {organEffectText(o) !== '' ? `: ${organEffectText(o)}` : ''}
                </li>
              ))}
            </ul>
          </>
        )}
        {d.mechanics.length > 0 && (
          <>
            <h2 style={HEAD}>{t('mode.diff.rules')}</h2>
            <ul style={LIST}>
              {d.mechanics.map((m) => (
                <li key={m} data-mode-diff-rule={m}>
                  {t(`mode.diff.mech.${m}`)}
                </li>
              ))}
            </ul>
          </>
        )}
        {d.conditions.length > 0 && (
          <>
            <h2 style={HEAD}>{t('mode.diff.conditions')}</h2>
            <ul style={LIST}>
              {d.conditions.map((c) => {
                const text = conditionDisplayText(c);
                return (
                  <li key={c} data-mode-diff-condition={c}>
                    <b>{text.name}</b>
                    {text.tell !== '' ? `: ${text.tell}` : ''}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </KitCard>
  );
}

const ROW: CSSProperties = {
  ...STACK,
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 2,
  textAlign: 'left',
  padding: '0.7em 1em',
};

export function ModeScreen({
  players,
  modes = MODES,
  isOpen = () => true,
  onChoose,
}: {
  players: 'alone' | 'together';
  /** The modes there are; the content's, but for a test. */
  modes?: readonly ModeDef[];
  /** Whether a mode may be played on this device (`modeIsOpen`, with the shell's unlocks). */
  isOpen?: (mode: ModeDef) => boolean;
  onChoose: (mode: string) => void;
}): ReactElement {
  const [shown, setShown] = useState<string | null>(null);
  return (
    <div style={PAGE} data-screen="mode">
      <h1 style={TITLE}>{t('mode.heading')}</h1>
      <p style={LEAD}>{t('mode.lead')}</p>
      {choosableModes(players, modes).map((m) => {
        const open = isOpen(m);
        const differs = hasDifferences(modeDifferences(m));
        return (
          <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <KitButton
              kind="rest"
              style={ROW}
              unavailable={!open}
              onPress={() => {
                if (open) onChoose(m.id);
              }}
              data-mode={m.id}
              data-locked={open ? undefined : 'true'}
            >
              <span style={{ ...TYPE.action, fontSize: '1.0625rem', fontWeight: 900 }}>
                {t(`mode.${m.id}.name`)}
              </span>
              <span style={{ ...TYPE.body, color: COLOUR.inkSoft }}>
                {open ? t(`mode.${m.id}.line`) : t('mode.locked')}
              </span>
            </KitButton>
            {differs && (
              <KitButton
                kind="rest"
                onPress={() => setShown(shown === m.id ? null : m.id)}
                data-mode-diff-button={m.id}
                aria-expanded={shown === m.id}
              >
                {t('mode.diff.button')}
              </KitButton>
            )}
            {differs && shown === m.id && <ModeDifferencesCard mode={m} />}
          </div>
        );
      })}
    </div>
  );
}
