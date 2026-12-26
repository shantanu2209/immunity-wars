/**
 * Cell palette specs and WCAG 2.1 contrast math for the Step 2 cell sketch review page (`/cells.html`).
 */
import { COLOUR } from '@immunity-wars/ui/kit';

export type CellKey =
  | 'macrophage'
  | 'neutrophil'
  | 'bcell'
  | 'tcell'
  | 'helper'
  | 'nk'
  | 'eosinophil';

export type SketchDirection = 'organic' | 'emblem' | 'clay' | 'meeple';

export interface CellSpec {
  readonly key: CellKey;
  readonly name: string;
  readonly role: string;
  readonly cue: string;
  readonly fill: string;
  readonly dark: string;
  readonly accent: string;
  readonly relativeScale: number;
}

export const CELL_SPECS: readonly CellSpec[] = [
  {
    key: 'macrophage',
    name: 'Macrophage',
    role: 'Engulfs whole invaders',
    cue: 'Sweeping pseudopods & engulfing jaw pocket',
    fill: '#E8B84B',
    dark: '#9C731C',
    accent: '#FFF2C2',
    relativeScale: 1.0,
  },
  {
    key: 'neutrophil',
    name: 'Neutrophil',
    role: 'Rapid responder; casts NETs on swarms',
    cue: 'Multi-lobed core & coiled NET trap rim',
    fill: '#67C3F0',
    dark: '#237AA3',
    accent: '#DCF5FF',
    relativeScale: 0.9,
  },
  {
    key: 'bcell',
    name: 'B-Cell',
    role: 'Antibody factory',
    cue: 'Chunky outward Y-shaped antibody arms',
    fill: '#4FE0BC',
    dark: '#148A6E',
    accent: '#D6FFF4',
    relativeScale: 0.88,
  },
  {
    key: 'tcell',
    name: 'Killer T-Cell',
    role: 'Targeted cytotoxic striker',
    cue: 'Polarized spear prow & strike chevron',
    fill: '#F49B64',
    dark: '#A84E1B',
    accent: '#FFE5D3',
    relativeScale: 0.84,
  },
  {
    key: 'helper',
    name: 'Helper T-Cell',
    role: 'Activates B-Cells & Killer T-Cells',
    cue: 'Radiant twin cytokine signal crest',
    fill: '#E89BE0',
    dark: '#963F8E',
    accent: '#FFE4FC',
    relativeScale: 0.82,
  },
  {
    key: 'nk',
    name: 'NK Cell',
    role: 'Hunts hidden/infected cells',
    cue: 'Crescent perforin hunter silhouette',
    fill: '#A98BFF',
    dark: '#5C3FB5',
    accent: '#ECE6FF',
    relativeScale: 0.85,
  },
  {
    key: 'eosinophil',
    name: 'Eosinophil',
    role: 'Blasts coated worms & parasites',
    cue: 'Bilobe blast-pack with heavy granules',
    fill: '#C8DF6B',
    dark: '#758A1E',
    accent: '#F4FFCE',
    relativeScale: 0.91,
  },
];

/** Rejected NK colour kept strictly for side-by-side WCAG proof on `/cells.html`. */
export const REJECTED_DEEP_COBALT_NK = '#3B4C9B';

export const BASE_WELL_HEX = COLOUR.well;
export const BOARD_HEX = COLOUR.board;

function srgbChannelToLinear(v: number): number {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return [r, g, b];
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

export const DIRECTIONS: readonly {
  readonly id: SketchDirection;
  readonly label: string;
  readonly note: string;
}[] = [
  {
    id: 'organic',
    label: 'A: Organic Morph',
    note: 'Biologically expressive hulls with protruding role cues (pseudopods, NET rim, Y arms, crescent beak).',
  },
  {
    id: 'emblem',
    label: 'B: Variable-Size Emblem',
    note: 'Scaled silhouettes matching relative cell roles with bold integrated micro-icons for instant reading.',
  },
  {
    id: 'clay',
    label: 'C: Asymmetric Tactile Clay',
    note: 'Chunky non-circular tabletop shapes shaded for clay renders and 28px silhouette clarity.',
  },
  {
    id: 'meeple',
    label: 'D: Faceted Tactical Meeples',
    note: 'Crisp angular keyed silhouettes maximizing peripheral distinction on crowded boards.',
  },
];
