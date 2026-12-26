/**
 * @immunity-wars/protocol — the messages client and relay exchange, and the only functions that
 * read them off the wire (docs/PHASE3_BRIEF.md §3, P3.2).
 *
 * Zod at the trust boundary, which a relay is the largest instance of this project has had: every
 * message is decoded here, the versions are checked before anything else, and every message is
 * written by `encode`, which stamps them. Depends on the content pack for `RULES_VERSION` and on
 * nothing that implements anything (`protocol-no-implementations`).
 */
export const PACKAGE_NAME = '@immunity-wars/protocol';

export {
  BODY_ACTIONS,
  CELL_SEATS,
  ERROR_CODES,
  MAX_MEMBERS,
  MAX_MEMBERS_FULL,
  MORE_ORGAN_SEATS,
  STANDARD_SEATS,
  ORGAN_SEATS,
  PROTOCOL_VERSION,
  RULES_VERSION,
  SEATS,
  SEAT_OF_ACTION,
  pidOf,
  residentSeat,
  SAY_ID,
  SAY_MESSAGES,
  SIGNALS,
  GERM_ID,
  type Signal,
  type SayMessage,
  type ErrorCode,
  type Seat,
} from './vocabulary.js';

export { CLIENT_FRAME_LIMIT, SERVER_FRAME_LIMIT, pack, unpack } from './frame.js';

export {
  RoomProjectionSchema,
  decodeClient,
  decodeServer,
  encode,
  type ClientMessage,
  type Decoded,
  type MalformedRefusal,
  type RoomProjection,
  type ServerMessage,
  type VersionRefusal,
} from './messages.js';

export {
  USAGE_BANDS,
  USAGE_BODY_LIMIT,
  USAGE_CHAPTERS,
  USAGE_ENDS,
  USAGE_KEYS,
  USAGE_LEVELS,
  USAGE_MODES,
  chapterKey,
  decodeUsage,
  decodeUsageTotals,
  encodeUsage,
  encodeUsageTotals,
  gameKey,
  isUsageKey,
  nthBand,
  nthKey,
  usageLevel,
  type UsageBand,
  type UsageEnd,
  type UsageKey,
  type UsageLevel,
  type UsageMode,
  type UsageTotals,
} from './usage.js';

export {
  CLASS_BODY_LIMIT,
  CLASS_CODE,
  CLASS_EVENTS,
  CLASS_KEPT_MS,
  CLASS_LIFETIME_MS,
  CLASS_PATH,
  ClassOpenedSchema,
  addClassEvent,
  decodeClassEvent,
  decodeClassOpened,
  decodeClassTotals,
  decodeKeptClasses,
  emptyClassTotals,
  encodeClassEvent,
  encodeKeptClasses,
  isClassEvent,
  type ClassEvent,
  type ClassOpened,
  type ClassTotals,
  type KeptClass,
} from './classroom.js';
