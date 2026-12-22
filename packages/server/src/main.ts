/**
 * The relay's entry point: `pnpm --filter @immunity-wars/server relay` on the development machine,
 * and the bundled `relay.mjs` in production (`src/bundle.ts`).
 *
 * `PORT` (default 8787) and `HOST` (default 127.0.0.1, this machine only). To let a phone on the
 * same Wi-Fi reach a development relay, set `HOST=0.0.0.0` deliberately; a development relay should
 * not be reachable from a network by accident. `TRUST_PROXY=1` only in production, behind the TLS
 * front on the same machine (`RelayOptions.trustProxy` says why).
 *
 * THE USAGE COUNTS (docs/LOOK_PLAN.md §43) are on when `COUNTS_FILE` names the file their weekly
 * totals are kept in, which the production service does. `COUNTS=memory` keeps them in memory, for
 * a development relay. With neither, the relay keeps no counts and answers `/count` as it answers
 * any plain request.
 */
import { fileStore, listen } from './node.js';

const port = Number(process.env['PORT'] ?? 8787);
const host = process.env['HOST'] ?? '127.0.0.1';
const trustProxy = process.env['TRUST_PROXY'] === '1';
const countsFile = process.env['COUNTS_FILE'];
const counts =
  countsFile !== undefined && countsFile !== ''
    ? { store: fileStore(countsFile) }
    : process.env['COUNTS'] === 'memory'
      ? { store: null }
      : undefined;
// ROOMS FOR ANOTHER BODY (docs/LOOK_PLAN.md section 84): only on a relay started with
// OTHER_BODIES=1, which the public relay is not.
const otherBodies = process.env['OTHER_BODIES'] === '1';
const relay = await listen({
  port,
  host,
  trustProxy,
  ...(otherBodies ? { otherBodies } : {}),
  ...(counts ? { counts } : {}),
});
console.log(
  `relay listening on ws://${host}:${String(relay.port)}${otherBodies ? ', with rooms for another body' : ''}`,
);
if (relay.counts) console.log(`usage counts kept ${countsFile ? 'in a file' : 'in memory'}`);

// A service manager stops the relay with SIGTERM. Rooms live in memory, so stopping is the end of
// every game in progress: the deploy script does it only when no one is connected.
process.on('SIGTERM', () => {
  void relay.close().then(() => process.exit(0));
});
