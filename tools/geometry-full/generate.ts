/**
 * THE FULL-BODY BOARD'S GEOMETRY: writes the `FULL` block of
 * `packages/content/src/board/geometry.json` (docs/LOOK_PLAN.md §83).
 *
 * Today's board is recovered from the printed A2 board (`tools/geometry-from-a2`). The full body
 * has no print: its layout was ruled on 22 December 2026 as a drawing ("B"), and this tool turns
 * that ruling into points, so that the ruling is the source and the numbers follow it.
 *
 * THE RULING, as this tool lays it out:
 *   - The ways in are on the left half, 30 degrees apart (today's board's own spacing), top to
 *     bottom in the order they come into the body: Nose, Gut, Contact, Blood, Wound, Bite.
 *   - The organs are on the right half, evenly spaced, top to bottom as they sit in the body:
 *     ORGAN_ORDER below, with the tissues that are everywhere (marrow, bones, muscles, skin) last.
 *   - The bloodstream is where it is on today's board, and so are the ways in: six of them, 30
 *     degrees apart, at today's radii.
 *   - Sixteen organs share the half that seven had a whole board for, so they are 11.25 degrees
 *     apart, and the branches run further out than today's to keep their steps apart: a step near
 *     the middle is where neighbouring branches are closest. The board draws its pieces and coins
 *     smaller to match (`FULL_PIECE` in packages/ui/src/board/clayLayout.ts).
 *
 * Usage:
 *   pnpm geometry:full           write the FULL block (the rest of the file is left as it is)
 *   pnpm geometry:full --check   exit 1 if the FULL block is not what the ruling lays out
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GEOMETRY = join(HERE, '../../packages/content/src/board/geometry.json');
const BOARD_RULES = join(HERE, '../../packages/content/src/rules/board.json');

/** The ways in, top to bottom (ruled 22 December 2026). */
export const LANE_ORDER = ['nose', 'gut', 'contact', 'blood', 'wound', 'bite'] as const;
/** The organs, top to bottom as in the body; the tissues that are everywhere come last. */
export const ORGAN_ORDER = [
  'brain',
  'eyes',
  'ears',
  'mouth',
  'throat',
  'lungs',
  'heart',
  'liver',
  'spleen',
  'gut',
  'kidneys',
  'tract',
  'marrow',
  'bones',
  'muscles',
  'skin',
] as const;

/**
 * The radii. The ways in are today's, measured from today's geometry. The branches are further
 * out: at 11.25 degrees apart, two branches' steps at radius r are r / 5.1 units apart, and a
 * piece drawn at the full board's size is about 28 across, so the innermost step is at 150.
 */
const R = {
  laneStep: [75, 112.25, 149.5, 186.75, 224],
  /** The blood's three steps: the first, middle and last of the others. */
  laneStep3: [75, 149.5, 224],
  entry: 242,
  organ: 258,
  chip: 296,
  /** A branch's steps, from the organ in: three steps, or the first two of them for two. */
  branch3: [222, 186, 150],
  branch2: [222, 186],
};
/** The ways in, 30 degrees apart round the left (today's board). */
const LANE_FIRST = -105;
const LANE_GAP = -30;

interface Pt {
  x: number;
  y: number;
}
const round = (n: number): number => Math.round(n * 10) / 10;

export function fullLayout(
  hub: Pt,
  branchLen: Record<string, number>,
  routeLen: Record<string, number>,
) {
  const at = (deg: number, r: number): Pt => {
    const t = (deg * Math.PI) / 180;
    return { x: round(hub.x + r * Math.cos(t)), y: round(hub.y + r * Math.sin(t)) };
  };
  const gap = 180 / ORGAN_ORDER.length;
  const organAngle = (i: number): number => -90 + gap / 2 + gap * i;
  const ORGAN_POS: Record<string, Pt> = {};
  const CHIP_POS: Record<string, Pt> = {};
  const BRANCH: Record<string, Record<string, Pt>> = {};
  ORGAN_ORDER.forEach((o, i) => {
    const a = organAngle(i);
    ORGAN_POS[o] = at(a, R.organ);
    CHIP_POS[o] = at(a, R.chip);
    const n = branchLen[o];
    const radii = n === 2 ? R.branch2 : n === 3 ? R.branch3 : null;
    if (!radii) throw new Error(`no radii for a branch of ${String(n)} steps (${o})`);
    BRANCH[o] = Object.fromEntries(radii.map((r, k) => [String(k + 1), at(a, r)]));
  });
  const ROUTE: Record<string, Record<string, Pt>> = {};
  const ENTRY: Record<string, Pt & { t: string }> = {};
  LANE_ORDER.forEach((l, i) => {
    const a = LANE_FIRST + LANE_GAP * i;
    const n = routeLen[l];
    const radii = n === 5 ? R.laneStep : n === 3 ? R.laneStep3 : null;
    if (!radii) throw new Error(`no radii for a way in of ${String(n)} steps (${l})`);
    ROUTE[l] = Object.fromEntries(radii.map((r, k) => [String(k + 1), at(a, r)]));
    ENTRY[l] = { ...at(a, R.entry), t: l.charAt(0).toUpperCase() + l.slice(1) };
  });
  return { ORGAN_POS, CHIP_POS, BRANCH, ROUTE, ENTRY };
}

function main(): void {
  const geo = JSON.parse(readFileSync(GEOMETRY, 'utf8')) as Record<string, unknown> & { HUB: Pt };
  const rules = JSON.parse(readFileSync(BOARD_RULES, 'utf8')) as {
    ORGANS: Record<string, { branch: number }>;
    ROUTES: Record<string, { len: number }>;
  };
  const missing = Object.keys(rules.ORGANS).filter(
    (o) => !(ORGAN_ORDER as readonly string[]).includes(o),
  );
  if (missing.length > 0)
    throw new Error(`the rules have organs this layout does not place: ${missing.join(', ')}`);
  const full = fullLayout(
    geo.HUB,
    Object.fromEntries(Object.entries(rules.ORGANS).map(([k, v]) => [k, v.branch])),
    Object.fromEntries(Object.entries(rules.ROUTES).map(([k, v]) => [k, v.len])),
  );
  if (process.argv.includes('--check')) {
    const same = JSON.stringify(geo['FULL']) === JSON.stringify(full);
    console.log(
      same
        ? 'geometry:full the FULL block is the ruled layout'
        : 'geometry:full THE FULL BLOCK IS NOT THE RULED LAYOUT',
    );
    process.exit(same ? 0 : 1);
  }
  writeFileSync(GEOMETRY, JSON.stringify({ ...geo, FULL: full }, null, 2) + '\n');
  console.log(`wrote the FULL block of ${GEOMETRY}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
