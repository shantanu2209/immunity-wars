/**
 * OFFERED ACTIONS — the one place the UI decides what is legal, and it only READS the view.
 *
 * The standing rule (Shantanu, 4 September 2026): offer only legal targets from the view's
 * queries, so rejections are rare because illegal options are not offered. This module is the
 * whole of that rule in code. Nothing else in `packages/ui` decides whether an action may be
 * sent; components render what this returns and dispatch what it prepared.
 *
 * TWO SOURCES, designed at CP1 so CP4 does not rebuild it (COMMAND_SURFACE_PLAN §3.3):
 *   - `cell`: the selected cell's offers — its legal moves and the attacks its queries answer.
 *   - `body`: offers that belong to the body, not a cell, shown while NOTHING is selected —
 *     the memory response on a remembered pathogen, an antivenom dose on a venom (CP4). Empty
 *     until then; the code path exists and the shell renders it identically.
 *
 * TWO SHAPES:
 *   - `board`: positioned targets — a MOVE at a node, or an ATTACK on an invader. Several
 *     offers may point at one invader (the Eosinophil can strike OR degranulate); the shell
 *     acts directly when one offer is on the tapped pathogen and opens the sheet's precise
 *     rows when there are more.
 *   - `buttons`: offers with no position, or where the engine picks the target itself (`net`
 *     nets the whole swarm the Neutrophil stands on). `place: 'panel'` sends a button to a
 *     panel instead of the bar — `produce` lives on the antibody panel's family rows.
 *
 * `reason` is the always-answers rule's other half, held to CP1's standard: it names what the
 * cell CANNOT do here even when it can still move or produce — the test is whether the answer
 * helps, not whether an answer exists.
 *
 * Every offer carries the exact `params` the shell sends; a spanning test in the session suite
 * (`offered.test.ts`) replays recorded games and requires the engine to ACCEPT every offer
 * this module makes, with a deliberate over-offer as its negative control.
 */
import {
  ANTIVENOM_AP,
  ANTIVENOM_ORDER,
  CLONE_COST,
  DECK_MASTER,
  DEGRANULATE_AP,
  DEGRANULATE_DAMAGE,
  FAMILIES,
  LYMPH_GROUP,
  LYMPH_STEP,
  MEMORY_RESPONSE_AP_HARD,
  NEUTRALISE_TOXIN_AP,
  NK_HITS,
  NOVEL_ANTIGENS,
  ROUTES,
  ROUTE_KEYS,
  STRIKE_DAMAGE,
  VACCINE_COST,
} from '@immunity-wars/content';
import { residentSeat } from '@immunity-wars/protocol';
import type { SessionView, ViewState } from '@immunity-wars/session';

import type { Located } from '../board/Board';
import { t } from '../i18n';
import { engineText } from '../engineText';
import {
  diseaseDisplayName,
  familyDisplayName,
  residentDisplayName,
  routeDisplayName,
} from '../names';

export type OfferSource = 'cell' | 'body';

/** The deck's venoms, by name: data, read from content. The rule that they take no vaccine is the engine's. */
const VENOMS: ReadonlySet<string> = new Set(
  DECK_MASTER.filter((c) => c.type === 'venom').map((c) => c.dz),
);

/**
 * The repositioning actions — the session's undo MOVE_CLASS, seen from the offer side. The
 * reason line is about ATTACKS: a cell that can only move, recall or patrol still gets told
 * what it cannot do here, so these do not count as "something was offered".
 */
/**
 * The actions that reposition a piece. The play screen draws a button offer of one of these as a
 * move button beside the piece's rows; any other button offer is a row of its catalogue.
 *
 * `resrecall` WAS MISSING FROM THIS LIST from queue Q6 (30 September 2026) until 2 October: the
 * rule was built, offered and tested, the session counted it a move, and the play screen drew no
 * button for it, so no player could use it (docs/FINDINGS.md #113). It is held to the session's
 * own list of moves by `tests/session/src/moves-agree.test.ts`.
 */
export const MOVE_LIKE: ReadonlySet<string> = new Set([
  'move',
  'hop',
  'recall',
  'resmove',
  'resrecall',
]);

export interface BoardOffer {
  id: string;
  /**
   * `move` at a node; `hop` at the partner crossing of a lymph link (a move in every rule,
   * drawn in lymph blue because the board already teaches lymph in blue — ruling 3, CP3);
   * `attack` on an invader.
   */
  kind: 'move' | 'hop' | 'attack';
  action: string;
  /** The acting cell, or null for a body-level or RESIDENT offer. */
  cell: string | null;
  /** The acting resident's organ (CP3) — residents are keyed by organ, not by cell. */
  organ?: string;
  /** MOVE: where. */
  located?: Located;
  /** ATTACK: whom. */
  invaderId?: string;
  /** Localised, e.g. "Snipe Influenza". */
  label: string;
  /**
   * The label's two halves, for the dock's half-width slot, which sets them on two lines
   * (for-P2.7.md §14): the verb as the label has it ("Coat", not "Tag", on a worm), and whom.
   * Both are the same words the label is made of, so the slot and the label cannot disagree.
   */
  verb?: string;
  target?: string;
  /** Localised cost hint, e.g. "2 AP", or null when it costs the usual. */
  cost: string | null;
  /**
   * A localised detail the row carries beside its cost (ruled 6 September 2026: rows carry
   * odds where the number is content's — "hits on 3 or more"). Damage figures are NOT here:
   * strike and degranulate damage are engine literals, and a retyped copy could drift.
   */
  detail?: string | null;
  /** Exactly what `sendAction` receives. */
  params: Record<string, unknown>;
}

export interface ButtonOffer {
  id: string;
  action: string;
  cell: string | null;
  organ?: string;
  label: string;
  params: Record<string, unknown>;
  /** Where the shell shows it: the command bar (default) or a panel. */
  place?: 'bar' | 'panel';
  /** For panel buttons: which family row. */
  family?: string;
  /** For the body panel's vaccine rows: which disease. */
  disease?: string;
  /** For the body panel's AP choosers: how many AP this button invests (`vaccinate`, `orderAntivenom`). */
  amount?: number;
}

export interface Offered {
  source: OfferSource;
  board: BoardOffer[];
  buttons: ButtonOffer[];
  /** Set when a cell is selected and no ATTACK is offered — muted beside a move/produce hint. */
  reason: string | null;
  /**
   * An advisory about the selection that is neither a reason nor a rejection (6 September
   * 2026): the lymph shortcut withheld from a cell at the crossing because the lymphatics are
   * blocked. The strip's permanent chip for that state came out; this line is where it lives.
   */
  note?: string | null;
}

interface Invaderish {
  id?: unknown;
  disease?: unknown;
  type?: unknown;
  remembered?: unknown;
  novel?: unknown;
  unseen?: unknown;
}

const EMPTY_CELL: Offered = { source: 'cell', board: [], buttons: [], reason: null };

/**
 * WHO MAY MOVE WHAT, in a game played together (P3.7 piece B). The room holds the seats and refuses
 * an action on a piece its sender does not hold (`notYourPiece`), so a piece that is not this
 * player's is offered nothing: it can be selected and read, not moved (ruled 25 September 2026,
 * ruling 5).
 *
 * THE BODY'S ACTIONS ARE THE CAPTAIN'S (ruled 26 September 2026, after the P3.6 session): the
 * actions with no piece, in the Body drawer and as the memory response's and antivenom's rings on
 * the board, are offered only to the captain, and the Antibodies drawer only to the B-Cell's
 * player. Until then they were offered to every player (FINDINGS #94).
 *
 * Single player passes nothing and holds every seat and the body, so every call it makes is
 * unchanged.
 */
export interface SeatRule {
  /** Whether this player holds the seat. */
  mine: (seat: string) => boolean;
  /** The line that says who does, for a seat that is not this player's. */
  theirs: (seat: string) => string;
  /** Whether this player is offered the body's actions: always alone, the captain together. */
  body: boolean;
}

export const EVERY_SEAT: SeatRule = { mine: () => true, theirs: () => '', body: true };

/** Nothing the body offers, for a player who is not offered the body's actions. */
const NO_BODY: Offered = { source: 'body', board: [], buttons: [], reason: null };

/** The seat the selection is, or null when nothing is selected. */
const selectedSeat = (view: SessionView): string | null =>
  view.selection.cell ??
  (view.selection.resident !== null ? residentSeat(view.selection.resident) : null);

/** Another player's piece, selected: nothing offered, and the line saying whose it is. */
const theirPiece = (line: string): Offered => ({ ...EMPTY_CELL, note: line });

const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
interface Target {
  id: string;
  disease: string;
  type: string;
  /** Its hit points now, where the view carries them: what decides a wound from a kill. */
  hp: number | null;
}
const ids = (xs: unknown): Target[] =>
  Array.isArray(xs)
    ? (xs as (Invaderish & { hp?: unknown })[]).map((iv) => ({
        id: String(iv.id ?? ''),
        disease: String(iv.disease ?? ''),
        type: String(iv.type ?? ''),
        hp: typeof iv.hp === 'number' ? iv.hp : null,
      }))
    : [];

/**
 * THE VERB NAMED FOR ITS TARGET (ruled 6 September 2026): every action row uses the name a
 * player would use for what it does to THIS target, not the engine's internal verb. `engulf` on
 * a fungus or a parasite is "Chip" (the engine's log: "chipped the Candida — 1/2 left"), because
 * the Monocyte does not swallow those, it wounds them. The engine action and the params are
 * unchanged; only the word changes.
 *
 * `tag` IS "Coat" ON EVERYTHING IT CAN BE DONE TO (ruled 2 October 2026, queue Q14). Until then a
 * bacterium was "tagged" and a worm or a parasite "coated", after the engine's log. It is one
 * action on all three and one thing an antibody does, opsonisation: it binds to the surface, and
 * what differs is what a cell then does, which has its own word, Engulf or Strike. The printed
 * rulebook names the action Coat. So the catalogue's word for `tag` is Coat, and no case is needed.
 *
 * AND WHEN THE WOUND IS THE LAST ONE IT IS "Engulf" (2 October 2026, docs/FINDINGS.md #114): on
 * its last hit point the target dies, and the engine's own log says "engulfed". A parasite is
 * only ever offered on its last hit point, so for a parasite the word was always wrong: the row
 * said Chip and the Monocyte swallowed it. Found when the guided game's sentence, "now it can be
 * swallowed", stood beside a button that said Chip.
 */
function verbFor(action: string, type: string, hp: number | null): string {
  if (action === 'engulf' && (type === 'fungus' || type === 'parasite') && (hp === null || hp > 1))
    return t('action.chip');
  return t(`action.${action}`);
}

/** The full class name with its acronym in brackets (ruled 6 September 2026), or the key alone. */
export function familyLabel(family: string): string {
  const name = (FAMILIES as Record<string, { name?: unknown } | undefined>)[family]?.name;
  return typeof name === 'string' ? `${familyDisplayName(family)} (${family})` : family;
}

/** The engine's generic gate before any board action: AP left (the free-action slot went, Q2). */
function canAct(g: ViewState, _cell: string): boolean {
  return num(g['ap']) > 0;
}

function isSuppressed(g: ViewState, cell: string): boolean {
  const sup = g['suppress'] as Record<string, unknown> | undefined;
  return (cell === 'neutrophil' || cell === 'tcell') && num(sup?.[cell]) > 0;
}

function isSpent(g: ViewState, cell: string): boolean {
  const cells = g['cells'] as Record<string, { alive?: unknown }> | undefined;
  return cells?.[cell]?.alive === false;
}

/**
 * BODY-LEVEL OFFERS (CP4) — the five actions with no cell: the body spends or responds.
 *
 * Board targets exist while NOTHING is selected (the second source, designed at CP1): the
 * memory response on a remembered pathogen, an antivenom dose on a venom. The panel buttons
 * (`place: 'panel'`) belong to the body panel and are offered regardless of selection — the
 * panel is always visible, and ordering a vial should not require deselecting a cell first.
 *
 * AMOUNTS (COMMAND_SURFACE_PLAN §3.5): `vaccinate` and `orderAntivenom` take `ap`, 1..n. The
 * engine CLAMPS a larger amount to what is left, so "+2" at 1 AP would be accepted while
 * spending 1 — legal, but a mislabelled button. Each amount is offered only when the AP is
 * there and the progress still needs it, so the label is always exactly what will be spent.
 *
 * No reason line: the panel says why each row cannot act, in place.
 */
export function bodyOffers(view: SessionView): Offered {
  const g = view.game;
  const empty: Offered = { source: 'body', board: [], buttons: [], reason: null };
  if (String(g['phase']) !== 'command') return empty;
  const ap = num(g['ap']);
  const difficulty = String(g['difficulty']);
  const hard = difficulty === 'hard';
  const board: BoardOffer[] = [];
  const buttons: ButtonOffer[] = [];
  const invaders = (g['invaders'] as Invaderish[] | undefined) ?? [];
  const apLabel = (n: number): string => `${String(n)} ${t('commandBar.ap')}`;

  // THE MEMORY RESPONSE: free on Training and Normal, and on Hard the content's cost (queue Q7).
  const attackable = (view.queries.perInvader['attackable'] ?? []) as unknown[];
  if (!hard || ap >= MEMORY_RESPONSE_AP_HARD) {
    invaders.forEach((iv, i) => {
      if (iv.remembered !== true || attackable[i] !== true) return;
      const id = String(iv.id ?? '');
      board.push({
        id: `memoryKill:${id}`,
        kind: 'attack',
        action: 'memoryKill',
        cell: null,
        invaderId: id,
        label: `${t('action.memoryKill')} ${diseaseDisplayName(String(iv.disease ?? ''))}`,
        verb: t('action.memoryKill'),
        target: String(iv.disease ?? ''),
        cost: hard ? apLabel(MEMORY_RESPONSE_AP_HARD) : null,
        params: { action: 'memoryKill', invaderId: id },
      });
    });
  }

  // ANTIVENOM: a dose in stock, the content's cost, on a venom.
  const stock = num(g['antivenom']);
  if (stock > 0 && ap >= ANTIVENOM_AP) {
    for (const iv of ids(view.queries.state['antivenomTargets'])) {
      board.push({
        id: `antivenom:${iv.id}`,
        kind: 'attack',
        action: 'antivenom',
        cell: null,
        invaderId: iv.id,
        label: `${t('action.antivenom')} ${diseaseDisplayName(iv.disease)}`,
        verb: t('action.antivenom'),
        target: String(iv.disease),
        cost: apLabel(ANTIVENOM_AP),
        params: { action: 'antivenom', invaderId: iv.id },
      });
    }
  }

  // A LYMPH NODE'S OWN MACROPHAGE (queue Q26; drawn 22 December 2026): free, once a turn, on a
  // virus or a coated bacterium settled in its node. What it can eat is the engine's
  // `nodeEatable`, carried by the session; whether it has eaten is the view's own, as for a
  // resident. Only in a game that has the nodes, so no other game's rings change.
  const nodes = (g['nodes'] as Record<string, Record<string, unknown>> | undefined) ?? {};
  for (const [lane, q] of Object.entries(view.queries.nodes ?? {})) {
    if (nodes[lane]?.['ate'] === true) continue;
    for (const iv of ids(q.eatable)) {
      board.push({
        id: `nodeengulf:${lane}:${iv.id}`,
        kind: 'attack',
        action: 'nodeengulf',
        cell: null,
        invaderId: iv.id,
        label: `${t('action.nodeengulf')}: ${diseaseDisplayName(iv.disease)}`,
        verb: t('action.nodeengulf'),
        target: String(iv.disease),
        cost: null,
        params: { action: 'nodeengulf', lane, invaderId: iv.id },
      });
    }
  }

  // ORDER ANTIVENOM — invest 1 or 2 AP toward the next vial.
  const orderNeed = ANTIVENOM_ORDER - num(g['avOrder']);
  for (const amount of [1, 2]) {
    if (ap >= amount && orderNeed >= amount) {
      buttons.push({
        id: `orderAntivenom:${String(amount)}`,
        action: 'orderAntivenom',
        cell: null,
        label: t('body.invest', { n: amount }),
        params: { action: 'orderAntivenom', ap: amount },
        place: 'panel',
        amount,
      });
    }
  }

  // CLONAL SELECTION — only once an unknown antigen has been met, until the clone is found.
  if (g['novelSeen'] === true && g['cloneFound'] !== true && ap >= 1) {
    buttons.push({
      id: 'clonalSelection',
      action: 'clonalSelection',
      cell: null,
      label: t('action.clonalSelection'),
      params: { action: 'clonalSelection' },
      place: 'panel',
    });
  }

  // VACCINATE — not on Training (immunity comes from surviving); any seen, unremembered disease
  // but a venom, which has no vaccine (queue Q11: the engine refuses it, so the lab never offers it).
  if (difficulty !== 'training') {
    const seen = (g['seen'] as Record<string, unknown> | undefined) ?? {};
    const memory = (g['memory'] as Record<string, unknown> | undefined) ?? {};
    const vaccine = (g['vaccine'] as Record<string, unknown> | undefined) ?? {};
    for (const dz of Object.keys(seen)) {
      if (seen[dz] !== true || memory[dz] === true || VENOMS.has(dz)) continue;
      const need = VACCINE_COST - num(vaccine[dz]);
      for (const amount of [1, 2]) {
        if (ap >= amount && need >= amount) {
          buttons.push({
            id: `vaccinate:${dz}:${String(amount)}`,
            action: 'vaccinate',
            cell: null,
            label: t('body.invest', { n: amount }),
            params: { action: 'vaccinate', disease: dz, ap: amount },
            place: 'panel',
            disease: dz,
            amount,
          });
        }
      }
    }
  }

  return { source: 'body', board, buttons, reason: null };
}

/** A disease name as the player sees it — the novel antigen stays masked everywhere. */
export const diseaseLabel = (dz: string): string =>
  NOVEL_ANTIGENS.has(dz) ? t('inspect.unknown') : dz;

/** The clone search's cost, for the panel — content, read here so the panel stays dumb. */
export const CLONE_TARGET = CLONE_COST;

/** Which antibody families the B-cell may produce right now, with the reason it may not. */
export function producibleFamilies(view: SessionView): {
  family: string;
  ok: boolean;
  why: 'blocked' | 'full' | 'clone' | null;
}[] {
  const g = view.game;
  const ab = (g['ab'] as Record<string, unknown> | undefined) ?? {};
  const caps = (view.queries.perFamily['capFam'] ?? {}) as Record<string, unknown>;
  const invaders = (g['invaders'] as Invaderish[] | undefined) ?? [];
  const out: { family: string; ok: boolean; why: 'blocked' | 'full' | 'clone' | null }[] = [];
  for (const [family, p] of Object.entries(view.queries.production)) {
    let why: 'blocked' | 'full' | 'clone' | null = null;
    if (p.blocked) why = 'blocked';
    else if (num(ab[family]) >= num(caps[family])) why = 'full';
    else if (
      family === 'X' &&
      !(g['cloneFound'] === true && invaders.some((iv) => iv.novel === true && iv.unseen !== true))
    )
      why = 'clone';
    out.push({ family, ok: why === null, why });
  }
  return out;
}

/**
 * PRODUCTION WITHOUT SELECTING THE B-CELL (piece 5 of the play screen, docs/for-P2.7.md §19): the
 * Antibodies view makes antibodies directly. The rules never needed the B-Cell selected: the engine's
 * `produce` takes only the class. These are the same offers the B-Cell's selection used to open,
 * under the same conditions: the command phase, the B-Cell neither spent nor offline, and an Action
 * Point or a free B-Cell action to pay with.
 */
export function produceOffers(view: SessionView, seats: SeatRule = EVERY_SEAT): ButtonOffer[] {
  const g = view.game;
  if (String(g['phase']) !== 'command') return [];
  // Producing is the B-Cell's action (the room's seat check reads its `cell`), so it is offered
  // only to the player who holds the B-Cell.
  if (!seats.mine('bcell')) return [];
  if (isSpent(g, 'bcell') || isSuppressed(g, 'bcell') || !canAct(g, 'bcell')) return [];
  const out: ButtonOffer[] = [];
  for (const f of producibleFamilies(view)) {
    if (!f.ok) continue;
    out.push({
      id: `produce:${f.family}`,
      action: 'produce',
      cell: 'bcell',
      label: `${t('action.produce')} ${familyLabel(f.family)}`,
      params: { action: 'produce', family: f.family },
      place: 'panel',
      family: f.family,
    });
  }
  return out;
}

/**
 * THE ONE PRODUCE BUTTON (ruled 25 September 2026, after the first game on the live server): the
 * Antibodies view has one Produce, of a fixed size in a fixed place, for the class the player has
 * chosen. Its label was "Produce Intracellular bacterium (ICB)", which says the body makes the
 * bacterium; the class is named on its own line below instead.
 *
 * This answers, for the chosen class, either the offer to send (the same offer `produceOffers`
 * makes, never a second decision) or why there is none, in the order a player meets the reasons.
 * Exactly one of the two is ever set, so the button always answers.
 */
export function produceFor(
  view: SessionView,
  family: string | null,
  seats: SeatRule = EVERY_SEAT,
): { offer: ButtonOffer | null; reason: string | null } {
  const none = (reason: string): { offer: null; reason: string } => ({ offer: null, reason });
  if (family === null) return none(t('antibody.chooseFirst'));
  const offer = produceOffers(view, seats).find((o) => o.family === family);
  if (offer) return { offer, reason: null };
  const g = view.game;
  if (String(g['phase']) !== 'command') return none(t('selection.notCommand'));
  if (!seats.mine('bcell')) return none(`${t('antibody.onlyBcell')} ${seats.theirs('bcell')}`);
  if (isSpent(g, 'bcell')) return none(t('selection.spent'));
  if (isSuppressed(g, 'bcell')) return none(t('selection.offline'));
  if (!canAct(g, 'bcell')) return none(t('selection.noAp'));
  const why = producibleFamilies(view).find((f) => f.family === family)?.why ?? null;
  if (why === 'blocked') {
    // The chosen class's own reason when the view carries it (it is the selection's breakdown).
    const d = view.scoped.productionDetail as { blocked?: unknown } | null;
    return none(
      view.selection.family === family && typeof d?.blocked === 'string'
        ? engineText(d.blocked)
        : t('selection.productionBlocked'),
    );
  }
  if (why === 'full') return none(t('antibody.classFull'));
  if (why === 'clone') return none(t('antibody.needsClone'));
  return none(t('selection.nothing'));
}

export function offeredActions(view: SessionView, seats: SeatRule = EVERY_SEAT): Offered {
  const g = view.game;
  const cell = view.selection.cell;
  const resident = view.selection.resident;
  if (!cell && !resident) return seats.body ? bodyOffers(view) : NO_BODY;
  const seat = selectedSeat(view);
  if (seat !== null && !seats.mine(seat)) return theirPiece(seats.theirs(seat));
  if (String(g['phase']) !== 'command') return { ...EMPTY_CELL, reason: t('selection.notCommand') };
  if (resident) return residentOffers(view, resident);
  if (!cell) return seats.body ? bodyOffers(view) : NO_BODY;
  if (isSpent(g, cell)) return { ...EMPTY_CELL, reason: t('selection.spent') };
  if (isSuppressed(g, cell)) return { ...EMPTY_CELL, reason: t('selection.offline') };

  const board: BoardOffer[] = [];
  const buttons: ButtonOffer[] = [];
  const state = view.queries.state;
  const perCell = view.queries.perCell;
  const ap = num(g['ap']);
  const act = canAct(g, cell);

  // MOVES — selection-scoped, already computed for exactly this cell.
  if (act) {
    for (const d of (view.scoped.moveDestinations ?? []) as Located[]) {
      board.push({
        id: `move:${String(d.zone)}:${String(d.lane ?? d.organ ?? '')}:${String(d.step ?? '')}`,
        kind: 'move',
        action: 'move',
        cell,
        located: d,
        label: t('action.move'),
        cost: null,
        params: { action: 'move', cell, zone: d.zone, lane: d.lane, organ: d.organ, step: d.step },
      });
    }

    // REPOSITIONING BEYOND MOVE (CP3). Both are engine gates read off the view: the B-cell is
    // stationary for both; recall needs the cell off the hub; hop needs lymphatics on and
    // unblocked, and the cell standing AT the crossing of a route that has a lymph link.
    const cells = g['cells'] as Record<string, Record<string, unknown>> | undefined;
    const c = cells?.[cell];
    if (cell !== 'bcell' && c) {
      if (c['zone'] !== 'hub') {
        buttons.push({
          id: 'recall',
          action: 'recall',
          cell,
          label: t('action.recall'),
          params: { action: 'recall', cell },
        });
      }
      const flags = g['flags'] as Record<string, unknown> | undefined;
      const lane = typeof c['lane'] === 'string' ? c['lane'] : null;
      if (
        flags?.['lymph'] === true &&
        state['lymphBlocked'] !== true &&
        c['zone'] === 'route' &&
        c['step'] === LYMPH_STEP &&
        lane !== null
      ) {
        for (const partner of lymphPartners(lane)) {
          board.push({
            id: `hop:${partner}`,
            kind: 'hop',
            action: 'hop',
            cell,
            located: { zone: 'route', lane: partner, step: LYMPH_STEP },
            label: `${t('action.hop')} ${routeName(partner)}`,
            cost: null,
            // The lane is passed explicitly: the engine falls back to its first partner
            // otherwise, and a ring on the Gut must not land the cell on the Contact route.
            params: { action: 'hop', cell, lane: partner },
          });
        }
      }
    }
  }

  const attack = (
    action: string,
    targets: Target[],
    cost: string | null,
    detail: string | null = null,
  ): void => {
    for (const iv of targets) {
      board.push({
        id: `${action}:${iv.id}`,
        kind: 'attack',
        action,
        cell,
        invaderId: iv.id,
        label: `${verbFor(action, iv.type, iv.hp)} ${diseaseDisplayName(iv.disease)}`,
        verb: verbFor(action, iv.type, iv.hp),
        target: iv.disease,
        cost,
        detail,
        params: { action, cell, invaderId: iv.id },
      });
    }
  };

  if (act) {
    switch (cell) {
      case 'macrophage':
        attack('engulf', ids(state['macrophageEatable']), null);
        // The damage on the row (ruled 6 September 2026), content's now, so no copy (queue Q7).
        attack(
          'strike',
          ids(perCell['wormStrikeable']?.[cell]),
          null,
          t('actions.damage', { n: STRIKE_DAMAGE.macrophage }),
        );
        break;
      case 'neutrophil':
        if (ids(state['netTargets']).length > 0) {
          buttons.push({
            id: 'net',
            action: 'net',
            cell,
            label: t('action.net'),
            params: { action: 'net', cell },
          });
        }
        break;
      case 'tcell':
        attack('snipe', ids(state['snipeTargets']), null);
        break;
      case 'nk': {
        const flags = g['flags'] as Record<string, unknown> | undefined;
        // The odds on the row (ruled 6 September 2026): NK_HITS is content's, so no copy.
        if (flags?.['nkCell'] === true)
          attack('nkkill', ids(state['nkTargets']), null, t('actions.hitsOn', { n: NK_HITS }));
        break;
      }
      case 'eosinophil': {
        const targets = ids(perCell['wormStrikeable']?.[cell]);
        attack('strike', targets, null, t('actions.damage', { n: STRIKE_DAMAGE.eosinophil }));
        // Degranulate is gated on AP alone: the engine checks its cost before free actions.
        if (ap >= DEGRANULATE_AP)
          attack(
            'degranulate',
            targets,
            `${String(DEGRANULATE_AP)} ${t('commandBar.ap')}`,
            t('actions.damage', { n: DEGRANULATE_DAMAGE }),
          );
        break;
      }
      case 'bcell': {
        // ANTIBODIES act at a distance: the B-cell never moves, its store reaches any
        // attackable pathogen. canTag / canNeutralise already include the store check.
        const invaders = (g['invaders'] as Invaderish[] | undefined) ?? [];
        const canTag = (view.queries.perInvader['canTag'] ?? []) as unknown[];
        const canNeut = (view.queries.perInvader['canNeutralise'] ?? []) as unknown[];
        const memory = (g['memory'] as Record<string, unknown> | undefined) ?? {};
        invaders.forEach((iv, i) => {
          const target = {
            id: String(iv.id ?? ''),
            disease: String(iv.disease ?? ''),
            type: String(iv.type ?? ''),
            hp: null,
          };
          if (canTag[i] === true) attack('tag', [target], null);
          if (canNeut[i] === true) {
            const toxin = iv.type === 'toxin';
            const remembered = iv.remembered === true || memory[target.disease] === true;
            const cost = toxin ? NEUTRALISE_TOXIN_AP : 1;
            // The engine waives the AP cost for a remembered pathogen (memory response).
            if (remembered || ap >= cost) {
              attack(
                'neutralise',
                [target],
                toxin && !remembered ? `${cost} ${t('commandBar.ap')}` : null,
              );
            }
          }
        });
        for (const f of producibleFamilies(view)) {
          if (!f.ok) continue;
          buttons.push({
            id: `produce:${f.family}`,
            action: 'produce',
            cell,
            // The full class name with its acronym (ruled 6 September 2026): the Produce
            // button teaches "Enveloped virus (ENV)" at the point of use, not a legend.
            label: `${t('action.produce')} ${familyLabel(f.family)}`,
            params: { action: 'produce', family: f.family },
            place: 'panel',
            family: f.family,
          });
        }
        break;
      }
      default:
        break;
    }
  }

  // The reason names what the cell CANNOT do here even when it can still move or produce.
  // The shell shows it muted beside a hint and red when nothing at all is offered.
  const canAttack =
    board.some((o) => o.kind === 'attack') ||
    buttons.some((b) => b.place !== 'panel' && !MOVE_LIKE.has(b.action));
  // The lymph shortcut withheld at the crossing because the lymphatics are blocked — said
  // here, where the shortcut would have been offered, rather than as a permanent chip.
  const standing = (g['cells'] as Record<string, Record<string, unknown>> | undefined)?.[cell];
  const atCrossing =
    standing?.['zone'] === 'route' &&
    standing['step'] === LYMPH_STEP &&
    typeof standing['lane'] === 'string' &&
    lymphPartners(standing['lane']).length > 0;
  const note = atCrossing && state['lymphBlocked'] === true ? t('selection.lymphBlocked') : null;
  return {
    source: 'cell',
    board,
    buttons,
    reason: canAttack ? null : noActionReason(view, cell, act),
    note,
  };
}

/**
 * The routes a cell at the lymph crossing can slide to — the engine's `lymphPartners`,
 * re-derived here from the CONTENT tables alone (same group, not this lane, long enough to
 * have a crossing). `ui` may read content; it may not call the engine. The offered ⊆
 * accepted harness is what keeps the two derivations agreeing.
 */
export function lymphPartners(lane: string): string[] {
  const group = (LYMPH_GROUP as Record<string, string | null>)[lane];
  if (!group) return [];
  return (ROUTE_KEYS as readonly string[]).filter((l) => {
    const route = (ROUTES as Record<string, { len: number } | undefined>)[l];
    return (
      l !== lane &&
      (LYMPH_GROUP as Record<string, string | null>)[l] === group &&
      route !== undefined &&
      route.len >= LYMPH_STEP
    );
  });
}

const routeName = routeDisplayName;
void ROUTES;

/**
 * A RESIDENT MACROPHAGE'S OFFERS (CP3) — the one extension to the selection model. A resident
 * is keyed by its organ; it patrols its own branch one step at a time (`resmove`, 1 AP, a
 * move) and engulfs where it stands (`resengulf`, free, once per turn, a commit). Both gates
 * are read off the view, in the engine's order.
 *
 * Two rulings (Shantanu, 4 September 2026) shape this function:
 *   - `resengulf` is offered as ATTACK RINGS, one per eatable pathogen, because the engine
 *     honours a supplied `invaderId` and only falls back to the first — so the choice is real
 *     here in a way it is not for `net`, and the same action keeps one interaction shape
 *     whichever macrophage performs it.
 *   - An INFECTED resident may still patrol. The engine accepts `resmove` for it and refuses
 *     only `resengulf`; the legacy UI blocked both, which made it a second rules source. The
 *     parasite line shows muted beside the patrol rings.
 */
function residentOffers(view: SessionView, organ: string): Offered {
  const g = view.game;
  const residents = g['residents'] as Record<string, Record<string, unknown>> | undefined;
  const r = residents?.[organ];
  if (!r) return { ...EMPTY_CELL, reason: t('selection.nothing') };
  const name = residentDisplayName(organ);
  const flags = g['flags'] as Record<string, unknown> | undefined;
  const perOrgan = view.queries.perOrgan;
  const ap = num(g['ap']);
  const step = num(r['step']);
  const infected = r['infectedBy'] !== null && r['infectedBy'] !== undefined;
  const ate = r['ate'] === true;
  const canPatrol = flags?.['residentMove'] === true;
  const board: BoardOffer[] = [];

  // PATROL — residents never hold a free-action key, so the engine's gate is AP alone.
  if (canPatrol && ap > 0) {
    const L = num(perOrgan['branchLen']?.[organ]);
    for (const s of [step - 1, step + 1]) {
      if (s < 0 || s > L) continue;
      board.push({
        id: `resmove:${organ}:${String(s)}`,
        kind: 'move',
        action: 'resmove',
        cell: null,
        organ,
        located: { zone: 'branch', organ, step: s },
        label: t('action.patrol'),
        cost: null,
        params: { action: 'resmove', organ, step: s },
      });
    }
  }

  // ENGULF — free, so no AP gate; the engine refuses an infected or already-fed resident.
  if (!infected && !ate) {
    for (const iv of ids(perOrgan['residentEatable']?.[organ])) {
      board.push({
        id: `resengulf:${organ}:${iv.id}`,
        kind: 'attack',
        action: 'resengulf',
        cell: null,
        organ,
        invaderId: iv.id,
        label: `${t('action.engulf')} ${diseaseDisplayName(iv.disease)}`,
        verb: t('action.engulf'),
        target: String(iv.disease),
        cost: null,
        params: { action: 'resengulf', organ, invaderId: iv.id },
      });
    }
  }

  // RECALL (queue Q6, Kartik, 5 September 2026): back to the organ box in one move, for 1 AP. Not
  // while a parasite lives inside it, and not from the box itself, where the engine refuses it.
  const buttons: ButtonOffer[] = [];
  if (canPatrol && ap > 0 && step > 0 && !infected) {
    buttons.push({
      id: `resrecall:${organ}`,
      action: 'resrecall',
      cell: null,
      organ,
      label: t('action.resrecall'),
      params: { action: 'resrecall', organ },
    });
  }

  // THE REASON, in the engine's own gate order, then what stops the patrol. The step-0 line
  // is the one that earns its place: FINDINGS #5 measured that a resident at its organ can
  // never eat anything, and the bot never worked that out — so the interface says it.
  let reason: string | null = null;
  if (!board.some((o) => o.kind === 'attack')) {
    if (infected) reason = t('selection.residentInfected', { name });
    else if (ate) reason = t('selection.residentAte', { name });
    else if (!canPatrol) reason = t('selection.residentsCannotMove');
    else if (ap <= 0) reason = t('selection.noAp');
    else if (step === 0) reason = t('selection.residentAtOrgan', { name });
    else reason = t('selection.residentNothingHere', { name });
  }
  return { source: 'cell', board, buttons, reason };
}

/** Why no attack is offered — per-cell first, after the generic gates. */
function noActionReason(view: SessionView, cell: string, act: boolean): string {
  if (!act) return t('selection.noAp');
  switch (cell) {
    case 'neutrophil':
      return t('selection.notOnSwarm');
    case 'tcell':
      return t('selection.noHiddenInRange');
    case 'nk':
      return t('selection.noInfectedCellInRange');
    case 'eosinophil':
      return t('selection.nothingCoatedHere');
    case 'macrophage':
      return t('selection.nothingToEngulfHere');
    case 'helper': {
      // WHERE THE HELPER IS DESCRIBED is where HIV and priming are explained (ruled 6 September
      // 2026, HIV in the panel not the strip): HIV from the engine's own query; "not yet
      // primed" from the licensing inputs the view carries — the same reading the strip's
      // retired chip made, moved here rather than added.
      const g = view.game;
      if (view.queries.state['hivActive'] === true) return t('selection.helperHiv');
      const flags = (g['flags'] as Record<string, unknown> | undefined) ?? {};
      const licensed =
        flags['helperT'] === true && (flags['dendritic'] !== true || num(g['presentations']) > 0);
      if (!licensed) return t('selection.helperUnprimed');
      return t('selection.helperContact');
    }
    case 'bcell': {
      const fams = producibleFamilies(view);
      if (fams.length > 0 && fams.every((f) => f.why === 'blocked'))
        return t('selection.productionBlocked');
      if (fams.length > 0 && fams.every((f) => f.why === 'full')) return t('selection.storesFull');
      return t('selection.noMatchingAntibody');
    }
    default:
      return t('selection.nothing');
  }
}

/* ------------------------------------------------------------------------------------------ *
 * THE ACTION LIST (S25 item 1, ruled 4 September 2026: action buttons only; movement stays on
 * the board). A player must always know WHICH action they are performing: with two cells on a
 * node, tapping a pathogen performed something unnamed. So the selected piece's FULL set of
 * non-movement actions is always visible as rows — available rows name their target and cost
 * and send exactly the offer the ring would; unavailable rows are greyed and carry the reason
 * for that action. "Always answers", per action.
 * ------------------------------------------------------------------------------------------ */

/** The non-movement actions each piece can ever take — fixed, so a row exists even when greyed. */
export const ACTION_CATALOGUE: Readonly<Record<string, readonly string[]>> = {
  macrophage: ['engulf', 'strike'],
  neutrophil: ['net'],
  tcell: ['snipe'],
  nk: ['nkkill'],
  eosinophil: ['strike', 'degranulate'],
  helper: [],
  bcell: ['tag', 'neutralise', 'produce'],
  resident: ['resengulf'],
  body: ['memoryKill', 'antivenom', 'nodeengulf'],
};

/** Body actions that exist only in a game with a part of the body other games lack. */
export const BODY_ONLY_WITH: Readonly<Record<string, string>> = { nodeengulf: 'nodes' };

export interface ActionRow {
  /** `${action}` for a greyed row, `${action}:${target}` for an available one. */
  id: string;
  action: string;
  /** Localised: "Engulf Rotavirus" / "Engulf" (greyed). */
  label: string;
  /** The offer's verb and target, the two halves of `label`; null on a greyed row. */
  verb: string | null;
  target: string | null;
  cost: string | null;
  /** The offer's detail (odds), or null. */
  detail: string | null;
  available: boolean;
  /** For an available row: the offer it sends (board or button), by id. */
  offerId: string | null;
  /** For a greyed row: why, localised. */
  reason: string | null;
}

function actionReason(view: SessionView, piece: string, action: string, act: boolean): string {
  const g = view.game;
  const ap = num(g['ap']);
  if (piece !== 'body' && piece !== 'resident' && !act) return t('selection.noAp');
  switch (action) {
    case 'engulf':
      return t('selection.nothingToEngulfHere');
    case 'strike':
      return t('selection.nothingCoatedHere');
    case 'degranulate':
      return ap < 2 ? t('selection.needsAp', { n: 2 }) : t('selection.nothingCoatedHere');
    case 'net':
      return t('selection.notOnSwarm');
    case 'snipe':
      return t('selection.noHiddenInRange');
    case 'nkkill': {
      const flags = g['flags'] as Record<string, unknown> | undefined;
      return flags?.['nkCell'] === true
        ? t('selection.noInfectedCellInRange')
        : t('selection.nkNotInScenario');
    }
    case 'tag':
      return t('selection.noAntibodyToTag');
    case 'neutralise':
      return t('selection.noAntibodyToNeutralise');
    case 'produce': {
      const fams = producibleFamilies(view);
      if (fams.length > 0 && fams.every((f) => f.why === 'blocked'))
        return t('selection.productionBlocked');
      return t('selection.storesFull');
    }
    case 'resengulf':
      return (
        residentOffers(view, piece === 'resident' ? (view.selection.resident ?? '') : '').reason ??
        t('selection.nothing')
      );
    case 'memoryKill':
      return t('selection.noMemoryTarget');
    case 'nodeengulf':
      return t('selection.noNodeTarget');
    case 'antivenom': {
      const stock = num(g['antivenom']);
      if (stock <= 0) return t('selection.noAntivenomStock');
      if (ap < 3) return t('selection.needsAp', { n: 3 });
      return t('selection.noVenom');
    }
    default:
      return t('selection.nothing');
  }
}

/**
 * The rows for what is selected (a cell, a resident, or the body when nothing is): every
 * catalogue action, available ones expanded per target from the offers, the rest greyed with
 * their reason. Movement is not here — it stays on the board, as ruled.
 */
export function actionRows(view: SessionView, seats: SeatRule = EVERY_SEAT): ActionRow[] {
  const g = view.game;
  const offered = offeredActions(view, seats);
  const seat = selectedSeat(view);
  const theirs = seat !== null && !seats.mine(seat) ? seats.theirs(seat) : null;
  const cell = view.selection.cell;
  const resident = view.selection.resident;
  const piece = cell ?? (resident ? 'resident' : 'body');
  const catalogue = ACTION_CATALOGUE[piece] ?? [];
  const inCommand = String(g['phase']) === 'command';
  const act = cell ? canAct(g, cell) : true;
  const rows: ActionRow[] = [];
  for (const action of catalogue) {
    // A body action of a part this game does not have (the lymph nodes as places) has no row.
    const needs = piece === 'body' ? BODY_ONLY_WITH[action] : undefined;
    if (needs !== undefined && g[needs] === undefined) continue;
    // Panel-homed offers (produce, the body panel's buttons) have their rows in their panel;
    // the list's rows are the board's actions, named.
    const offers = [
      ...offered.board.filter((o) => o.action === action),
      ...offered.buttons.filter((o) => o.action === action && o.place !== 'panel'),
    ];
    const inPanel = offered.buttons.some((o) => o.action === action && o.place === 'panel');
    if (offers.length > 0) {
      for (const o of offers) {
        rows.push({
          id: `${action}:${o.id}`,
          action,
          label: o.label,
          verb: 'verb' in o ? (o.verb ?? null) : null,
          target: 'target' in o ? (o.target ?? null) : null,
          cost: 'cost' in o ? (o.cost ?? null) : null,
          detail: 'detail' in o ? (o.detail ?? null) : null,
          available: true,
          offerId: o.id,
          reason: null,
        });
      }
      continue;
    }
    let reason: string;
    if (theirs !== null) reason = theirs;
    else if (inPanel) reason = t('commandBar.producePanel');
    else if (!inCommand) reason = t('selection.notCommand');
    else if (cell && isSpent(g, cell)) reason = t('selection.spent');
    else if (cell && isSuppressed(g, cell)) reason = t('selection.offline');
    else reason = actionReason(view, piece, action, act);
    rows.push({
      id: action,
      action,
      label: t(`action.${action}`),
      verb: null,
      target: null,
      cost: null,
      detail: null,
      available: false,
      offerId: null,
      reason,
    });
  }
  return rows;
}

/**
 * THE DOCK'S ROWS (docs/for-P2.7.md §12, ruling 2, 13 September 2026): the dock has two row slots
 * and one height, and the action list above could not hold them, because it has one row per
 * TARGET: a B-Cell on an idle board reached 16 rows and 950px.
 *
 * So the dock has one row per ACTION. With one target the row is that target's row, word for word,
 * and sends its offer, as the list did. With several it names the action and how many ("Neutralise:
 * 5 targets"), and the dock opens them as a list over the board. With none it is the greyed row and
 * its reason. The rows below are grouped, never re-decided: every available row `actionRows` makes
 * is a target of exactly one dock row, which `dock-rows.test.ts` holds on recorded states.
 *
 * `produce` is left out: it was greyed on every turn measured, because producing is the antibody
 * panel's. Without it no piece has more than two actions, which is what makes two slots enough.
 */
export const DOCK_OMITS: ReadonlySet<string> = new Set(['produce']);

/** The dock's row slots. A catalogue that outgrew them is caught by `dock-rows.test.ts`. */
export const DOCK_ROW_SLOTS = 2;

export interface DockRow {
  action: string;
  /** Localised: the one target's own label, "Neutralise: 5 targets", or the action's name. */
  label: string;
  /**
   * The slot's two lines (for-P2.7.md §14): the verb, and under it the target, "5 targets", or
   * nothing. Measured before building: in the button's font at 360 CSS px every action word and
   * every disease name alone fits the half-width slot's 150px, and a name with its cost or its
   * odds does not, so the cost rides line one and the NK's odds ride the message line.
   */
  verb: string;
  target: string | null;
  cost: string | null;
  detail: string | null;
  available: boolean;
  /** One target: the offer the row sends. Several or none: null. */
  offerId: string | null;
  /** Every available row this one stands for, in `actionRows` order. */
  targets: ActionRow[];
  /** A greyed row: why, localised. */
  reason: string | null;
}

export function dockRows(view: SessionView, seats: SeatRule = EVERY_SEAT): DockRow[] {
  const rows = actionRows(view, seats);
  const order: string[] = [];
  for (const r of rows) {
    if (!DOCK_OMITS.has(r.action) && !order.includes(r.action)) order.push(r.action);
  }
  return order.map((action): DockRow => {
    const mine = rows.filter((r) => r.action === action);
    const available = mine.filter((r) => r.available);
    const only = available[0];
    if (available.length === 1 && only) {
      return {
        action,
        label: only.label,
        verb: only.verb ?? only.label,
        target: only.target,
        cost: only.cost,
        detail: only.detail,
        available: true,
        offerId: only.offerId,
        targets: available,
        reason: null,
      };
    }
    if (available.length > 1) {
      return {
        action,
        label: t('dock.targets', { action: t(`action.${action}`), n: available.length }),
        verb: t(`action.${action}`),
        target: t('dock.targetCount', { n: available.length }),
        cost: null,
        detail: null,
        available: true,
        offerId: null,
        targets: available,
        reason: null,
      };
    }
    const first = mine[0];
    return {
      action,
      label: first?.label ?? t(`action.${action}`),
      verb: first?.label ?? t(`action.${action}`),
      target: null,
      cost: null,
      detail: null,
      available: false,
      offerId: null,
      targets: [],
      reason: first?.reason ?? null,
    };
  });
}
