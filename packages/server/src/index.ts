/**
 * @immunity-wars/server — the relay (Phase 3).
 *
 * `hub.ts` is the relay without a platform: rooms, connections, framing, routing. `node.ts` puts it
 * on a WebSocket server, which is what runs in production. A move to another platform would be a
 * second `node.ts`, not a second hub.
 */

export const PACKAGE_NAME = '@immunity-wars/server';

export {
  CLOSE,
  CODE_ALPHABET,
  Hub,
  LIMITS,
  mintCode,
  normalise,
  type Codec,
  type HubOptions,
  type Limits,
  type Link,
} from './hub.js';
export { Tally, Throttle, weekOf, type TallyOptions, type TotalsStore } from './counts.js';
export { COUNT_PATH, fileStore, listen, type Relay, type RelayOptions } from './node.js';
