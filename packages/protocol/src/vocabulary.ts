/**
 * THE WORDS BOTH SIDES SHARE: the versions, the seats, and the reasons a room can refuse.
 *
 * They live here, in the package both client and relay depend on, so neither owns a copy.
 */
import { RULES_VERSION } from '@immunity-wars/content';

/**
 * THE WIRE FORMAT'S VERSION. Bumped whenever a message changes shape in a way an old peer could
 * misread. A mismatch is REFUSED, never negotiated: Gate A requires that an old client "can never
 * desynchronise a newer room", and the only way a peer that cannot read a message can be kept from
 * acting on a misreading is not to let it in.
 */
export const PROTOCOL_VERSION = 5;

/*
 * VERSION HISTORY, because a bump with no record teaches nobody what changed.
 *
 *   1  P3.2 (21 September 2026): the first wire format.
 *   2  P3.4 (24 September 2026): a view carries `queries` and every scoped answer (the relay
 *      computes what LocalSession computes, docs/for-P3.md §4), an action carries an `id`, and
 *      the relay answers each action with a `result` for that id alone. A `create` message
 *      asks the relay for a new room, whose code the relay mints, and `join` is refused for a
 *      code the relay does not hold. No v1 peer ever ran
 *      against a relay; the bump is made anyway, because the rule is about shape, not audience.
 *   3  (25 September 2026, after the first game on the live server): the table's fixed messages.
 *      A member sends `say` with a message's id, and the relay tells everyone `said`, with who.
 *      A v2 relay would have closed a `say` as malformed, and a v2 client a `said`. Adding a
 *      message later does NOT bump the version: the id's shape is the protocol's, the list of ids
 *      is the room's, and a client that does not know an id shows nothing for it.
 *   4  (26 September 2026, after the P3.6 session): the lobby's rules. Two refusals are new, so
 *      the list a client checks a refusal against has changed: `roomFull` (a room holds at most
 *      `MAX_MEMBERS`) and `someoneUnseated` (every connected player but the captain holds a piece
 *      before the game starts). A v3 client would read either as malformed.
 *      And undo, played together (ruled 27 September 2026): a view carries `undo`, whose moves an
 *      undo would take back and how many, and `undoIsSinglePlayer` gives way to `nothingToUndo`.
 *   5  (30 September 2026): another game in the same room (ruled 25 September, confirmed 30
 *      September). The captain sends `rematch` once a game has ended, and the room goes back to its
 *      lobby with the same members and their seats. A v4 relay would close a `rematch` as malformed,
 *      and a v4 client would never see its room come back.
 */

/**
 * HOW MANY A ROOM HOLDS (ruled 26 September 2026): one piece each for the fourteen, and a captain
 * who holds none. Until then there was no limit at all, so a code shared widely could fill a room
 * without end. A rejoin by a member is never refused by it: only a newcomer is counted in.
 */
export const MAX_MEMBERS = 15;

/**
 * HOW MANY A FULL-BODY ROOM HOLDS (ruled 22 December 2026, docs/LOOK_PLAN.md section 84): "we raise
 * the limit to 23 and allow multiplayer". One person for each of its twenty-three pieces, the seven
 * cells and a resident for each of the sixteen organs. A room playing today's game holds fifteen.
 */
export const MAX_MEMBERS_FULL = 23;

/**
 * THE RULES' VERSION, from the content pack (`packages/content/src/rules/pack.json`). Carried on
 * every message because a client rendering a view with a different pack would show the relay's game
 * through its own tables — a disease name, an organ's integrity — and be wrong without knowing it.
 *
 * **Compared for exact equality.** A patch release of the pack might change only text, and a looser
 * rule could say so, but "might" is the wrong word to build a desynchronisation guard on.
 */
export { RULES_VERSION };

/** The fourteen seats, as the engine keys them: seven cells and seven organ residents. */
export const CELL_SEATS = [
  'macrophage',
  'neutrophil',
  'bcell',
  'tcell',
  'helper',
  'nk',
  'eosinophil',
] as const;

export const ORGAN_SEATS = [
  'res_heart',
  'res_lungs',
  'res_liver',
  'res_brain',
  'res_spleen',
  'res_kidneys',
  'res_marrow',
] as const;

/**
 * THE RESIDENTS OF THE ORGANS A PACK ADDS (section 84), in the tables' order. A room offers them
 * only when it was made for a mode that plays those organs, so a room for today's game, and every
 * client before them, sees exactly the fourteen.
 */
export const MORE_ORGAN_SEATS = [
  'res_skin',
  'res_gut',
  'res_tract',
  'res_eyes',
  'res_bones',
  'res_mouth',
  'res_ears',
  'res_muscles',
  'res_throat',
] as const;

/** Today's game's fourteen seats. */
export const STANDARD_SEATS = [...CELL_SEATS, ...ORGAN_SEATS] as const;

/** Every seat a room may offer: the fourteen, then the full body's nine more residents. */
export const SEATS = [...CELL_SEATS, ...ORGAN_SEATS, ...MORE_ORGAN_SEATS] as const;
export type Seat = (typeof SEATS)[number];

/** A resident's seat, from the organ the engine keys it by. */
export const residentSeat = (organ: string): string => `res_${organ}`;

/**
 * THE PIECE AN ACTION BELONGS TO WHEN THE ACTION ITSELF NAMES NONE (FINDINGS #94; ruled 30 September
 * 2026). The engine needs no `cell` for these, each can only ever be that piece's, so the room
 * cannot read whose it is from the message: antibodies are the B-Cell's, and the four attacks are
 * their own cell's. `strike`, `degranulate`, the moves and a resident's actions name their piece,
 * and are not here. Shared, so the room and the screens' action list cannot come to disagree.
 */
export const SEAT_OF_ACTION: Readonly<Record<string, Seat>> = {
  produce: 'bcell',
  tag: 'bcell',
  neutralise: 'bcell',
  engulf: 'macrophage',
  snipe: 'tcell',
  nkkill: 'nk',
  net: 'neutrophil',
};

/**
 * THE BODY'S ACTIONS, WHICH ARE THE CAPTAIN'S (ruled 26 September 2026 for the screens, 30 September
 * for the relay): the vaccine lab, the search for the clone, ordering and giving antivenom, and the
 * memory response. They belong to no piece. And a lymph node's own macrophage, which stands at its
 * node and is no player's piece (queue Q26; on the screens 22 December 2026): a game a room plays has
 * no nodes, so it is listed for when one does. And an outbreak's four choices for the town (queue Q50,
 * 23 December 2026): naming the germ, the lab, protecting the hospital and tracing contacts. A
 * scenario is played alone today, so they are listed for when one is played together.
 */
export const BODY_ACTIONS: ReadonlySet<string> = new Set([
  'clonalSelection',
  'vaccinate',
  'orderAntivenom',
  'antivenom',
  'memoryKill',
  'nodeengulf',
  'outbreakGuess',
  'outbreakLab',
  'outbreakProtect',
  'outbreakTrace',
]);

/**
 * THE ENGINE'S NAME FOR A MEMBER, from their public id (their join order). The room tells the
 * engine who holds what and who acts in these names, and the engine's view carries them back in
 * `players`, `captain`, `owner` and `apBudget`; a client reads its own budget with it (P3.7). Here,
 * so the room and the screens do not each keep a copy of the convention.
 */
export const pidOf = (id: number): string => `m${String(id)}`;

/**
 * THE TABLE'S FIXED MESSAGES (ruled 25 September 2026, after the first game on the live server:
 * "we need to figure out a set of fixed messages because all players will not be in the same room
 * and we need coordination"). There is no free-text chat in v1 (brief §4, ruling 3): a children's
 * app with typing in it brings moderation obligations. So what travels is one of these ids and
 * nothing else; each client words it from its own catalogue (`say.<id>`), the Hindi edition's
 * included.
 *
 * More are added here and in the catalogue. The protocol admits any id of this shape; the ROOM
 * admits only the ids on this list, and a client shows only the ids it has words for.
 */
export const SAY_MESSAGES = [
  'ready',
  'wait',
  'needAp',
  'spareAp',
  'onIt',
  'danger',
  'endTurn',
  'goodMove',
  'thanks',
] as const;
export type SayMessage = (typeof SAY_MESSAGES)[number];

/**
 * SIGNALS: what a player says ABOUT A GERM, by pointing at it (agreed 26 December 2026, docs/OVERHAUL.md). An
 * id from this list and the germ's own id, which the room checks is in the body; still nothing typed.
 */
export const SIGNALS = ['canCoat', 'canTake', 'help'] as const;
export type Signal = (typeof SIGNALS)[number];
/** The shape of a germ's id, as the engine makes it. */
export const GERM_ID = /^i[0-9]{1,7}$/;

/** The shape any message id has on the wire: a short word, never a sentence. */
export const SAY_ID = /^[a-z][A-Za-z0-9]{0,23}$/;

/**
 * WHY A ROOM SAID NO, as a code rather than a sentence.
 *
 * The UI renders every player-visible string through its catalogue (`CLAUDE.md`), and a Hindi
 * edition is a committed deliverable, so the relay never sends English. It sends one of these and
 * the client words it. The single exception is `engine`: when the ENGINE refuses an action, its own
 * error text is the detail, exactly as in single player, where the UI already renders engine text
 * through the engine catalogue.
 */
export const ERROR_CODES = [
  'notInRoom',
  'gameEnded',
  'lobbyClosed',
  'noSuchSeat',
  'seatTaken',
  'notCaptain',
  'seatHeldByPresent',
  'noSuchMember',
  'memberAway',
  'alreadyStarted',
  'nobodySeated',
  'notStarted',
  'notYourPiece',
  /** An action that is the ROOM's to send, never a player's: `handOverCaptaincy` (FINDINGS #78). */
  'roomOnly',
  /**
   * An undo from a player with no moves to take back (v4, ruled 27 September 2026): none since the
   * command phase began, a committing action since, or another player has acted since. Until v4 it
   * was `undoIsSinglePlayer`, refused in every room (FINDINGS #79): the engine's one undo stack is
   * the table's, so an undo could have unwound another player's move.
   */
  'nothingToUndo',
  /**
   * `join` named a code the relay does not hold: mistyped, or a room discarded after its grace
   * period, which Gate A requires cannot be rejoined (P3.4).
   */
  'noSuchRoom',
  /**
   * Sent to a peer on ANOTHER version just before the relay closes it (P3.4). That peer reads only
   * the header, which carries the relay's versions, and so can tell its player which side is out of
   * date; the body exists because every frame must be a valid message on the version that sends it.
   */
  'version',
  'engine',
  /** A `say` naming a message the room does not know: only the table's fixed messages travel. */
  'noSuchMessage',
  /** A newcomer to a room that already holds `MAX_MEMBERS` (v4). */
  'roomFull',
  /**
   * `start` while a connected player other than the captain holds no piece (v4, ruled 26 September
   * 2026). The detail names the first of them.
   */
  'someoneUnseated',
  /**
   * `start` naming a mode the room cannot play together (section 52): not in the content, not
   * offered to a table, or of a kind the room does not build yet. Only the standard game is built.
   */
  'noSuchMode',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
