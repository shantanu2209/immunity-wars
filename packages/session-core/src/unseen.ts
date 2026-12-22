/**
 * WHAT CANNOT BE SEEN IS NOT SENT (queue Q28; ruled 22 December 2026, the full-body board).
 *
 * With the Eyes damaged a new infection arrives unseen: the engine marks it `unseen` and names it
 * once one of your cells stands where it is. Its disease is still in the engine's view, and a page
 * that holds a name holds it for anyone who looks. So everything the session hands a screen (the
 * view, the queries, the scoped answers, every frame of a burst) passes through here first, and an
 * unseen invader is handed out as the unknown pathogen: where it stands, how hurt it is, and
 * nothing of what it is. The card drawn for it loses its name too.
 *
 * The masked invader carries `novel: true`, which every screen already draws as the unknown piece
 * (Pathogen X's mask), with an empty `disease` and `type`. A game with no unseen invader, which is
 * every game without the Eyes, is returned as it was given, the same object, so nothing about
 * today's game changes.
 */

type Raw = Record<string, unknown>;

/**
 * What the log calls a disease nobody can yet tell (queue Q28), in the engine's English, for the
 * screens to render in the player's language as they render the disease names.
 */
export const UNSEEN_NAME = 'Unknown pathogen';

/** The ids of every invader the engine has marked unseen, wherever one stands in `x`. */
function unseenIds(x: unknown, into: Set<string>): Set<string> {
  if (Array.isArray(x)) for (const v of x) unseenIds(v, into);
  else if (x !== null && typeof x === 'object') {
    const o = x as Raw;
    if (o['unseen'] === true && typeof o['id'] === 'string') into.add(o['id']);
    for (const v of Object.values(o)) unseenIds(v, into);
  }
  return into;
}

/** What an unseen invader is handed out as: where it is and how hurt, and not what it is. */
const KEEP = [
  'id',
  'zone',
  'lane',
  'organ',
  'step',
  'hp',
  'maxhp',
  'inNode',
  'mother',
  'unseen',
  'unknown',
];

function masked(o: Raw): Raw {
  const out: Raw = {};
  for (const k of KEEP) if (k in o) out[k] = o[k];
  out['disease'] = '';
  out['type'] = '';
  out['novel'] = true;
  return out;
}

/** The diseases of unseen invaders that no seen invader shares: their names leave nowhere. */
function hiddenNames(x: unknown, ids: ReadonlySet<string>): Set<string> {
  const hidden = new Set<string>();
  const shown = new Set<string>();
  const visit = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v !== null && typeof v === 'object') {
      const o = v as Raw;
      if (typeof o['id'] === 'string' && typeof o['disease'] === 'string' && o['disease'] !== '')
        (ids.has(o['id']) ? hidden : shown).add(o['disease']);
      Object.values(o).forEach(visit);
    }
  };
  visit(x);
  for (const d of shown) hidden.delete(d);
  return hidden;
}

/** A log line with every hidden disease's name said as the unknown pathogen. */
function maskLine(msg: string, names: ReadonlySet<string>): string {
  let out = msg;
  for (const n of names) {
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(?<![A-Za-z])${esc}(?![A-Za-z])`, 'g'), UNSEEN_NAME);
  }
  return out;
}

function walk(x: unknown, ids: ReadonlySet<string>, names: ReadonlySet<string>): unknown {
  if (Array.isArray(x)) return x.map((v) => walk(v, ids, names));
  if (x === null || typeof x !== 'object') return x;
  const o = x as Raw;
  // A line of the log: `{ t, msg, kind }`.
  if (typeof o['msg'] === 'string' && 't' in o && names.size > 0)
    return { ...o, msg: maskLine(o['msg'], names) };
  // An invader the engine marked unseen, wherever it is listed (the view, a query's targets).
  if (typeof o['id'] === 'string' && ids.has(o['id']) && 'disease' in o) return masked(o);
  // The card drawn for an unseen arrival carries `unseen` and its disease as `dz`.
  if (o['unseen'] === true && typeof o['dz'] === 'string')
    return {
      unseen: true,
      novel: true,
      dz: '',
      type: '',
      ...(o['unknown'] === true ? { unknown: true } : {}),
    };
  const out: Raw = {};
  for (const [k, v] of Object.entries(o)) out[k] = walk(v, ids, names);
  // A view's `seen` holds a disease met only unseen as `false` (queue Q28). Its name is the key,
  // so the key does not leave either. Nothing reads a `false` there.
  if ('invaders' in o && o['seen'] !== null && typeof o['seen'] === 'object') {
    const seen: Raw = {};
    for (const [k, v] of Object.entries(o['seen'] as Raw)) if (v !== false) seen[k] = v;
    out['seen'] = seen;
  }
  return out;
}

/**
 * `x` with every unseen invader handed out as the unknown pathogen. Pass the game's own state as
 * `from` when `x` (queries, scoped answers) does not itself carry the invaders' `unseen` marks.
 */
export function hideUnseen<T>(x: T, from: unknown = x): T {
  if (!hasUnseen(from) && !hasUnseen(x)) return x;
  const ids = unseenIds(x, unseenIds(from, new Set()));
  const names = hiddenNames(from, ids);
  for (const n of hiddenNames(x, ids)) names.add(n);
  return walk(x, ids, names) as T;
}

/** Whether anything in `x` is marked unseen: an invader, or the card drawn for one. */
function hasUnseen(x: unknown): boolean {
  if (Array.isArray(x)) return x.some(hasUnseen);
  if (x === null || typeof x !== 'object') return false;
  const o = x as Raw;
  if (o['unseen'] === true) return true;
  if ('invaders' in o && o['seen'] !== null && typeof o['seen'] === 'object')
    if (Object.values(o['seen'] as Raw).includes(false)) return true;
  return Object.values(o).some(hasUnseen);
}
