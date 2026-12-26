/**
 * THE LESSON ON THE OVAL BOARD. What it teaches, in what order, and what is lit are the lesson's own
 * (`guide/model.ts`), and nearly every sentence is as it was. Here is only where the oval differs: a germ is
 * tapped and its card says what can be done to it, an antibody is made with one tap, and some things stand
 * elsewhere.
 */
import { t } from '@immunity-wars/ui';

const WORDS: Readonly<Record<string, string>> = {
  'guide.t1.ap':
    'Up here are your Action Points: 6 this turn. Most actions cost 1, and points you do not spend are lost.',
  'guide.t1.coat': 'The B-Cell has made one. Now use it: tap Coat.',
  'guide.t3.neutralise': 'Now tap Neutralise.',
  'guide.t3.produce':
    'A virus that is not hiding can be neutralised by a matching antibody, wherever it is. Influenza is class ENV. Open Antibodies and tap ENV. See how many you get now that the Helper stands with the B-Cell.',
  'guide.t5.antivenom':
    'Venom is far too fast for your B-Cell. Only a ready-made dose of antivenom can stop it. It takes 3 Action Points. You already have a few doses. To use one, tap the venom.',
  'guide.t6.memory':
    'Your body remembers Whooping cough. A remembered pathogen can be destroyed at once, for free. Tap it.',
  'guide.t7.residentOut':
    "Endocarditis got through the bloodstream and is on the heart's branch. Every organ has a resident macrophage, which can patrol its own branch for 1 Action Point per step. Tap the heart, then the glowing step.",
};

export const ovalWords = (key: string): string => WORDS[key] ?? t(key);

/** What the body itself does to a germ is a row of that germ's card here, where it was a ring on the board. */
export const ovalStops = (
  beat: string,
  stops: readonly string[],
  shows: readonly string[],
): readonly string[] =>
  beat === 't6.memory'
    ? ['[data-press="act:memoryKill"]', ...shows]
    : beat === 't5.antivenom'
      ? ['[data-press="act:antivenom"]', ...shows]
      : stops;
