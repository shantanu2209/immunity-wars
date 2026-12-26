/**
 * Cell palette specs, Shantanu's final choices (26 December 2026), present clay manifest colours,
 * germ antigen-class swatches, 16 resident macrophage specs, and exact Machado/Oliveira/Fernandes
 * (2009) CIE76 colour-vision distance math matching `tools/art-pipeline/clay/vision.ts`.
 */
import { RESIDENT_NAME } from '@immunity-wars/content';
import { COLOUR } from '@immunity-wars/ui/kit';

export type CellKey =
  'macrophage' | 'neutrophil' | 'bcell' | 'tcell' | 'helper' | 'nk' | 'eosinophil';

export type PaletteMode = 'present' | 'proposed';
export type Vision = 'full' | 'protan' | 'deutan' | 'tritan';

export const VISIONS: readonly Vision[] = ['full', 'protan', 'deutan', 'tritan'];

export const VISION_LABELS: Record<Vision, string> = {
  full: 'Normal',
  protan: 'Protanopia',
  deutan: 'Deuteranopia',
  tritan: 'Tritanopia',
};

/** Exact matrices from `tools/art-pipeline/clay/vision.ts` (Machado et al. 2009, severity 1.0). */
const SEEN: Record<Vision, readonly (readonly [number, number, number])[]> = {
  full: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export interface CellSpec {
  readonly key: CellKey;
  readonly name: string;
  readonly source: string;
  readonly role: string;
  readonly cue: string;
  /** Real biological-inspired scale: lymphocytes near 65%, Monocyte 100%. */
  readonly relativeScale: number;
  readonly presentFill: string;
  readonly presentDark: string;
  readonly presentAccent: string;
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
    proposedFill: '#E8B84B',
    proposedDark: '#9A7214',
    proposedAccent: '#FFF2C2',
    colourNote:
      'Warm amber-gold (clearly separated from Helper T ivory-pearl and ICB teal #43b89f).',
  },
  {
    key: 'neutrophil',
    name: 'Neutrophil',
    source: 'A (NET outline)',
    role: 'Rapid responder; casts NETs on swarms',
    cue: 'Protruding looped NET rim & multi-lobed core',
    relativeScale: 0.9,
    presentFill: '#BFA3D9',
    presentDark: '#6C4F8A',
    presentAccent: '#F0E4FA',
    proposedFill: '#78C7F2',
    proposedDark: '#28729C',
    proposedAccent: '#E0F5FF',
    colourNote: 'Sky blue clearly clears lavender/magenta EUK germs.',
  },
  {
    key: 'bcell',
    name: 'B-Cell',
    source: 'A',
    role: 'Antibody factory',
    cue: 'Chunky outward Y-shaped antibody arms',
    relativeScale: 0.68,
    presentFill: '#8BA4C4',
    presentDark: '#476080',
    presentAccent: '#DCE8F7',
    proposedFill: '#7CA8F0',
    proposedDark: '#315491',
    proposedAccent: '#E0EBFF',
    colourNote: 'Lymphocyte scale (68%); periwinkle blue stays clear of ICB teal.',
  },
  {
    key: 'tcell',
    name: 'Killer T-Cell',
    source: 'C',
    role: 'Targeted cytotoxic striker',
    cue: 'Chunky polarized spear prow & strike wedge',
    relativeScale: 0.66,
    presentFill: '#86BF78',
    presentDark: '#437338',
    presentAccent: '#DEF2D9',
    proposedFill: '#5EC978',
    proposedDark: '#236E36',
    proposedAccent: '#D9FFE2',
    colourNote: 'Lymphocyte scale (66%); emerald green clears NAK orange and lime TOX.',
  },
  {
    key: 'helper',
    name: 'Helper T-Cell',
    source: 'Alt A (chosen)',
    role: 'Activates B-Cells & Killer T-Cells',
    cue: 'Taller body with lighter twin cytokine waves',
    relativeScale: 0.63,
    presentFill: '#EEBD62',
    presentDark: '#996C19',
    presentAccent: '#FFF0CC',
    proposedFill: '#F2E8D5',
    proposedDark: '#8E7D60',
    proposedAccent: '#FFFFFF',
    colourNote: 'Moved off gold to crisp warm pearl so it never matches Monocyte gold.',
  },
  {
    key: 'nk',
    name: 'NK Cell',
    source: 'C',
    role: 'Hunts hidden & infected cells',
    cue: 'Thick crescent perforin hunter silhouette',
    relativeScale: 0.65,
    presentFill: '#AAACC6',
    presentDark: '#5A5E7E',
    presentAccent: '#E6E7F5',
    proposedFill: '#A98BFF',
    proposedDark: '#5C3FB5',
    proposedAccent: '#ECE6FF',
    colourNote: 'Lymphocyte scale (65%); brighter violet clears 4:1 on #193033 (cobalt failed).',
  },
  {
    key: 'eosinophil',
    name: 'Eosinophil',
    source: 'A',
    role: 'Blasts coated worms & parasites',
    cue: 'Twin-lobe blast-pack with heavy granules',
    relativeScale: 0.88,
    presentFill: '#EB9D9F',
    presentDark: '#96494B',
    presentAccent: '#FFE3E4',
    proposedFill: '#F29CC4',
    proposedDark: '#99436D',
    proposedAccent: '#FFE3F0',
    colourNote: 'Measured against EUK magenta below using CIE76 `apart()` from `clay/vision.ts`.',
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

export const EUK_GERMS = GERM_SAMPLES.filter((g) => g.label.startsWith('EUK'));

export interface ResidentSpec {
  readonly organ: string;
  readonly name: string;
  readonly fill: string;
  readonly dark: string;
  readonly feature: string;
}

const RESIDENT_STYLE: Record<string, { fill: string; dark: string; feature: string }> = {
  heart: { fill: '#EE7F8B', dark: '#8A333E', feature: 'Heartbeat notch' },
  lungs: { fill: '#88D4E8', dark: '#2E6E80', feature: 'Twin air lobes' },
  liver: { fill: '#B8845A', dark: '#634022', feature: 'Triangular wedge' },
  brain: { fill: '#E3B4E8', dark: '#7E4E85', feature: 'Sulcus fold' },
  marrow: { fill: '#F0CF9C', dark: '#8A6B3A', feature: 'Inner core ring' },
  spleen: { fill: '#B488D6', dark: '#5A3678', feature: 'Filter slits' },
  kidneys: { fill: '#D49A7A', dark: '#734229', feature: 'Bean notch' },
  skin: { fill: '#F0C0A4', dark: '#8F5B3D', feature: 'Barrier ridge' },
  gut: { fill: '#D4B65E', dark: '#735D1C', feature: 'Villi teeth' },
  tract: { fill: '#7EC4B2', dark: '#2D6B5B', feature: 'Valve chevron' },
  eyes: { fill: '#94E0F2', dark: '#307485', feature: 'Iris pupil' },
  bones: { fill: '#E6E2D5', dark: '#7D796C', feature: 'Cross seam' },
  mouth: { fill: '#F29AB2', dark: '#8C3F55', feature: 'Arc lip crest' },
  ears: { fill: '#DEB88A', dark: '#785730', feature: 'Inner spiral' },
  muscles: { fill: '#D97B6C', dark: '#783024', feature: 'Twin fibre bars' },
  throat: { fill: '#9EC2ED', dark: '#3A5B82', feature: 'Twin tonsil dots' },
};

export const RESIDENTS: readonly ResidentSpec[] = Object.entries(
  RESIDENT_NAME as Record<string, string>,
).map(([organ, name]) => ({
  organ,
  name,
  ...(RESIDENT_STYLE[organ] ?? { fill: '#B8C4C4', dark: '#4B5E5E', feature: 'Notch' }),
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

const srgbLinear = (v: number): number => {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
};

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
  return 0.2126 * srgbLinear(r) + 0.7152 * srgbLinear(g) + 0.0722 * srgbLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const labCurve = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function seenAs(hex: string, vision: Vision): [number, number, number] {
  const [r0, g0, b0] = hexToRgb(hex);
  const v = [srgbLinear(r0), srgbLinear(g0), srgbLinear(b0)];
  const [r, g, b] = SEEN[vision].map((row) =>
    Math.min(1, Math.max(0, row[0] * v[0]! + row[1] * v[1]! + row[2] * v[2]!)),
  ) as [number, number, number];
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  return [
    116 * labCurve(y) - 16,
    500 * (labCurve(x) - labCurve(y)),
    200 * (labCurve(y) - labCurve(z)),
  ];
}

/** Exact CIE76 distance between two hex colours as seen by `vision` (same formula as `clay/vision.ts`). */
export function apart(a: string, b: string, vision: Vision): number {
  const p = seenAs(a, vision);
  const q = seenAs(b, vision);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

export function closestResidentPairs(
  vision: Vision,
  limit = 5,
): {
  readonly a: string;
  readonly b: string;
  readonly dist: number;
}[] {
  const pairs: { a: string; b: string; dist: number }[] = [];
  for (let i = 0; i < RESIDENTS.length; i += 1) {
    for (let j = i + 1; j < RESIDENTS.length; j += 1) {
      const ra = RESIDENTS[i]!;
      const rb = RESIDENTS[j]!;
      pairs.push({ a: ra.name, b: rb.name, dist: apart(ra.fill, rb.fill, vision) });
    }
  }
  return pairs.sort((x, y) => x.dist - y.dist).slice(0, limit);
}
