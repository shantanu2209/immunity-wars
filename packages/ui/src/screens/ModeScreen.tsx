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
 * Dumb by design: the shell says which way the player came in, and starts the mode pressed.
 */
import type { CSSProperties, ReactElement } from 'react';

import { MODES, PACKS, type ModeDef, type PackDef } from '@immunity-wars/content';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { COLOUR, TYPE } from '../kit/tokens';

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
  return (
    <div style={PAGE} data-screen="mode">
      <h1 style={TITLE}>{t('mode.heading')}</h1>
      <p style={LEAD}>{t('mode.lead')}</p>
      {choosableModes(players, modes).map((m) => {
        const open = isOpen(m);
        return (
          <KitButton
            key={m.id}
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
        );
      })}
    </div>
  );
}
