/**
 * The school pilot's class service: `pnpm --filter @immunity-wars/server classes` on the development
 * machine, and the bundled `classes.mjs` on the private test build's server (`classes.ts` says what
 * it is). Never the relay's process.
 *
 * `PORT` (default 8790), `HOST` (default 127.0.0.1), `TRUST_PROXY=1` behind the TLS front.
 * `CLASSES_FILE` names the file the ended classes' final totals are kept in; without it they are kept
 * in memory and lost when the service stops.
 */
import { listenClasses } from './classes.js';
import { fileStore } from './node.js';

const port = Number(process.env['PORT'] ?? 8790);
const host = process.env['HOST'] ?? '127.0.0.1';
const trustProxy = process.env['TRUST_PROXY'] === '1';
const file = process.env['CLASSES_FILE'];
const server = await listenClasses({
  port,
  host,
  trustProxy,
  store: file !== undefined && file !== '' ? fileStore(file) : null,
});
console.log(`classes listening on http://${host}:${String(server.port)}`);
console.log(`ended classes kept ${file ? 'in a file' : 'in memory'}`);

process.on('SIGTERM', () => {
  void server.close().then(() => process.exit(0));
});
