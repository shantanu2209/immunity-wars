/**
 * Cell palette specs, Shantanu's chosen hybrid set (A+C), present clay manifest colours,
 * germ antigen-class swatches, and WCAG 2.1 contrast math for `/cells.html`.
 */
import { RESIDENT_NAME } from '@immunity-wars/content';
import { COLOUR } from '@immunity-wars/ui/kit';

export type CellKey =
  'macrophage' | 'neutrophil' | 'bcell' | 'tcell' | 'helper' | 'nk' | 'eosinophil';

export type PaletteMode = 'present' | 'proposed';

export interface CellSpec {
  readonly key: CellKey;
  readonly name: string;
  readonly source: string;
  readonly role: string;
  readonly cue: string;
  /** Real relative scale so cell sizes differ visibly (Monocyte largest, Helper T smallest). */
  readonly relativeScale: number;
  /** Present game clay colour measured in `art/clay/manifest.json`. */
  readonly presentFill: string;
  readonly presentDark: string;
  readonly presentAccent: string;
  /** Proposed hue chosen to avoid germ antigen classes (ENV/NAK/EXB/ICB/TOX/EUK) while staying >=3:1 on #193033. */
  readonly proposedFill: string;
  readonly proposedDark: string;
  readonly proposedAccent: string;
  readonly colourNote: string;
}

export const CELL_SPECS: readonly CellSpec[] = [
  {
    key: 'macrophage',
    name: 'Monocyte',
    source: 'A',
    role: 'Engulfs whole invaders',
    cue: 'Sweeping pseudopods & engulfing jaw pocket',
    relativeScale: 1.0,
    presentFill: '#55AF95',
    presentDark: '#266B58',
    presentAccent: '#C9F2E5',
    proposedFill: '#E8C55A',
    proposedDark: '#9A791B',
    proposedAccent: '#FFF4CC',
    colourNote:
      'Present teal sits close to ICB bacteria (#43b89f); proposed warm gold clears every germ class.',
  },
  {
    key: 'neutrophil',
    name: 'Neutrophil',
    source: 'A (NET outline)',
    role: 'Rapid responder; casts NETs on swarms',
    cue: 'Protruding looped NET rim & multi-lobed core',
    relativeScale: 0.93,
    presentFill: '#BFA3D9',
    presentDark: '#6C4F8A',
    presentAccent: '#F0E4FA',
    proposedFill: '#78C7F2',
    proposedDark: '#28729C',
    proposedAccent: '#E0F5FF',
    colourNote: 'Present lavender is safe; proposed sky blue separates further from EUK magenta.',
  },
  {
    key: 'bcell',
    name: 'B-Cell',
    source: 'A',
    role: 'Antibody factory',
    cue: 'Chunky outward Y-shaped antibody arms',
    relativeScale: 0.86,
    presentFill: '#8BA4C4',
    presentDark: '#476080',
    presentAccent: '#DCE8F7',
    proposedFill: '#8CB4EB',
    proposedDark: '#3A5E91',
    proposedAccent: '#E3EEFF',
    colourNote: 'Earlier mint proposal clashed with ICB (#43b89f); kept in the B-Cell blue family.',
  },
  {
    key: 'tcell',
    name: 'Killer T-Cell',
    source: 'C',
    role: 'Targeted cytotoxic striker',
    cue: 'Chunky polarized spear prow & strike wedge',
    relativeScale: 0.82,
    presentFill: '#86BF78',
    presentDark: '#437338',
    presentAccent: '#DEF2D9',
    proposedFill: '#72C27A',
    proposedDark: '#2D6E35',
    proposedAccent: '#D9F7DC',
    colourNote:
      'Earlier orange proposal clashed with NAK virus (#f58a49); kept green away from lime TOX.',
  },
  {
    key: 'helper',
    name: 'Helper T-Cell',
    source: 'C (A shown beside)',
    role: 'Activates B-Cells & Killer T-Cells',
    cue: 'Radiant twin cytokine signal crest',
    relativeScale: 0.78,
    presentFill: '#EEBD62',
    presentDark: '#996C19',
    presentAccent: '#FFF0CC',
    proposedFill: '#F2C974',
    proposedDark: '#9C7320',
    proposedAccent: '#FFF3D4',
    colourNote: 'Present warm gold is very clear against every germ class on #1c484d.',
  },
  {
    key: 'nk',
    name: 'NK Cell',
    source: 'C',
    role: 'Hunts hidden & infected cells',
    cue: 'Thick crescent perforin hunter silhouette',
    relativeScale: 0.81,
    presentFill: '#AAACC6',
    presentDark: '#5A5E7E',
    presentAccent: '#E6E7F5',
    proposedFill: '#A98BFF',
    proposedDark: '#5C3FB5',
    proposedAccent: '#ECE6FF',
    colourNote: 'Brighter violet clears 4:1 on #193033 (deep cobalt #3B4C9B failed at ~1.9:1).',
  },
  {
    key: 'eosinophil',
    name: 'Eosinophil',
    source: 'A',
    role: 'Blasts coated worms & parasites',
    cue: 'Twin-lobe blast-pack with heavy granules',
    relativeScale: 0.9,
    presentFill: '#EB9D9F',
    presentDark: '#96494B',
    presentAccent: '#FFE3E4',
    proposedFill: '#F29CC4',
    proposedDark: '#99436D',
    proposedAccent: '#FFE3F0',
    colourNote:
      'Earlier lime proposal clashed with TOX (#90c246); pink-rose stays distinct from coral ENV.',
  },
];

export const REJECTED_DEEP_COBALT_NK = '#3B4C9B';
export const BASE_WELL_HEX = COLOUR.well;
export const BOARD_HEX = COLOUR.board;

export const GERM_SAMPLES = [
  { label: 'ENV Virus', file: 'virus-ENV', hex: '#f1716a' },
  { label: 'NAK Virus', file: 'virus-NAK', hex: '#f58a49' },
  { label: 'EXB Bacteria', file: 'bacteria-EXB', hex: '#a7b147' },
  { label: 'ICB Bacteria', file: 'bacteria-ICB', hex: '#43b89f' },
  { label: 'TOX Toxin', file: 'toxin-TOX', hex: '#90c246' },
  { label: 'EUK Fungus', file: 'fungus-EUK', hex: '#e783e4' },
  { label: 'EUK Parasite', file: 'parasite-EUK', hex: '#e283dd' },
  { label: 'EUK Worm', file: 'worm-EUK', hex: '#f18aee' },
] as const;

export const RESIDENTS: readonly { readonly organ: string; readonly name: string }[] =
  Object.entries(RESIDENT_NAME as Record<string, string>).map(([organ, name]) => ({
    organ,
    name,
  }));

export function colorsFor(
  spec: CellSpec,
  palette: PaletteMode,
): {
  fill: string;
  dark: string;
  accent: string;
} {
  return palette === 'present'
    ? { fill: spec.presentFill, dark: spec.presentDark, accent: spec.presentAccent }
    : { fill: spec.proposedFill, dark: spec.proposedDark, accent: spec.proposedAccent };
}

function srgbChannelToLinear(v: number): number {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

export function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
