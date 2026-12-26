/**
 * THE PIPELINE'S NEGATIVE CONTROLS — every gate demonstrated to fail.
 *
 *   npx tsx tools/ci/selftest.ts          # all controls
 *   npx tsx tools/ci/selftest.ts lint     # one, by id
 *   npx tsx tools/ci/selftest.ts --inert  # only that every mutation still changes its file
 *
 * ============================================================================================
 * A CI PIPELINE THAT HAS NEVER GONE RED IS NOT KNOWN TO WORK.
 * ============================================================================================
 *
 * This project has found, ten times, that a check believed to be working was not. A CI pipeline is
 * the same kind of object and deserves the same treatment — except that "make it fail on purpose"
 * normally means pushing a broken commit, which leaves a red mark on the branch history forever
 * and tempts everyone to skip it.
 *
 * So each control here MUTATES A FILE IN THE WORKING TREE, runs one gate, requires it to fail
 * **with the right diagnostic**, and reverts. Nothing is committed and main never goes red.
 *
 * THE DIAGNOSTIC IS THE POINT, not the exit code. A gate that fails for the wrong reason has not
 * been demonstrated: `pnpm lint` exits non-zero if the config is broken, if a dependency is
 * missing, or if the file does not parse. Requiring the expected rule NAME in the output is what
 * separates "this gate caught my mutation" from "something went wrong".
 *
 * WHY NOT `git apply` PATCH FILES: a patch carries line context and rots the moment the
 * surrounding code moves, so the control quietly stops applying and the suite reports a
 * `did not apply` that everyone learns to ignore. A string replacement that must match exactly —
 * and is checked to have changed the file — cannot rot silently, PROVIDED the check runs: it rotted
 * for five days when only the full run made it (FINDINGS #100), so `--inert` now runs on every
 * `pnpm verify` and in CI.
 *
 * NOT EVERY CONTROL IS A FAILURE CONTROL. A rule expressed only as "forbid X" is half-specified:
 * a rule that forbade everything would satisfy every fail-control ever aimed at it. Controls
 * marked `mustPass` mutate in a PERMITTED edge and require the gate to stay green. The ui/app
 * boundary needed one, and needed it for a real reason rather than a tidy one — see the field's
 * own comment.
 *
 * Exit codes: 0 every gate behaved as specified · 1 one did not · 2 the run could not be made.
 */

import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { GateOutputCut, runGate } from './run-gate.js';
import { writeRetrying } from './write-retry.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');

/**
 * How many of a gate's last lines are printed when a control does not behave. Three is enough on
 * the PC, where the gate can be run again by hand. The nightly run sets more
 * (`SELFTEST_OUTPUT_LINES`, .github/workflows/selftest.yml): there the log is all there is.
 */
const TAIL = Math.max(3, Number(process.env['SELFTEST_OUTPUT_LINES'] ?? 3) || 3);

interface Control {
  readonly id: string;
  /** Why this gate exists at all — read by whoever sees this control go wrong. */
  readonly why: string;
  readonly file: string;
  /** Mutation. Must change the file; an inert control is worse than none. */
  readonly mutate: (text: string) => string;
  readonly gate: string;
  /**
   * A substring the failure output MUST contain — the rule name, not just "error".
   * Ignored when `mustPass` is set, because there is no failure output to search.
   */
  readonly expect: string;
  /**
   * Inverted control: the mutation is PERMITTED, and the gate must stay GREEN.
   *
   * Added at P2.1 for the ui/app boundary, and it is not symmetry for its own sake. A rule
   * expressed as "forbid X" is only half-specified: a rule that forbids everything satisfies
   * every fail-control ever pointed at it while making the permitted case unbuildable. That is
   * not hypothetical here — it was MEASURED during P2.1. `ui-app-no-unresolvable` reddens on an
   * import it cannot resolve, so before packages/ui declared its content dependency, the very
   * import docs/PHASE2_BRIEF.md v1.1 §3 calls legitimate came back red from the boundary gate.
   * A fail-only control set would have reported that rule as working perfectly.
   */
  readonly mustPass?: boolean;
}

const CONTROLS: readonly Control[] = [
  {
    id: 'typecheck',
    why: 'A type error anywhere in the workspace must stop the build.',
    file: 'packages/engine/src/index.ts',
    mutate: (t) => `${t}\nexport const _ctlTypeError: number = 'not a number';\n`,
    gate: 'pnpm typecheck',
    expect: 'TS2322',
  },
  {
    id: 'lint',
    why: '`!` is a lint error in engine — CLAUDE.md closes it as an escape hatch for noUncheckedIndexedAccess.',
    file: 'packages/engine/src/index.ts',
    mutate: (t) => `${t}\nexport function _ctlBang(xs: number[]): number {\n  return xs[0]!;\n}\n`,
    gate: 'pnpm lint',
    expect: 'no-non-null-assertion',
  },
  {
    id: 'boundaries-node',
    why: 'The engine must import no Node API. dependency-cruiser owns the import-graph half of the boundary.',
    file: 'packages/engine/src/index.ts',
    mutate: (t) => `import { readFileSync } from 'node:fs';\nvoid readFileSync;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'engine-no-node-builtins',
  },
  {
    id: 'boundaries-content',
    why: 'content must import nothing: the invariant is that content contains no logic.',
    file: 'packages/content/src/index.ts',
    mutate: (t) => `import { readFileSync } from 'node:fs';\nvoid readFileSync;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'content-no-node-builtins',
  },
  {
    id: 'boundaries-ui-engine',
    why: 'THE load-bearing half of seam 1: a UI written against applyAction is a fork nothing fails on until Phase 3 puts a network in that gap (docs/FINDINGS.md #39).',
    file: 'packages/ui/src/index.ts',
    // The relative reach across packages/. This is the spelling that RESOLVES, so it is the
    // one that reaches ui-app-no-engine; the bare specifier is the control below.
    mutate: (t) =>
      `import { applyAction } from '../../engine/src/index.js';\nvoid applyAction;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'ui-app-no-engine',
  },
  {
    id: 'boundaries-ui-engine-bare',
    why: 'MEASURED at P2.1: the package-specifier spelling does NOT reach ui-app-no-engine, because dependency-cruiser matches to.path against the RESOLVED path and an unresolved import has none. Without ui-app-no-unresolvable beside it, the more natural way to write the violation is the one that slips through.',
    file: 'packages/ui/src/index.ts',
    mutate: (t) => `import { applyAction } from '@immunity-wars/engine';\nvoid applyAction;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'ui-app-no-unresolvable',
  },
  {
    id: 'boundaries-ui-engine-tsx',
    why: 'P2.2 step 3: the first .tsx files entered packages/ui, and dependency-cruiser resolved only .js/.ts/.mjs/.cjs until the same change — a UI component was invisible to the exact gate built to watch the UI. This control proves the boundary fires INSIDE a .tsx file, so the extension list can never quietly regress.',
    file: 'packages/ui/src/board/Board.tsx',
    mutate: (t) =>
      `import { applyAction } from '../../../engine/src/index.js';\nvoid applyAction;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'ui-app-no-engine',
  },
  {
    id: 'boundaries-ui-content-permitted',
    why: 'The rule must permit what the brief says it permits. ui -> content is legitimate: content is validated data, not behaviour, which is exactly what content-stays-data and exports.test.ts jointly keep true. A boundary that also blocked this would be discovered by the first person to render an organ name.',
    file: 'packages/ui/src/index.ts',
    mutate: (t) => `import { ORGANS } from '@immunity-wars/content';\nvoid ORGANS;\n${t}`,
    gate: 'pnpm boundaries',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'turbo-test-hash',
    why: 'pnpm verify replayed a cached green over a red suite for thirteen days: with no ^test edge a test task hashes only its own package, so a change in a workspace dependency never invalidates it (docs/FINDINGS.md #51).',
    file: 'turbo.json',
    mutate: (t) => {
      const j = JSON.parse(t) as { tasks: Record<string, { dependsOn?: unknown }> };
      const test = j.tasks['test'];
      if (test) delete test.dependsOn;
      return `${JSON.stringify(j, null, 2)}
`;
    },
    gate: 'pnpm turbo:check',
    expect: 'TURBO TEST HASH BLIND',
  },
  {
    id: 'docs-phase-marker',
    why: 'CLAUDE.md said "Current phase: Phase 1" for the whole first session of Phase 2, and ROADMAP.md agreed with it. A stale phase marker is not wrong enough to notice, so it survives. ⚠️ THIS CONTROL WENT INERT ON 21 September 2026 (docs/FINDINGS.md #76): it looked for the literal "Phase 2", so the moment the marker moved to Phase 3 the mutation changed nothing and the harness said so — correctly, because an inert control is reported, not passed. It reads the number out of the file now, and its expectation no longer names a phase either.',
    file: 'CLAUDE.md',
    mutate: (t) =>
      t.replace(
        /\*\*Current phase: Phase (\d+)\*\*/,
        (_m, n: string) => `**Current phase: Phase ${String(Number(n) + 1)}**`,
      ),
    gate: 'pnpm docs:check',
    expect: 'but the spec it names is',
  },
  {
    id: 'docs-dead-link',
    why: 'A link to a document that was renamed or never written reads exactly like one that resolves.',
    file: 'docs/PHASE2_BRIEF.md',
    mutate: (t) => t.replace('](PHASE2_INPUTS.md)', '](PHASE2_INPUTS_RENAMED.md)'),
    gate: 'pnpm docs:check',
    expect: 'does not resolve',
  },
  {
    id: 'docs-bad-inline-path',
    why: 'CLAUDE.md named packages/content/board/geometry.json in its hard rules; it has always been packages/content/src/board/. A code span is not a markdown link, so the link check could never have seen it.',
    file: 'CLAUDE.md',
    mutate: (t) =>
      t.replace(
        '`packages/content/src/board/geometry.json`',
        '`packages/content/board/geometry.json`',
      ),
    gate: 'pnpm docs:check',
    expect: 'which does not exist',
  },
  {
    id: 'docs-ignored-inline-path',
    why: 'FINDINGS #69 cited a build file in a code span and this gate passed it, because a local build had put the file on disk: the build directory is gitignored, CI never runs this gate, and a checkout with no build fails it. A path that exists only as ignored output is not a repository path. The probe is a node_modules file because it exists wherever this selftest can run, and it sits behind a pnpm symlink, which git check-ignore cannot see through.',
    file: 'CLAUDE.md',
    mutate: (t) =>
      t.replace(
        '`packages/content/src/board/geometry.json`',
        '`packages/app/node_modules/react/package.json`',
      ),
    gate: 'pnpm docs:check',
    expect: 'exists only as gitignored output',
  },
  {
    id: 'docs-new-inline-path-permitted',
    why: 'The ignore rule must still permit a real repository file, including one written minutes ago and not yet added, because pnpm verify runs before git add. Measured when the rule was chosen: "not tracked by git" would have rejected exactly such a file, which is why the rule is "gitignored" instead.',
    file: 'CLAUDE.md',
    mutate: (t) =>
      t.replace(
        '`packages/content/src/board/geometry.json`',
        '`packages/app/src/serviceWorker.test.ts`',
      ),
    gate: 'pnpm docs:check',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'boundaries-room-node',
    why: "GATE B (docs/PHASE3_BRIEF.md §6): the room must be platform-free, or 'we can move to another platform later' is a hope rather than a property. A room that can read a file is a room that has a platform in it.",
    file: 'packages/room/src/room.ts',
    mutate: (t) => `import { readFileSync } from 'node:fs';\nvoid readFileSync;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'room-no-node-builtins',
  },
  {
    id: 'boundaries-room-engine-permitted',
    why: 'The other half: the room is the AUTHORITY, so it must be allowed to reach the engine exactly as session does. A rule that forbade everything downstream would satisfy the control above while making the room unbuildable.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      `import { resolveSpread } from '@immunity-wars/engine';\nvoid resolveSpread;\n${t}`,
    gate: 'pnpm boundaries',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'boundaries-room-downstream',
    why: 'room-no-downstream had no failure control from P3.1 to P3.4, which is how its missing trailing slash went unseen. The relative reach is the spelling that RESOLVES; the package specifier would be unresolvable from the room, the same hole ui-app-no-unresolvable closes for ui and app only, by ruling.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      `import { LocalSession } from '../../session/src/index.js';\nvoid LocalSession;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'room-no-downstream',
  },
  {
    id: 'boundaries-room-session-core-permitted',
    why: 'P3.4, FOUND BY THE FIRST REAL IMPORT: room-no-downstream matched ^packages/(...|session) with no trailing slash, so it also matched packages/session-core and refused the edge the ruling of 24 September 2026 requires, the room computing its views with the shared builder. No failure control could have said so.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      `import { scopeFrom } from '@immunity-wars/session-core';\nvoid scopeFrom;\n${t}`,
    gate: 'pnpm boundaries',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'boundaries-session-core-downstream',
    why: 'The shared builder must not reach what uses it, or it becomes one of two copies again. Every package downstream of session-core also imports it, so this mutation makes a cycle too; the diagnostic required is the boundary rule, not no-circular.',
    file: 'packages/session-core/src/build.ts',
    mutate: (t) => `import { createRoom } from '../../room/src/index.js';\nvoid createRoom;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'session-core-no-downstream',
  },
  {
    id: 'boundaries-session-core-engine-permitted',
    why: "The other half: the builder runs the engine's queries, so it must be allowed to reach the engine.",
    file: 'packages/session-core/src/build.ts',
    mutate: (t) =>
      `import { resolveSpread } from '@immunity-wars/engine';\nvoid resolveSpread;\n${t}`,
    gate: 'pnpm boundaries',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'boundaries-session-core-node',
    why: "GATE B through the room: the room runs session-core on every view, and room-no-node-builtins looks only at the room's own files.",
    file: 'packages/session-core/src/build.ts',
    mutate: (t) => `import { readFileSync } from 'node:fs';\nvoid readFileSync;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'session-core-no-node-builtins',
  },
  {
    id: 'boundaries-ui-session-core',
    why: "session-core is engine code for seam 1: it runs the engine's queries on a GameState. The UI gets its types through the session, which re-exports them.",
    file: 'packages/ui/src/index.ts',
    mutate: (t) =>
      `import { precompute } from '../../session-core/src/index.js';\nvoid precompute;\n${t}`,
    gate: 'pnpm boundaries',
    expect: 'ui-app-no-engine',
  },
  {
    id: 'room-away-seats',
    why: "Ruling 4 (20 September 2026): a disconnection keeps the member's seats. If dropping freed them, a flaky connection would cost someone their cell mid-game and the table would never be asked.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '        replace(room, msg.ref, (m) => ({ ...m, connected: false })),',
        '        replace(room, msg.ref, (m) => ({ ...m, connected: false, seats: [] })),',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'keeps an away member and their seats',
  },
  {
    id: 'room-captain-order',
    why: 'Succession must read JOIN ORDER, so two clients handed the same room name the same captain without exchanging a word. Sorting by nothing makes it depend on array order, which is a different thing that usually agrees — the worst kind of wrong.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '  const next = [...connected(room)].sort((a, b) => a.joinOrder - b.joinOrder)[0];',
        '  const next = [...connected(room)].reverse()[0];',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'passes to the next member in join order who is connected',
  },
  {
    id: 'room-seat-of-present-player',
    why: "The captain may hand on an AWAY member's seat. Letting them take a seat from someone sitting in it turns 'the table decides not to wait' into 'the captain overrules a player', which is not the ruling.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '      if (holder?.connected === true)',
        '      if (holder?.connected === false && false)',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'cannot take a seat from someone who is HERE',
  },
  {
    id: 'room-ownership',
    why: "Ownership is the room's business: without this check any member could move anyone's cell, and the engine would not stop them, because the engine is told the acting pid by the room.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '      if (seat !== null && !me.seats.includes(seat))',
        '      if (false && seat !== null && !me.seats.includes(seat))',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'is refused when the sender does not hold that seat',
  },
  {
    id: 'room-grace',
    why: 'The grace period is the difference between a family losing Wi-Fi for ninety seconds and losing a forty-minute game. A sweep that never discards leaks rooms; one that always discards destroys them.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace('  return now - room.emptySince >= graceMs ? null : room;', '  return room;'),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'discards it once the period is up',
  },
  {
    id: 'protocol-version-check',
    why: 'Gate A: a client on an old version "can never desynchronise a newer room". The only way a peer that cannot read a message is kept from acting on a misreading is to refuse it before its body is looked at.',
    file: 'packages/protocol/src/messages.ts',
    mutate: (t) =>
      t.replace(
        '  if (header.data.v !== PROTOCOL_VERSION || header.data.rules !== RULES_VERSION) {',
        '  if (false) {',
      ),
    gate: 'pnpm --filter @immunity-wars/protocol test',
    expect: 'refuses a peer on another protocol version',
  },
  {
    id: 'protocol-encode-stamps',
    why: 'Every message carries both versions because the ENCODER stamps them, not because every call site remembers to. An encoder that forgot would make every version check compare against nothing.',
    file: 'packages/protocol/src/messages.ts',
    mutate: (t) =>
      t.replace(
        '  JSON.stringify({ v: PROTOCOL_VERSION, rules: RULES_VERSION, ...message });',
        '  JSON.stringify({ ...message });',
      ),
    gate: 'pnpm --filter @immunity-wars/protocol test',
    expect: 'because the encoder stamps them',
  },
  {
    id: 'protocol-view-bytes',
    why: 'MEASURED before the schema was written (docs/for-P3.md §2): z.object({}) is the natural spelling and it STRIPS every field, delivering an empty view and reporting success. Task C2 all over again, on the wire.',
    file: 'packages/protocol/src/messages.ts',
    mutate: (t) =>
      t.replace('const View = z.record(z.string(), z.unknown());', 'const View = z.object({});'),
    gate: 'pnpm --filter @immunity-wars/protocol test',
    expect: 'delivers a view byte for byte',
  },
  {
    id: 'protocol-view-bytes-real',
    why: 'The same mutation against REAL views from a game played through the room: the protocol suite may not import the engine, so this is where the measurement is kept as a test rather than as a number in a document.',
    file: 'packages/protocol/src/messages.ts',
    mutate: (t) =>
      t.replace('const View = z.record(z.string(), z.unknown());', 'const View = z.object({});'),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'delivers every real view byte for byte',
  },
  {
    id: 'room-no-ref-in-view',
    why: "FINDINGS #77: the engine projects captain, owner and apBudget keyed by player id into EVERY view. Given refs, as P3.1 gave it, every view broadcast every member's credential. The wire suite found it against real views on its first run. Re-aimed 30 September 2026 (FINDINGS #100): P3.7 moved the id into an imported pidOf and wrapped it in pidOfMember, and the old mutation had matched nothing since.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        'const pidOfMember = (m: Member): string => pidOf(m.joinOrder);',
        'const pidOfMember = (m: Member): string => m.ref;',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'never carries a ref, in any message, across a whole game',
  },
  {
    id: 'room-no-ref-in-projection',
    why: 'FINDINGS #77, the other door: P3.1 put each member\'s ref in the room projection itself, so any member could "rejoin" as any other and take their seats in one message.',
    file: 'packages/room/src/room.ts',
    mutate: (t) => t.replace('      id: m.joinOrder,', '      id: m.joinOrder,\n      ref: m.ref,'),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'never carries a ref, anywhere in anything it broadcasts',
  },
  {
    id: 'room-captain-reaches-engine',
    why: 'FINDINGS #78: the engine enforces its OWN copy of the captain. If the room stops telling it, a captain dropping mid-game stalls the table until they return — the stall ruling 4 exists to prevent.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      return { room: next, out: [broadcast(next), ...syncCaptain(next)] };\n    }\n\n    case 'leave':",
        "      return { room: next, out: [broadcast(next)] };\n    }\n\n    case 'leave':",
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'lets the new captain act after the old one drops mid-game',
  },
  {
    id: 'room-only-action',
    why: "handOverCaptaincy is the room's to send. A client that could send it could make themselves captain; the room refuses it from every client, independently of the engine's own check.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "const ROOM_ONLY: ReadonlySet<string> = new Set(['handOverCaptaincy']);",
        'const ROOM_ONLY: ReadonlySet<string> = new Set([]);',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'refuses the action from any client',
  },
  {
    id: 'ids-undo-snapshot-key',
    why: "FINDINGS #80: the id workaround read undo snapshots as 'invaders' while the engine writes 'inv', so an invader killed this phase, which an undo would bring back, could be handed the same id as a new arrival. The test takes its snapshot from the engine's own pushUndo, so a wrong key reads nothing and the counter falls short.",
    file: 'packages/session-core/src/ids.ts',
    mutate: (t) =>
      t.replace(
        '    for (const iv of snap.inv ?? []) seen(iv.id);',
        '    for (const iv of [] as { id?: unknown }[]) seen(iv.id);',
      ),
    gate: 'pnpm --filter @immunity-wars/session-core test',
    expect: "advances past an id that only the engine's own undo snapshot still holds",
  },
  {
    id: 'room-ids-across-rooms',
    why: "FINDINGS #56 on a relay: until queue Q5 the engine handed out invader ids from one counter per process, and a new game in ANY room reset it, so a game starting at one table made another hand one id to two pathogens. Re-aimed 30 September 2026, when Q5 made the counter the game's own and the room's workaround went: a counter shared again, and reset by any new game, must fail the room's two-rooms test. ON SEEDED DICE since 2 October 2026 (FINDINGS #122): on the page's own dice this control was measured to go unnoticed in 63 games of 1,000, and it came back red in a full self-test for that reason and no other.",
    file: 'packages/engine/src/primitives.ts',
    mutate: (t) =>
      t.replace(
        'export function uid(g: { idCounter: number }): string {\n  g.idCounter += 1;\n  return `i${g.idCounter}`;\n}',
        'let shared = 0;\nexport function uid(g: { idCounter: number }): string {\n  if (g.idCounter === 0) shared = 0;\n  g.idCounter += 1;\n  shared += 1;\n  return `i${shared}`;\n}',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'holds across two rooms interleaved in one process',
  },
  // WAS \`room-undo-refused\` (FINDINGS #79) until v4, when undo was ruled for games played together
  // (27 September 2026). The engine's undo stack is still the whole table's, so the two controls
  // below hold the room to the only undo that is safe on it.
  {
    id: 'room-undo-own-moves-only',
    why: "The engine's undo stack is the whole table's. An undo from anyone but the player whose moves are the last things done would take back someone else's moves.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '  if (!run || run.ref !== me.ref || !stackOf(game).includes(run.first))',
        '  if (!run || !stackOf(game).includes(run.first))',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: "refuses another player's undo",
  },
  {
    id: 'room-undo-ends-when-others-act',
    why: "A player's run of moves ends when anyone else acts. Carried on through another player's move, an undo would pop back through that move too.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace('          ? run !== null && run.ref === me.ref', '          ? run !== null'),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'refuses an undo once someone else has acted since',
  },
  {
    id: 'room-result-after-ending',
    why: "Found by the first run against the live relay (25 September 2026): the room's end came after an action's result, so a client whose promise had resolved still thought the game was on and acted into an ended room. The result must be the last thing an action causes.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '      out.push(answer(msg.ref, msg.id));\n      return { room: next, out };',
        '      out.splice(out.length - (over ? 1 : 0), 0, answer(msg.ref, msg.id));\n      return { room: next, out };',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'is answered last even when it ends the game',
  },
  {
    id: 'room-newcomer-refused',
    why: 'Ruled 25 September 2026 (brief review R2, FINDINGS #86): the engine fixes its players at the start, so a newcomer let in mid-game could be seated but never given Action Points or the captaincy, and could stall the table as #78 once did.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      if (room.phase === 'playing') return reject(room, msg.ref, 'lobbyClosed');\n",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'refuses a NEW member once the game has started',
  },
  {
    id: 'hub-refused-join-unbound',
    why: "FINDINGS #87: the hub bound a connection to its room before the room ruled on the join, and never unbound it on a refusal, so a refused joiner heard every broadcast of a room it was not in, its members' names included.",
    file: 'packages/server/src/hub.ts',
    mutate: (t) =>
      t.replace(
        '      if (this.rooms.get(code)?.members.some((m) => m.ref === msg.ref) !== true)\n        this.links.set(link, null);\n',
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'leaves the refused connection hearing nothing more from the room',
  },
  {
    id: 'relay-entry-close-reason',
    why: 'FINDINGS #88: the relay refuses a busy relay and a guesser of codes by closing with a reason and sending nothing, and RelayRoom dropped the reason, so a player told to wait would have read that the connection was lost.',
    file: 'packages/session/src/relay.ts',
    mutate: (t) =>
      t.replace(
        "this.fail(new RelayError('closed', code));",
        "this.fail(new RelayError('closed'));",
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'says WHY when the relay refuses by closing',
  },
  {
    id: 'relay-leave-sent-first',
    why: 'FINDINGS #88: leave() sends asynchronously, so an app that leaves and closes at once closed the connection first, and the player stayed in the room as away, holding the seats Leave says it gives back.',
    file: 'packages/session/src/relay.ts',
    mutate: (t) =>
      t.replace(
        "    this.send({ kind: 'leave' });\n    return this.outbound;",
        "    this.send({ kind: 'leave' });\n    return Promise.resolve();",
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'lets a player leave and close at once',
  },
  {
    id: 'together-keys-in-catalogue',
    why: 't() shows a missing key as the key itself, and nothing else notices until a player does. The way-in test reads every key the together screens and the lobby name out of their source; a misspelt one must redden it.',
    file: 'packages/ui/src/screens/LobbyScreen.tsx',
    mutate: (t) => t.replace("t('lobby.seats')", "t('lobby.seatz')"),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'are in the catalogue',
  },
  {
    id: 'table-offers-own-seats',
    why: "P3.7 piece B: the room refuses an action on a piece its sender does not hold, so a player must be offered only their own seats' actions. Without the seat rule every player is offered every piece, which the P3.7 spike measured.",
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) =>
      t.replace(
        '  if (seat !== null && !seats.mine(seat)) return theirPiece(seats.theirs(seat));\n',
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'every offer to either player, for every piece and for the body, the room accepts',
  },
  {
    id: 'table-offers-own-budget',
    why: "P3.7 piece B: in a game played together the view's ap is the table's total and each player spends their own budget, so a screen reading ap offers what a player cannot afford. seenBy puts the player's own budget there.",
    file: 'packages/ui/src/play/table.ts',
    mutate: (t) =>
      t.replace(
        "  if (g['multiplayer'] !== true || p.pid === null) return view;",
        '  return view;',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'every offer to either player, for every piece and for the body, the room accepts',
  },
  {
    id: 'table-draw-captain-only',
    why: "P3.7 piece B: the engine accepts a draw only from the captain, so only the captain's device may send it; before, whichever device reached the moment first sent it, and on the wrong timing the draw was refused.",
    file: 'packages/ui/src/play/autoDraw.ts',
    mutate: (t) =>
      t.replace(
        '  if (!m.mayDraw || m.playing || m.dialogPending || m.covered) return false;',
        '  if (m.playing || m.dialogPending || m.covered) return false;',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: "the draw is the captain's device's alone",
  },
  {
    id: 'rejoin-forgotten-after-a-day',
    why: "P3.7 piece C, ruling (a): the room's code and the player's self are kept on the device only while they can still be used. Read back forever, a self would stay on a child's phone long after its room was gone.",
    file: 'packages/app/src/rejoin.ts',
    mutate: (t) =>
      t.replace(
        '  return age >= 0 && age < REJOIN_TTL_MS ? r.data : null;',
        '  return age >= 0 ? r.data : null;',
      ),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'is offered for a day, and not a moment longer',
  },
  {
    id: 'table-away-pieces-waiting',
    why: "P3.7 piece C, Gate A: an away player's pieces cannot be moved until the captain hands them on, so they must be listed as waiting, where the captain's buttons are. Counting only pieces nobody holds hides exactly the ones a drop leaves behind.",
    file: 'packages/ui/src/play/table.ts',
    mutate: (t) =>
      t.replace(
        '      .filter((r) => r.holder === null || r.holder.away)',
        '      .filter((r) => r.holder === null)',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'lists every player with their pieces, and the pieces nobody can move',
  },
  {
    id: 'table-changes-said',
    why: 'P3.7 piece C, Gate A: who went away, who came back, who is captain now and who was handed which piece are said to everyone as they happen, so the table sees its own choices. Silenced, a drop is visible only to whoever goes looking.',
    file: 'packages/ui/src/play/table.ts',
    mutate: (t) => t.replace('  if (prev === null) return [];', '  return [];'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'says who went away and who came back',
  },
  {
    id: 'say-only-the-list',
    why: "The table's fixed messages (ruled 25 September 2026): no free-text chat in v1, so the room admits only the ids on its list. Without the check any id of the right shape would reach every screen in the room.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      if (!(SAY_MESSAGES as readonly string[]).includes(msg.message))\n        return reject(room, msg.ref, 'noSuchMessage');\n",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'are only the ones on the list',
  },
  {
    id: 'say-id-shape',
    why: "The table's fixed messages travel as a short id, never words (protocol v3). A message field that admitted any string would carry free text to the relay.",
    file: 'packages/protocol/src/messages.ts',
    mutate: (t) =>
      t.replace('const SayId = z.string().regex(SAY_ID);', 'const SayId = z.string();'),
    gate: 'pnpm --filter @immunity-wars/protocol test',
    expect: 'refuses a message that is not a short id',
  },
  {
    id: 'produce-for-offer',
    why: "The one Produce button (ruled 25 September 2026): for the chosen class it sends produceOffers' own offer, or says why not. Without the offer it would say no to a class the B-Cell can produce.",
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) => t.replace('  if (offer) return { offer, reason: null };\n', ''),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'always answers, and only ever with the offer produceOffers makes',
  },
  {
    id: 'step-guard',
    why: "FINDINGS #90: a double tap on the play screen's advance button did the next step too; alone, Command your cells tapped twice ended the turn with every point unspent, at gaps of 80 to 400 ms. The button ignores a tap within half a second of its step changing.",
    file: 'packages/ui/src/play/stepGuard.ts',
    mutate: (t) => t.replace('  now - changedAt >= STEP_GUARD_MS;', '  now - changedAt >= 0;'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'is ignored at every gap a double tap was measured to end the turn at',
  },
  {
    id: 'view-queue-own-tail',
    why: "FINDINGS #89: played together, the next turn's draw can arrive while this device still animates a spread. The renderer's burst-tail check compared the spread's last frame with whatever view came LAST, and failed on a correct game. Each spread must be checked against the view it ended in.",
    file: 'packages/ui/src/play/viewQueue.ts',
    mutate: (t) => t.replace('      this.closing = null;\n', ''),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: "the next turn's draw arriving mid-spread is not what the spread is checked against",
  },
  {
    id: 'view-queue-every-view',
    why: "FINDINGS #89: views that arrived during a spread were dropped but the latest, so the screen jumped from before the spread to the next draw and worked out that draw's arrivals against the state before the spread. Every view must be shown, in order.",
    file: 'packages/ui/src/play/viewQueue.ts',
    mutate: (t) =>
      t.replace(
        'return this.frames.length > 0 ? undefined : this.views.shift();',
        'return this.frames.length > 0 ? undefined : this.views.splice(0).at(-1);',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'a whole next turn and its spread before this one finishes',
  },
  {
    id: 'room-rejoin-view',
    why: 'Gate A: a player who drops and rejoins gets the game back. Without the board sent to them on arrival they see nothing until somebody acts, and a table waiting for them will not.',
    file: 'packages/room/src/room.ts',
    mutate: (t) => t.replace('            ...current(back, msg.ref),\n', ''),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'hands a rejoining member the board',
  },
  {
    id: 'frame-limit',
    why: 'A gzip frame inflates about a thousandfold, so a limit on the bytes received is no limit on the bytes decoded. The relay listens on the open internet, where anyone can open a socket without a code.',
    file: 'packages/protocol/src/frame.ts',
    mutate: (t) => t.replace('        if (length > limit) {', '        if (false) {'),
    gate: 'pnpm --filter @immunity-wars/protocol test',
    expect: 'refuses a frame that would unpack past its limit',
  },
  {
    id: 'hub-order',
    why: "Gate A: every client's view agrees after every action. Unpacking is asynchronous, so a relay that handled frames as they finished unpacking would apply a player's actions out of order; the test makes a later frame finish first.",
    file: 'packages/server/src/hub.ts',
    mutate: (t) => t.replace('    const run = this.work.then(task);', '    const run = task();'),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: "handles one link's frames in arrival order",
  },
  {
    id: 'hub-takeover',
    why: "A phone that loses its network often reconnects before the old socket is known to be dead. If the old socket's close were still bound to the member, it would mark as away a member who is sitting right there.",
    file: 'packages/server/src/hub.ts',
    mutate: (t) => t.replace('          this.links.set(other, null);\n', ''),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'takes over from the old one',
  },
  {
    id: 'hub-connection-limits',
    why: 'The relay is on the open internet, where anyone can open sockets without a code. Without a cap, one sender can hold every connection the server has.',
    file: 'packages/server/src/hub.ts',
    mutate: (t) =>
      t.replace(
        '    if (this.counted.size >= this.limits.total || held >= this.limits.perAddress) {',
        '    if (false) {',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'refuses a connection past the per-address limit',
  },
  {
    id: 'hub-message-rate',
    why: 'Judged on arrival, before a frame waits its turn: a flood that is let into the queue delays every other player on the relay.',
    file: 'packages/server/src/hub.ts',
    mutate: (t) => t.replace('      if (c.tokens < 1) {', '      if (false) {'),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'closes a connection that sends past its burst',
  },
  {
    id: 'hub-wrong-codes',
    why: 'Knowing a code is the only way into a room (ruling 2). Unslowed, a guesser tries codes as fast as the network allows.',
    file: 'packages/server/src/hub.ts',
    mutate: (t) =>
      t.replace(
        '        this.recentWrongCodes(address, now) >= this.limits.wrongCodes',
        '        this.recentWrongCodes(address, now) >= Number.POSITIVE_INFINITY',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'makes an address wait after too many wrong codes',
  },
  {
    id: 'hub-join-deadline',
    why: 'A connection that never joins a room holds a place under the limits for nothing; enough of them fill the relay without a single message sent.',
    file: 'packages/server/src/hub.ts',
    mutate: (t) =>
      t.replace(
        '        if (this.links.get(link) === null && now - c.openedAt >= this.limits.joinWithinMs)',
        '        if (false)',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'closes a connection that never joins a room in time',
  },
  {
    id: 'node-forwarded-for-from-front-only',
    why: 'The relay believes X-Forwarded-For only from the TLS front on its own machine. Believed from anyone, the header lets any sender choose the address the limits count them by.',
    file: 'packages/server/src/node.ts',
    mutate: (t) =>
      t.replace(
        '  if (!trustProxy || !LOOPBACK.has(peer)) return peer;',
        '  if (!trustProxy) return peer;',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'ignores the header from anyone who is not this machine',
  },
  {
    id: 'node-heartbeat',
    why: 'Gate A: a drop is visible to everyone. A phone that loses its signal sends nothing, so only a ping it fails to answer can show the table that it has gone.',
    file: 'packages/server/src/node.ts',
    mutate: (t) =>
      t.replace(
        '      if (answered.get(socket) === false) {\n        socket.terminate();\n        continue;\n      }',
        '      if (answered.get(socket) === false) {\n        continue;\n      }',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'the silent member is shown away',
  },
  {
    id: 'node-heartbeat-spares-who-answers',
    why: 'The other half of the heartbeat, which had no control until 2 October 2026 (FINDINGS #120): a phone that ANSWERS its pings stays. The test read the host’s presence from the host’s own picture of the room, which goes on saying "present" after the host has been ended, so a relay that ended everybody would have been reported as a silent member never shown away. With the answer to a ping no longer recorded, the test must FAIL saying a phone that answers was ended.',
    file: 'packages/server/src/node.ts',
    mutate: (t) =>
      t.replace(
        "    socket.on('pong', () => {\n      answered.set(socket, true);\n    });",
        "    socket.on('pong', () => undefined);",
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'THE RELAY ENDED A PHONE THAT ANSWERS',
  },
  {
    id: 'selftest-holds-a-long-gate',
    why: 'FINDINGS #125: the self-test judges a gate by words in its output, and kept one megabyte of it. A gate that printed more had its last words cut off, and a gate that passed was called failed. One control passed on the PC with 7% to spare and went red on GitHub’s runner, where the paths in a stack trace are longer. With the limit taken off the command again, the test of a three-megabyte gate must FAIL saying its output was cut.',
    file: 'tools/ci/run-gate.ts',
    mutate: (t) => t.replace('      maxBuffer: limit,\n', ''),
    gate: 'npx vitest run --root tools/ci',
    expect: 'ITS OUTPUT WAS CUT',
  },
  {
    id: 'shell-build-registers-no-worker',
    why: 'The Android shell (docs/LOOK_PLAN.md §26): every file is inside the app, so a service worker there would store a second copy of the game and look for newer builds on a server the app’s updates do not come from. With the app registering its worker in every build again, the test of the shell’s build must FAIL naming the script that registers one.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) => t.replace("if (import.meta.env.MODE !== 'android') {", 'if (true) {'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/shell-build.test.ts',
    expect: 'THE SHELL’S BUILD REGISTERS A SERVICE WORKER',
  },
  {
    id: 'save-carries-its-rules-version',
    why: 'Step 4 (docs/LOOK_PLAN.md section 28; seam 7): an app that updates must know which rules wrote a saved game it finds. With the stamp left off what the session writes, the save test must FAIL saying a save does not say which rules wrote it.',
    file: 'packages/session/src/local.ts',
    mutate: (t) => t.replace('rulesVersion: RULES_VERSION,', ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/save-version.test.ts',
    expect: 'A SAVE DOES NOT SAY WHICH RULES WROTE IT',
  },
  {
    id: 'save-from-a-newer-version-is-not-continued',
    why: 'Step 4: a game a newer version saved is not continued, since this engine does not know the rules it was played under and would save over it. With the refusal taken out, the save test must FAIL saying such a game was continued.',
    file: 'packages/session/src/local.ts',
    mutate: (t) =>
      t.replace('if (!canContinue(fit)) throw new SaveTooNew(save.rulesVersion);', 'void fit;'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/save-version.test.ts',
    expect: 'A GAME A NEWER VERSION SAVED WAS CONTINUED',
  },
  {
    id: 'title-says-a-save-it-cannot-continue',
    why: 'Step 4: a saved game that cannot be continued is said on the title, and Continue is not offered for it. With the title offering Continue for any save, its test must FAIL saying a save that cannot be continued is offered.',
    file: 'packages/ui/src/screens/TitleScreen.tsx',
    mutate: (t) =>
      t.replace(
        'const waiting = save !== null && save.blocked === undefined;',
        'const waiting = save !== null;',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/TitleScreen.test.ts',
    expect: 'A SAVE THAT CANNOT BE CONTINUED IS OFFERED',
  },
  {
    id: 'update-in-the-app-names-the-store',
    why: 'Step 4: the Android app is updated from Google Play, and its update button says so. With the button saying Update now in the app as on the web, its test must FAIL saying it does not name Google Play.',
    file: 'packages/ui/src/panels/UpdateNow.tsx',
    mutate: (t) => t.replace("? t('update.inStore')", "? t('together.updateNow')"),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/UpdateNow.test.ts',
    expect: 'DOES NOT SAY IT IS IN GOOGLE PLAY',
  },
  {
    id: 'android-store-link-is-the-apps-id',
    why: 'Step 4: the Android app sends a player to its Google Play page for an update. With the link naming another app, the shell test must FAIL saying the app has two ids, naming the link.',
    file: 'packages/app/src/storeLink.ts',
    mutate: (t) => t.replace('id=com.kartikchaudhary.immunitywars', 'id=com.example.other'),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'link to its Google Play page says com.example.other',
  },
  {
    id: 'turbo-store-link-read-hashed',
    why: 'FINDINGS #108 and #112, a third time: the shell test in packages/android reads the store link in packages/app, so it is declared in packages/android/turbo.json. With it taken out, the turbo guard must FAIL naming it.',
    file: 'packages/android/turbo.json',
    mutate: (t) => t.replace(', "$TURBO_ROOT$/packages/app/src/storeLink.ts"', ''),
    gate: 'pnpm turbo:check',
    expect: 'TURBO TEST HASH BLIND TO A FILE IT READS: @immunity-wars/android#test',
  },
  {
    id: 'android-id-is-one-id',
    why: 'The app’s id is ruled, is permanent once published, and is written in four files of the native project and in Capacitor’s config. With one of them saying something else, the shell’s test must FAIL saying the app has two ids.',
    file: 'packages/android/android/app/build.gradle',
    mutate: (t) =>
      t.replace(
        'applicationId "com.kartikchaudhary.immunitywars"',
        'applicationId "com.example.somethingelse"',
      ),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'THE APP HAS TWO IDS',
  },
  {
    id: 'android-keeps-no-backup',
    why: 'No accounts and no personal data is a hard rule. Left to itself Android copies an app’s data, here the saved game, into the Google account the phone is signed in to. With the backup allowed again, as Capacitor’s template has it, the shell’s test must FAIL saying so.',
    file: 'packages/android/android/app/src/main/AndroidManifest.xml',
    mutate: (t) => t.replace('android:allowBackup="false"', 'android:allowBackup="true"'),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'THE SHELL LETS ANDROID BACK THE SAVED GAME UP TO AN ACCOUNT',
  },
  {
    id: 'android-ground-is-the-kits-table',
    why: 'The window is the kit’s table while the app starts and behind the system’s bars, so that it opens dark and not with a white flash. The colour is written again in the native project, where the kit cannot be read. With that copy changed, the shell’s test must FAIL naming both colours.',
    file: 'packages/android/android/app/src/main/res/values/colors.xml',
    mutate: (t) =>
      t.replace('<color name="table">#0E2A30</color>', '<color name="table">#FFFFFF</color>'),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'THE SHELL’S GROUND IS NOT THE KIT’S TABLE',
  },
  {
    id: 'android-text-is-the-games-size',
    why: 'Ruled 2 October 2026: the Android app’s text is the size the game sets, not the phone’s. An Android web view scales every word by the phone’s own font size unless it is told 100; on the S25, set to 0.8, the app was a fifth smaller than the web version. With the native code no longer telling it, as a regenerated MainActivity would not, the shell’s test must FAIL saying the text is left to the phone.',
    file: 'packages/android/android/app/src/main/java/com/kartikchaudhary/immunitywars/MainActivity.java',
    mutate: (t) => t.replace('setTextZoom(100)', 'setTextZoom(120)'),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'THE SHELL LEAVES THE TEXT TO THE PHONE’S FONT SIZE',
  },
  {
    id: 'app-icons-in-the-worker',
    why: 'The web app’s icon (ruled 3 October 2026): the page names its icon and the iPhone’s home-screen icon, and the manifest lists three. An icon the worker does not store is a request that fails with no network, which is why the page named no icon until that day. With the icons left out of what the worker stores, the build test must FAIL naming the one it does not store.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) => t.replace(", 'icons/*.png'],", '],'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'THE WORKER DOES NOT STORE AN ICON',
  },
  {
    id: 'app-fonts-in-the-worker',
    why: 'The Hindi edition’s own face, Noto Sans Devanagari, is bundled by ruling of 25 November 2026 (LOOK_PLAN §34), so Hindi is drawn in one face on every phone and with no network. A font the worker does not store is text in whatever the phone has once the network is gone. With the fonts left out of what the worker stores, the build test must FAIL naming the one it does not store.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t
        .replace("'fonts/**/*', ", '')
        .replace('{js,css,html,webp,woff2,json,txt}', '{js,css,html,webp,json,txt}'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'THE WORKER DOES NOT STORE A FONT',
  },
  {
    id: 'card-counters-are-the-engines',
    why: 'FINDINGS #129: a new card said "[class] antibodies neutralise it" of every disease, which the engine does not allow for a bacterium, a worm, a fungus, venom or a hidden pathogen. Each kind now says what antibodies do to it, held to the engine. With the bacterium said to be neutralised, the engine test must FAIL saying the engine does not agree.',
    file: 'packages/ui/src/play/counters.ts',
    mutate: (t) => t.replace("  bacteria: 'coat',", "  bacteria: 'neutralise',"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/counters.test.ts',
    expect: 'A CARD SAYS WHAT ANTIBODIES DO AND THE ENGINE DOES NOT AGREE',
  },
  {
    id: 'card-counter-words-are-the-tables',
    why: 'FINDINGS #129: the table is held to the engine, and the words are held to the table. With the sentence for a bacterium saying neutralise, the test of the screens must FAIL naming the sentence.',
    file: 'packages/content/src/i18n/en/ui.json',
    mutate: (t) =>
      t.replace(
        '"{family} antibodies coat it, so your cells can swallow it"',
        '"{family} antibodies neutralise it"',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/counters.test.ts',
    expect: 'THE SENTENCE FOR BACTERIA DOES NOT SAY WHAT ITS ROW SAYS',
  },
  {
    id: 'privacy-page-in-the-worker',
    why: 'Ruled 3 October 2026: Google Play links to /privacy.html. A page the worker does not store it answers with the app, so a phone that had opened the game would be shown the title instead of the policy. With the privacy page left out of what the worker stores, the build test must FAIL saying so.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace('globIgnores: CLAY_NOT_YET,', "globIgnores: [...CLAY_NOT_YET, 'privacy.html'],"),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'THE WORKER DOES NOT STORE THE PRIVACY PAGE',
  },
  {
    id: 'android-no-key-in-the-repository',
    why: 'Ruled 3 October 2026: the upload key and its password come from the environment of whoever builds for the store, never from this public repository. With a password written into the signing block, the shell’s test must FAIL saying it is written in the repository.',
    file: 'packages/android/android/app/build.gradle',
    mutate: (t) =>
      t.replace(
        "storePassword System.getenv('IW_UPLOAD_PASSWORD')",
        'storePassword "not-a-real-password"',
      ),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'IS WRITTEN IN THE REPOSITORY',
  },
  {
    id: 'store-build-has-no-developer-page',
    why: 'Ruled 3 October 2026: the build for the store carries no page of a developer’s, not even the measuring page the debug build keeps. With the store build no longer told apart, the shell build’s test must FAIL naming the page it carries.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        "const STORE_BUILD = process.env['IW_STORE_BUILD'] === '1';",
        'const STORE_BUILD = false;',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/shell-build.test.ts',
    expect: 'THE STORE’S BUILD CARRIES measure.html',
  },
  {
    id: 'android-icon-has-every-layer',
    why: 'The icon (docs/LOOK_PLAN.md section 26) is written from one picture into every file Android reads, and its adaptive icon carries a monochrome layer, which Android 13 and later tints to the phone’s theme. With that layer taken out of the adaptive icon, as Capacitor’s template has it, the shell’s test must FAIL saying the icon has no themed layer.',
    file: 'packages/android/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    mutate: (t) => t.replace('<monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>', ''),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'THE ICON HAS NO THEMED LAYER',
  },
  {
    id: 'android-java-is-checked-first',
    why: 'The Android build runs on Java 21 to 24. On the Java 25 that Android Studio 2026.2 brings it died with "Unsupported class file major version 69", which names nothing a person can act on. The version is read before Gradle starts and refused by name. With the newest Java allowed raised past it, the test must FAIL saying a Java the build cannot run on was let through.',
    file: 'packages/android/src/java.ts',
    mutate: (t) => t.replace('export const NEWEST = 24;', 'export const NEWEST = 99;'),
    gate: 'pnpm --filter @immunity-wars/android test',
    expect: 'A JAVA THE BUILD CANNOT RUN ON WAS LET THROUGH',
  },
  {
    id: 'bundle-recipe',
    why: 'P3.5 ruling 4: production runs ONE bundled file, and its one real risk is that the bundle is not the code the tests ran. A recipe that leaves a workspace package out builds without complaint and cannot start on the server.',
    file: 'packages/server/src/bundle.ts',
    mutate: (t) =>
      t.replace(
        "    external: ['bufferutil', 'utf-8-validate'],",
        "    external: ['bufferutil', 'utf-8-validate', '@immunity-wars/room'],",
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'the bundle exited with',
  },
  {
    id: 'relay-selection-boundary',
    why: 'A relay client clears the selection where LocalSession does: after a draw or an end of turn, and not when command begins. Read off the view, because another player may cross the boundary; phase is the tempting and wrong signal.',
    file: 'packages/session/src/relay.ts',
    mutate: (t) =>
      t.replace(
        "JSON.stringify([view['turn'] ?? null,",
        "JSON.stringify([view['phase'], view['turn'] ?? null,",
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'clears the selection where LocalSession clears it',
  },
  {
    id: 'relay-scoped-selection',
    why: 'The relay sends every scoped answer; the client must serve the one its selection asks for. Serving none would look fine until a player tapped a cell and saw nowhere to move.',
    file: 'packages/session/src/relay.ts',
    mutate: (t) =>
      t.replace(
        'scopeFrom(this.latest.scoped as unknown as AllScoped, this.selection)',
        'scopeFrom(this.latest.scoped as unknown as AllScoped, NO_SELECTION)',
      ),
    gate: 'pnpm --filter @immunity-wars/server test',
    expect: 'shows a relay client exactly what LocalSession shows',
  },
  {
    id: 'session-core-scope-from',
    why: 'scopeFrom is the one piece of query code only a relay client runs. Reading a family breakdown from the wrong key would show every family the same numbers.',
    file: 'packages/session-core/src/build.ts',
    mutate: (t) =>
      t.replace(
        'productionDetail: family ? (all.productionDetail[family] ?? null) : null,',
        "productionDetail: family ? (all.productionDetail['ENV'] ?? null) : null,",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'reads, for every selection, exactly what',
  },
  {
    id: 'session-core-pure',
    why: "The relay runs the engine's queries seven times where LocalSession runs them once. A query that wrote to the game it read would make a relay game drift from the same game played alone.",
    file: 'packages/session-core/src/build.ts',
    mutate: (t) =>
      t.replace(
        '  return { moveDestinations, productionDetail };',
        "  g['__control'] = 1;\n  return { moveDestinations, productionDetail };",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'computes every answer at once without changing the game',
  },
  {
    id: 'engine-captaincy-holder-only',
    why: 'DEVIATIONS #7: only the current captain may hand the captaincy over. Without the check, any player — or a client the room failed to stop — could seize it.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "      if (a.pid !== g.captain) return err('Only the captain can hand over the captaincy.');",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/captaincy.test.ts',
    expect: 'refuses anyone but the captain',
  },
  {
    id: 'format',
    why: 'Added at F0 after 21 files drifted out of style unnoticed. It fired on its own commit.',
    file: 'packages/engine/src/index.ts',
    mutate: (t) => `${t}\nexport const    _ctlBadFormat   =    1;\n`,
    gate: 'pnpm format:check',
    expect: 'Code style issues',
  },
  {
    id: 'manifest',
    why: 'Softening the reconciliation sentence must go red rather than reach the dashboard.',
    file: 'tests/suites.json',
    mutate: (t) => t.replace('There is no unit suite. ', ''),
    gate: 'npx vitest run --root tests/manifest',
    expect: 'reconciliation sentence verbatim',
  },
  {
    id: 'manifest-coupling',
    why: 'FINDINGS #45: a control expectation naming a renamed test title strands the control silently, and the harness cadence rule proved unpractised at P2.1. coupling.test.ts must redden the fast tier the moment an expectation and a title disagree.',
    file: 'tests/manifest/controls-data.ts',
    mutate: (t) =>
      t.replace(
        "'is five suites and three cross-cutting properties',\n      'records the absent unit suite as absent',",
        "'is four suites and three cross-cutting properties',\n      'records the absent unit suite as absent',",
      ),
    gate: 'npx vitest run --root tests/manifest',
    expect: 'no longer matches any test title',
  },
  {
    id: 'aggregate',
    why: 'The CI-shaped blind check: a green build because a needed job was SKIPPED.',
    file: 'tools/ci/aggregate.ts',
    // Make `skipped` count as success — the exact bug the naive YAML expression has.
    mutate: (t) =>
      t.replace(
        "if (result === 'success') {",
        "if (result === 'success' || result === 'skipped') {",
      ),
    gate: 'npx vitest run --root tools/ci',
    expect: 'SKIPPED job is not green',
  },
  {
    id: 'dashboard-caveat',
    why: 'A size figure published without its censoring row reads as an estimate. It is a floor.',
    file: 'tools/dashboard/render.ts',
    mutate: (t) => t.replace('This is a floor, not an estimate.', 'Measured state size.'),
    gate: 'npx vitest run --root tools/dashboard',
    expect: 'floor, not an estimate',
  },
  // ------------------------------------------------------------------------------------------
  // The coverage documents' positions. THREE controls, and the first two are a matched pair on
  // ONE file: the same edit at opposite ends of packages/content/src/schema.ts. Prepending moves
  // every recorded arm below it and must go red; appending moves nothing and must stay green.
  // Without the second, a check that reddened on ANY source edit would satisfy the first.
  // ------------------------------------------------------------------------------------------
  {
    id: 'coverage-positions-shifted',
    why: 'PR #70: adding the WHY and DERIVED schemas pushed four arms down schema.ts, the coverage GATE passed, and the drift check failed on four line numbers. pnpm verify does not run coverage, so it had been green.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) => `// control: one line inserted above every arm in this file\n${t}`,
    gate: 'pnpm coverage:positions',
    expect: 'THE GENERATED COVERAGE DOCUMENTS ARE STALE',
  },
  {
    id: 'coverage-positions-untouched',
    why: 'The permitted half. A source edit that moves no recorded position must NOT red the check — otherwise "forbid X" is satisfied by a rule that forbids every edit, and the check becomes noise someone turns off.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) => `${t}\n// control: one line appended below every arm in this file\n`,
    gate: 'pnpm coverage:positions',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'coverage-positions-no-globs',
    why: 'The check reads the instrumented roots from vitest.coverage.config.ts rather than restating them. If it cannot read them it must SAY SO, not fall back to a guess — a fallback is how a check ends up confidently measuring something other than what it names.',
    file: 'vitest.coverage.config.ts',
    mutate: (t) => t.replace(/(\n\s+)include:(\s*\[\s*'packages)/, '$1includeRenamed:$2'),
    gate: 'pnpm coverage:positions',
    expect: 'declares no `include` inside its `coverage:` block',
  },
  {
    id: 'coverage-positions-unresolvable',
    why: 'A base name the check cannot resolve must FAIL rather than be skipped. queries.ts, effects.ts and schema.ts each exist twice here, and a silently skipped entry shrinks the checked set invisibly — the shape of every blind check this project has found.',
    file: 'docs/COVERAGE_DEFERRED.md',
    mutate: (t) => t.replace(/`schema\.ts:/g, '`schema_absent.ts:'),
    gate: 'pnpm coverage:positions',
    expect: 'NO INSTRUMENTED FILE IS NAMED',
  },
  {
    id: 'react-pair-split',
    why: 'FINDINGS #92: Dependabot moved react-dom to 19.3.0 and left react at 19.2.8. React refuses to start unless the two are the same version (its error #527), and typecheck, lint, every suite and CI stayed green over a blank app. The lockfile carrying exactly that split must be refused.',
    file: 'pnpm-lock.yaml',
    mutate: (t) =>
      t.replace(/react-dom@([^\s()':]+)\(react@[^\s()':]+\)/, 'react-dom@$1(react@19.2.8)'),
    gate: 'pnpm deps:check',
    expect: 'REACT PAIR SPLIT',
  },
  {
    id: 'react-pair-unread',
    why: 'A lockfile in which the check finds no react-dom must fail, not pass: a check that read nothing has checked nothing, and a pattern that stopped matching after a lockfile format change would otherwise stay green for ever.',
    file: 'pnpm-lock.yaml',
    mutate: (t) => t.replace(/react-dom@/g, 'react-dom-renamed@'),
    gate: 'pnpm deps:check',
    expect: 'REACT PAIR UNREAD',
  },
  {
    id: 'react-pair-moved-together',
    why: 'The check must permit what React permits: react and react-dom moving together, to any version. A check that pinned one version instead of comparing the two would pass every control above and refuse the next correct upgrade.',
    file: 'pnpm-lock.yaml',
    mutate: (t) =>
      t.replace(/react-dom@[^\s()':]+\(react@[^\s()':]+\)/, 'react-dom@19.9.9(react@19.9.9)'),
    gate: 'pnpm deps:check',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'clay-gate-reads-the-pictures',
    why: "Stage L3: the Clay pieces are held to 3:1 against the lit board and the base's well, measured from the renders. A gate that passed whatever it was shown would pass a piece nobody can see. With the bound raised to 4:1 the real set must FAIL, because its lowest picture measures about 3.3: that the gate goes red on real pictures is what shows it is reading them.",
    file: 'tools/art-pipeline/clay.ts',
    mutate: (t) => t.replace('const MIN_CONTRAST = 3.0;', 'const MIN_CONTRAST = 4.0;'),
    gate: 'pnpm art:clay:check',
    expect: 'CONTRAST GATE',
  },
  {
    id: 'clay-manifest-not-measured',
    why: 'The manifest is the contract the app reads, and it must record what was measured, never what was hoped. A measured ratio edited by hand in the manifest, with the render untouched, must turn the check red.',
    file: 'packages/app/public/art/clay/manifest.json',
    mutate: (t) => t.replace(/"board": \d+\.?\d*/, '"board": 9.99'),
    gate: 'pnpm art:clay:check',
    expect: 'MANIFEST RECORDS WHAT WAS NOT MEASURED',
  },
  {
    id: 'clay-output-not-recorded',
    why: 'An output picture that is not the one the manifest records (rebuilt by hand, edited, or left behind by an older run) must turn the check red: the app would be showing a picture the gate never saw.',
    file: 'packages/app/public/art/clay/manifest.json',
    mutate: (t) => t.replace(/"sha256": "[0-9a-f]{8}/g, '"sha256": "00000000'),
    gate: 'pnpm art:clay:check',
    expect: 'OUTPUT IS NOT WHAT THE MANIFEST RECORDS',
  },
  {
    id: 'clay-classes-of-one-shape-stay-apart',
    why: 'Ruled 25 November 2026 (LOOK_PLAN §35): a piece’s colour is its antigen class, and two classes drawn in one shape are told apart by colour alone, so they must stay two colours to a red-blind, a green-blind and a blue-blind eye. The gate simulates each on the rendered pieces’ measured colours. With the least allowed difference raised above what the two viruses have, the check must FAIL naming them, which shows it reads the pictures and is not passing by having nothing to hold.',
    file: 'tools/art-pipeline/clay/vision.ts',
    mutate: (t) => t.replace('export const APART_MIN = 10;', 'export const APART_MIN = 60;'),
    gate: 'pnpm art:clay:check',
    expect: 'TWO CLASSES OF ONE SHAPE CANNOT BE TOLD APART: virus ENV and NAK',
  },
  {
    id: 'clay-move-and-hop-stay-apart',
    why: 'The same ruling: on the board a move and a hop along the lymph are one ring in two colours, so colour alone tells them apart. The gate holds the two colours apart to every kind of colour vision. With the lymph’s colour set to a pale gold beside the move’s, the check must FAIL saying a move and a hop cannot be told apart.',
    file: 'packages/ui/src/kit/tokens.ts',
    mutate: (t) => t.replace(/lymph: '#[0-9a-fA-F]{6}'/, "lymph: '#F2DC92'"),
    gate: 'pnpm art:clay:check',
    expect: 'A MOVE AND A HOP ALONG THE LYMPH CANNOT BE TOLD APART',
  },
  {
    id: 'clay-kit-colour-is-measured',
    why: 'The kit writes down the lit colour of the board and of the well so the page can match the board. They are measurements, read from the renders by the art pipeline; a value typed in by hand, or left behind when the board is re-rendered, must turn the check red.',
    file: 'packages/ui/src/kit/tokens.ts',
    mutate: (t) => t.replace(/board: '#[0-9a-fA-F]{6}'/, "board: '#123456'"),
    gate: 'pnpm art:clay:check',
    expect: "THE KIT'S COLOUR IS NOT THE MEASURED ONE",
  },
  {
    id: 'kit-contrast-reads-the-tokens',
    why: 'Stage L3: every pairing of the kit colours that carries words or marks a control is held to Gate 1 bounds by the kit test. A test that passed whatever the tokens said would pass a card nobody can read. With the quiet ink turned pale, the real pairings must FAIL, by name.',
    file: 'packages/ui/src/kit/tokens.ts',
    mutate: (t) => t.replace(/inkSoft: '#[0-9a-fA-F]{6}'/, "inkSoft: '#B7AAB2'"),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'KIT CONTRAST: quiet words on a card',
  },
  {
    id: 'clay-not-in-the-worker',
    why: 'Stage L3: the Clay art and the kit page are served but must not be stored on a player phone until a screen uses them (L4). With the exclusion removed from the app build, the build test must FAIL naming what the worker stores.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(/const CLAY_NOT_YET = \[[\s\S]*?\];/, 'const CLAY_NOT_YET: string[] = [];'),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER STORES THE CLAY KIT',
  },
  {
    id: 'sideways-card-keeps-off-the-light',
    why: 'Section 91: on a screen held sideways the lesson’s card stands where it hides nothing that is lit. With the last corner taken and not the best, the guide’s test must FAIL saying the card hides the light.',
    file: 'packages/ui/src/guide/box.ts',
    mutate: (t) => t.replace('if (hidden < least) {', 'if (hidden <= Infinity) {'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/guide/box.test.ts',
    expect: 'THE CARD HIDES THE LIGHT',
  },
  {
    id: 'oval-two-diseases-are-two-pieces',
    why: 'Section 91: two hidden viruses on one step were drawn as one piece named for the first of them. With the disease left out of what makes a group, the oval’s test must FAIL saying so.',
    file: 'packages/app/src/oval/model.ts',
    mutate: (t) =>
      t.replace("iv.unseen === true ? '?' : iv.disease", "iv.unseen === true ? '?' : ''"),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/boards.test.ts',
    expect: 'TWO DISEASES WERE DRAWN AS ONE',
  },
  {
    id: 'oval-together-offers-only-ones-own',
    why: 'Section 91: in a game played together a germ’s card offers attacks only with the pieces this player holds. With the seats left out of the question, the oval’s test must FAIL saying another’s piece was offered.',
    file: 'packages/app/src/oval/model.ts',
    mutate: (t) =>
      t.replace(
        'offeredActions(holding(view, k, null), seats)',
        'offeredActions(holding(view, k, null))',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/boards.test.ts',
    expect: 'A PIECE SOMEBODY ELSE HOLDS WAS OFFERED',
  },
  {
    id: 'oval-list-says-every-germ',
    why: 'Section 91: beside the oval, for a screen reader, the board is a list. With the germs left out of it, the oval’s test must FAIL saying so.',
    file: 'packages/app/src/oval/Spoken.tsx',
    mutate: (t) => t.replace('{groups.map((g) => {', '{groups.slice(0, 0).map((g) => {'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/boards.test.ts',
    expect: 'THE LIST LEAVES A GERM OUT',
  },
  {
    id: 'oval-share-spends-the-pool',
    why: 'docs/OVERHAUL.md, step 5: the captain’s card opens on a suggested share of the Action Points. With one point fewer handed out, its test must FAIL saying the share is not the pool.',
    file: 'packages/app/src/oval/suggest.ts',
    mutate: (t) => t.replace('for (let n = 0; n < pool; n++)', 'for (let n = 1; n < pool; n++)'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/suggest.test.ts',
    expect: 'THE SUGGESTED SHARE IS NOT THE POOL',
  },
  {
    id: 'room-signal-is-about-a-germ',
    why: 'docs/OVERHAUL.md, step 5: a signal points at a germ in the body, and the room passes on nothing else. With the germ no longer looked for, the room’s test must FAIL saying so.',
    file: 'packages/room/src/room.ts',
    mutate: (t) => t.replace('!invaders.some((iv) => iv.id === about)', 'invaders.length < 0'),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'A SIGNAL ABOUT NOTHING IN THE BODY WAS PASSED ON',
  },
  {
    id: 'oval-play-screen-only-on-uat',
    why: 'Section 91: the oval play screen is on UAT until he rules it public. With it built whatever the build is, the build test must FAIL saying it is in the public build.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(/(const OvalPlay =\s+import\.meta\.env\.MODE) === 'uat'/, "$1 !== 'x'"),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'THE OVAL PLAY SCREEN IS IN THE PUBLIC BUILD',
  },
  {
    id: 'uat-pages-not-in-the-public-build',
    why: 'Section 91: the oval board’s page is UAT’s alone, with the report tool on it. With the page built into the web app again, the build test must FAIL saying a UAT page is in the public build.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        "measurePage: resolve(HERE, 'measure.html'),\n                  // Not",
        "measurePage: resolve(HERE, 'measure.html'),\n                  boardsPage: resolve(HERE, 'boards.html'),\n                  // Not",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'A UAT PAGE IS IN THE PUBLIC BUILD',
  },
  {
    id: 'worker-leaves-developer-pages',
    why: 'Stage L4, measured before the S25 was sent to the measuring page: a phone that had opened the app got the app’s title for /kit.html and /measure.html, because its worker answers every page it does not store with index.html. With the exception removed from the app build, the build test must FAIL saying the worker answers a developer’s page with the app.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        '      navigateFallbackDenylist: [...DEVELOPER_PAGES, ...SERVER_ANSWERS],\n',
        '      navigateFallbackDenylist: SERVER_ANSWERS,\n',
      ),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER ANSWERS A DEVELOPER',
  },
  {
    id: 'worker-leaves-the-stands-link',
    why: 'The stand’s QR code points at /play, which the server redirects to Google Play or to the app (3 December 2026). A worker that answers /play gives a phone that has played before the web app, and the redirect is never reached. With the stand’s link taken out of the worker’s exceptions, the build test must FAIL saying the worker answers the stand’s link with the app.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        '      navigateFallbackDenylist: [...DEVELOPER_PAGES, ...SERVER_ANSWERS],\n',
        '      navigateFallbackDenylist: DEVELOPER_PAGES,\n',
      ),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER ANSWERS THE STAND’S LINK WITH THE APP',
  },
  {
    id: 'worker-leaves-the-page-beside-the-app',
    why: 'The page the server serves beside the app, /what-if (6 December 2026): a device that had opened the game was given the app there, because the worker answers every page it does not store. With that page taken out of the worker’s exceptions, the build test must FAIL saying the worker answers the page beside the app with the app.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        'const SERVER_ANSWERS = [/^\\/play\\/?(\\?|$)/, /^\\/what-if(\\?|$)/];',
        'const SERVER_ANSWERS = [/^\\/play\\/?(\\?|$)/];',
      ),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER ANSWERS THE PAGE BESIDE THE APP WITH THE APP',
  },
  {
    id: 'usage-increment-is-only-a-key',
    why: 'The counts of play (LOOK_PLAN §43): the players are children and the hard rule is no persistent identifier, so one increment is one key from a fixed list and nothing else. A schema that let more through would let an identifier, a time or a version ride beside the key. With the increment’s schema no longer strict, the protocol’s test must FAIL saying an increment was accepted with something beside its key.',
    file: 'packages/protocol/src/usage.ts',
    mutate: (t) =>
      t.replace(
        'export const UsageIncrementSchema = z.strictObject({',
        'export const UsageIncrementSchema = z.object({',
      ),
    gate: 'pnpm --filter @immunity-wars/protocol exec vitest run src/usage.test.ts',
    expect: 'AN INCREMENT WAS ACCEPTED WITH SOMETHING BESIDE ITS KEY',
  },
  {
    id: 'class-chapter-told-once',
    why: 'The school pilot (docs/LOOK_PLAN.md §50): a student\u2019s phone tells its class of each chapter once, so a chapter played again does not count the class twice. With the check of what was already told taken out, the device\u2019s test must FAIL on the chapter sent again.',
    file: 'packages/app/src/classroom.ts',
    mutate: (t) =>
      t.replace('if (k === null || m.sent.includes(n)) continue;', 'if (k === null) continue;'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/classroom.test.ts',
    expect: 'sends joining, then each chapter once, and each game',
  },
  {
    id: 'class-event-is-only-a-key',
    why: 'The same, on the wire: one event is one key and nothing beside it, so a name cannot ride along to a class. With the event read loosely, the class service\u2019s test must FAIL, accepting an event that carries a name.',
    file: 'packages/protocol/src/classroom.ts',
    mutate: (t) =>
      t.replace(
        'const EventSchema = z.strictObject({ k: z.string().refine(isClassEvent) });',
        'const EventSchema = z.object({ k: z.string().refine(isClassEvent) });',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/classes.test.ts',
    expect: 'opens, counts, shows and ends a class',
  },
  {
    id: 'class-kept-holds-no-key',
    why: 'The same, on the server: what is kept of an ended class is its final totals and the day, never the key that ended it. With the key written beside the totals, the class service\u2019s test must FAIL saying the key is in the file.',
    file: 'packages/server/src/classes.ts',
    mutate: (t) =>
      t.replace(
        'totals: { ...c.totals, open: false },',
        'totals: { ...c.totals, open: false, key: c.key } as ClassTotals,',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/classes.test.ts',
    expect: 'is ended only with its key, and its final totals are kept, without the key',
  },
  {
    id: 'modal-keeps-the-close-inside-the-app',
    why: 'A layer drawn into the page\u2019s body (the AI tutor) has the whole app beside it, and the floating close is inside the app; inert is inherited, so making the app inert made the close inert and the tutor could not be shut (15 December 2026, UAT). With the descent into what holds a kept element taken out, the modal test must FAIL naming the close.',
    file: 'packages/ui/src/nav/modal.ts',
    mutate: (t) =>
      t.replace(
        'if (el.querySelector(`[${MODAL_KEEP}]`) !== null) {',
        'if (el.querySelector(`[${MODAL_KEEP}]`) !== null && false) {',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/nav/modal.test.ts',
    expect: 'a layer drawn into the body: the app is inert but the close inside it is not',
  },
  {
    id: 'usage-band-hides-the-number',
    why: 'The same: repeat play is measured with no identifier, by sending only which of four bands a device’s game falls in. The number itself, sent game after game, would tell one device’s increments from another’s. With the key built from the number, the protocol’s test must FAIL saying the number is on the wire.',
    file: 'packages/protocol/src/usage.ts',
    mutate: (t) =>
      t.replace(
        'export const nthKey = (n: number): UsageKey => `game.nth.${nthBand(n)}`;',
        'export const nthKey = (n: number): UsageKey => `game.nth.${String(n)}` as UsageKey;',
      ),
    gate: 'pnpm --filter @immunity-wars/protocol exec vitest run src/usage.test.ts',
    expect: 'TWO GAMES IN ONE BAND SEND DIFFERENT INCREMENTS',
  },
  {
    id: 'counts-file-holds-only-totals',
    why: 'The same, on the server: what is kept is a number for each key for each week, and nothing else. A time written beside the totals says when the last player played. With one written, the counts’ test must FAIL saying the file holds more than its totals.',
    file: 'packages/server/src/counts.ts',
    mutate: (t) =>
      t.replace(
        '    return encodeUsageTotals(this.totals());',
        '    return JSON.stringify({ v: 1, weeks: this.totals(), last: this.#now() });',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'THE FILE HOLDS MORE THAN ITS TOTALS',
  },
  {
    id: 'counts-are-weekly',
    why: 'The same: no time finer than the week. At this game’s scale a day’s total of 1 could describe a child somebody knows. With the totals kept by the day, the counts’ test must FAIL saying they are kept by something finer than a week.',
    file: 'packages/server/src/counts.ts',
    mutate: (t) =>
      t.replace(
        '    const week = weekOf(this.#now());',
        '    const week = new Date(this.#now()).toISOString().slice(0, 10);',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'THE TOTALS ARE KEPT BY SOMETHING FINER THAN A WEEK',
  },
  {
    id: 'counts-unreadable-file-is-left',
    why: 'The same: a stored file the relay cannot read may be every total so far, in a shape from another day. Written over, it is gone. With the guard taken off the write, the counts’ test must FAIL saying a file that could not be read was written over.',
    file: 'packages/server/src/counts.ts',
    mutate: (t) =>
      t.replace(
        'if (this.#store === null || !this.#writable || !this.#dirty) return false;',
        'if (this.#store === null || !this.#dirty) return false;',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'A FILE THAT COULD NOT BE READ WAS WRITTEN OVER',
  },
  {
    id: 'counts-throttle-refuses',
    why: 'The same: the endpoint takes no secret, because a secret in an app is not one, so what bounds how fast the totals can be inflated is a limit on one source. With the limit never reached, the counts’ test must FAIL saying a source sent past its limit.',
    file: 'packages/server/src/counts.ts',
    mutate: (t) =>
      t.replace(
        '    if (seen.n >= this.#limit) return false;',
        '    if (seen.n >= this.#limit * 1e9) return false;',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'A SOURCE SENT PAST ITS LIMIT',
  },
  {
    id: 'counts-keep-nothing-of-a-request',
    why: 'The same: the address a count came from is used in memory, to limit one source, and is never written. A relay that wrote the last address beside its totals, as a debugging line might, would keep a record of who played. With that written, the counts’ test must FAIL saying the stored totals hold something a request carried.',
    file: 'packages/server/src/node.ts',
    mutate: (t) =>
      t
        .replace(
          '  const throttle = new Throttle(options.counts?.perMinute);\n',
          "  const throttle = new Throttle(options.counts?.perMinute);\n  let lastFrom = '';\n",
        )
        .replace(
          '    const address = addressOf(req, options.trustProxy ?? false);\n    answerCount(',
          '    const address = addressOf(req, options.trustProxy ?? false);\n    lastFrom = address;\n    answerCount(',
        )
        .replace(
          '      tally?.save();\n',
          '      tally?.save();\n      if (tally) options.counts?.store?.write(`${tally.serialise()}// last from ${lastFrom}`);\n',
        ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'THE STORED TOTALS HOLD SOMETHING A REQUEST CARRIED: 203.0.113.77',
  },
  {
    id: 'counts-saved-when-the-relay-stops',
    why: 'The same: the relay is restarted at every deploy, and the totals are written every half minute. Without a write as it stops, a deploy loses up to half a minute of counts, silently. With that write taken out, the counts’ test must FAIL saying the totals were not written when the relay stopped.',
    file: 'packages/server/src/node.ts',
    mutate: (t) =>
      t.replace(
        "        clearInterval(counting);\n        // The totals are written before the relay goes: a restart must not lose a week's counts.\n        saveCounts();\n",
        '        clearInterval(counting);\n',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/counts.test.ts',
    expect: 'THE TOTALS WERE NOT WRITTEN WHEN THE RELAY STOPPED',
  },
  {
    id: 'usage-nothing-sent-before-yes',
    why: 'The same, on the device: nothing is sent until the player has said yes. What is played before then is tallied on the device and waits. With the sender no longer asking whether the answer is yes, the device’s test must FAIL saying something was sent before the player said yes.',
    file: 'packages/app/src/usage.ts',
    mutate: (t) =>
      t.replace(
        "  if (record.choice !== 'yes') return null;\n",
        "  if (record.choice === 'no') return null;\n",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/usage.test.ts',
    expect: 'SENT BEFORE THE PLAYER SAID YES',
  },
  {
    id: 'usage-a-no-drops-what-waits',
    why: 'The same: a no drops everything that was waiting to be sent, so that a later yes cannot send what was played before the no was withdrawn by nobody. With a no keeping what waited, the device’s test must FAIL saying something is still waiting after a no.',
    file: 'packages/app/src/usage.ts',
    mutate: (t) =>
      t.replace(
        "    return { ...record, choice: 'no', chapters, pending: {} };",
        "    return { ...record, choice: 'no', chapters };",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/usage.test.ts',
    expect: 'SOMETHING IS STILL WAITING AFTER A NO',
  },
  {
    id: 'usage-device-number-is-not-sent',
    why: 'The same: the device knows how many games it has finished, and that number never leaves it. With the game’s number put into the key that waits to be sent, the device’s test must FAIL saying the device’s own number is in what it sends.',
    file: 'packages/app/src/usage.ts',
    mutate: (t) =>
      t.replace('    nthKey(finished),\n', '    `game.nth.${String(finished)}` as UsageKey,\n'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/usage.test.ts',
    expect: "THE DEVICE'S OWN NUMBER IS IN WHAT IT SENDS",
  },
  {
    id: 'usage-ask-answers-are-drawn-alike',
    why: 'The same: everywhere else a screen has one coral button, the thing the screen is for. On the question that would be the game leaning on a child towards yes, and a yes that was leaned on is not one. With the yes drawn as the main button, the question’s test must FAIL saying the two answers are not drawn alike.',
    file: 'packages/ui/src/screens/UsageAsk.tsx',
    mutate: (t) =>
      t.replace(
        '<KitButton style={STACK} onPress={() => onAnswer(\'yes\')} data-usage-answer="yes">',
        '<KitButton kind="main" style={STACK} onPress={() => onAnswer(\'yes\')} data-usage-answer="yes">',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/UsageAsk.test.ts',
    expect: 'THE TWO ANSWERS ARE NOT DRAWN ALIKE',
  },
  {
    id: 'usage-walk-a-new-phone-is-not-asked',
    why: 'The same, on the built app against a real relay (`pnpm usage:walk`): the question is asked once a chapter or a game has been finished, never of a phone on its first screen, where a child has not yet seen what the game is. The other half of every “is asked” line: a walk in which every phone is asked would pass them all. With the question asked of any phone that has not answered, the walk must FAIL saying a new phone was asked.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        "  const askUsage = usageChoice === 'unasked' && (chaptersDone >= 1 || played);",
        "  const askUsage = usageChoice === 'unasked';",
      ),
    gate: 'pnpm usage:walk',
    expect: 'A NEW PHONE WAS ASKED',
  },
  {
    id: 'usage-walk-the-switch-asks-first',
    why: 'The same: the Settings switch has no room to say what a yes does, so pressing On opens the question, in full, and turns nothing on. A switch that turned itself on could be turned on by a child who was told nothing. With the press answering yes by itself, the walk must FAIL saying the switch turned on without asking.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        "          if (v === 'on') setUsageAsking(usageChoice !== 'yes');",
        "          if (v === 'on') answerUsage('yes');",
      ),
    gate: 'pnpm usage:walk',
    expect: 'THE SWITCH TURNED ON WITHOUT ASKING',
  },
  {
    id: 'usage-walk-a-count-with-more-is-not-counted',
    why: 'The same, end to end: the relay refuses an increment that carries anything beside its key, so an app that began sending a time with each count would be counted nowhere and the walk would say so. With a time sent beside the key, the walk must FAIL saying a yes was not counted.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        '      body: encodeUsage(key),',
        '      body: JSON.stringify({ k: key, t: Date.now() }),',
      ),
    gate: 'pnpm usage:walk',
    expect: 'A YES WAS NOT COUNTED',
  },
  {
    id: 'usage-walk-a-no-sends-nothing',
    why: 'The same: a no is recorded as a no and nothing is sent, then or afterwards. The lie the walk is there to catch is an app that records the no and counts the phone anyway. With a no that leaves the phone’s yes waiting, and a sender that no longer asks what the answer was, the walk must FAIL saying a new phone sent a count.',
    file: 'packages/app/src/usage.ts',
    mutate: (t) =>
      t
        .replace("  if (record.choice !== 'yes') return null;\n", '')
        .replace(
          "    return { ...record, choice: 'no', chapters, pending: {} };",
          "    return { ...record, choice: 'no', chapters, pending: more(record.pending, 'optin') };",
        ),
    gate: 'pnpm usage:walk',
    expect: 'A NEW PHONE SENT A COUNT',
  },
  {
    id: 'usage-walk-a-finished-game-is-counted',
    why: 'The same: what is tallied for a finished game is held by the device’s own test, but the one line of the shell that hands a finished game to the counts is reached by no test without a browser, and twelve of the twenty-four counts depend on it. With that line taken out, the walk with a game played to its end must FAIL saying a finished game was not counted.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        '    usage.game({\n      together,\n      difficulty: difficultyRef.current,\n      won: resultOf(finalView).won,\n    });\n',
        '',
      ),
    gate: 'pnpm usage:walk --game',
    expect: 'A FINISHED GAME WAS NOT COUNTED',
  },
  {
    id: 'worker-exception-is-no-wider',
    why: 'The other half of the stand’s link: the worker hands the network only what the server redirects. The exception written as everything that begins with /play would send /playground to a server that answers it 404, where the worker used to open the app. With the pattern widened, the build test must FAIL naming a page the server does not answer.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) =>
      t.replace(
        'const SERVER_ANSWERS = [/^\\/play\\/?(\\?|$)/, /^\\/what-if(\\?|$)/];',
        'const SERVER_ANSWERS = [/^\\/play/, /^\\/what-if(\\?|$)/];',
      ),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER HANDS THE NETWORK A PAGE THE SERVER DOES NOT ANSWER',
  },
  {
    id: 'app-scripts-in-the-worker',
    why: 'Stage L4, found by the Gate 1 audit’s offline pass: the exclusion written for the kit page, `assets/kit-*`, also matched the script the build made of the kit’s components once the play screen used them, so the app needed a script the phone did not store and came back blank with no network, while the build test (which forbade anything named `kit`) passed. With that exclusion put back, the build test must FAIL naming the script the worker does not store.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) => t.replace("'assets/kitPage-*'", "'assets/kit*'"),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER DOES NOT STORE A SCRIPT THE APP NEEDS: assets/kit-',
  },
  {
    id: 'kit-motion-less-motion-is-still',
    why: 'Stage L3: when a phone asks for less motion, nothing in the kit may travel; a piece that moved is simply in its new place. A test that looked only at its own made-up plans would pass a kit that ignored the request. With the less-motion branch switched off in the real plans, the kit test must FAIL, naming the motion.',
    file: 'packages/ui/src/kit/motion.ts',
    mutate: (t) => t.replace('  if (reduced) {', '  if (reduced && dx > 1e9) {'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'KIT MOTION: with less motion asked for, move still travels',
  },
  {
    id: 'kit-sound-mute-is-obeyed',
    why: 'Stage L3, ruled 1 October 2026: sound is on by default with a mute. A mute that the audio does not obey is a setting that lies. With the mute no longer read before a sound is played, the kit test must FAIL saying a muted kit made a sound.',
    file: 'packages/ui/src/kit/sound.ts',
    mutate: (t) => t.replace('    if (this.muted) return false;\n', ''),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'KIT SOUND: a muted kit made a sound',
  },
  {
    id: 'frame-flat-action-still-answers',
    why: 'Stage L4: the play screen’s frame is built from the kit. An action that cannot be used is drawn flat, and a press on it is how the player asks why; the kit’s own unavailable button takes no press. With the frame’s actions made unavailable the kit’s plain way, the frame test must FAIL saying a flat action cannot be pressed.',
    file: 'packages/ui/src/play/Frame.tsx',
    mutate: (t) =>
      t.replace(
        '              unavailable={!row.available}\n              explains\n',
        '              unavailable={!row.available}\n',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'A FLAT ACTION CANNOT BE PRESSED',
  },
  {
    id: 'camera-keeps-the-board-in-view',
    why: 'Stage L4: the camera is the board drawn larger and shifted. Moved in on an organ at the rim and centred on it, the board would be pushed past the play area and the empty table shown beside it. The part shown is kept inside the picture. With that keeping-in taken off one axis, the camera test must FAIL naming an organ.',
    file: 'packages/ui/src/board/camera.ts',
    mutate: (t) =>
      t.replace(
        'x: within((x0 + x1) / 2, CLAY_VIEW.x + halfW, CLAY_VIEW.x + CLAY_VIEW.w - halfW),',
        'x: (x0 + x1) / 2,',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE CAMERA SHOWS WHAT IS NOT BOARD: moved in on the',
  },
  {
    id: 'board-motion-follows-the-invaders',
    why: 'Stage L4: the board moves a piece by knowing it is the one that stood elsewhere a moment ago. A piece that stands for invaders has its step in its key, so compared by key a group that walks a step is one piece gone and another come, and the board would fade and pop where it should walk. With the comparison made by key, the test must FAIL saying what the walk came out as.',
    file: 'packages/ui/src/board/changes.ts',
    mutate: (t) =>
      t.replace(
        'const from = p.ids.map((id) => wasIn.get(id)).find((old) => old !== undefined);',
        'const from = was.get(p.key);',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'BOARD MOTION: a group that walked a step came out as',
  },
  {
    id: 'play-screen-colours-are-the-kits',
    why: 'Stage L4: every pairing of the kit’s colours that carries words is measured against Gate 1’s bound. A colour written straight into a screen is outside that, measured by nothing, and is how the old screens’ colours would come back one line at a time. With one old colour written into a redrawn panel, the test must FAIL naming the file and the colour.',
    file: 'packages/ui/src/panels/PieceStrip.tsx',
    mutate: (t) =>
      t.replace(
        'data-pieces-none="" style={SAY.quiet}',
        'data-pieces-none="" style={{ color: \'#78665D\' }}',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'A COLOUR OUTSIDE THE KIT: panels/PieceStrip.tsx names #78665D',
  },
  {
    id: 'body-outline-holds-every-place',
    why: 'Stage L5: the body in planning is drawn in code, and the organs and ways in hung on it are the content pack’s. Nothing else says the two still agree. With one leg of the outline cut short, the figure’s test must FAIL naming the way in that is left off the body.',
    file: 'packages/ui/src/play/AnatomyView.tsx',
    mutate: (t) => t.replace("  'L 171 366',\n", "  'L 171 300',\n"),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'A PLACE IS NOT ON THE BODY: the way in: wound',
  },
  {
    id: 'body-figure-draws-the-whole-body',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): in a full-body game the Body tile draws all sixteen organs, the skin, the bones and joints and the muscles in a column beside the figure. With the column left out of where an organ is drawn, the figure’s test must FAIL naming the organs it has no place for.',
    file: 'packages/ui/src/play/AnatomyView.tsx',
    mutate: (t) =>
      t.replace(
        ' ?? fullPos[m.name] ?? allOverPos[m.name] ?? null;',
        ' ?? fullPos[m.name] ?? null;',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'organs the body figure has no place for',
  },
  {
    id: 'body-figure-coins-stand-apart',
    why: 'Ruled 22 December 2026 (§84): the head is narrow, so the organs a pack adds there are drawn smaller, and only a test of round coins at their drawn size says they still stand apart. With the eyes put on the brain, the content’s test must FAIL naming the pair.',
    file: 'packages/content/src/board/anatomy.json',
    mutate: (t) => t.replace('"eyes": { "x": 88, "y": 62 }', '"eyes": { "x": 112, "y": 50 }'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/anatomy.test.ts',
    expect: 'brain–eyes',
  },
  {
    id: 'new-card-says-own-flora',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): a germ of the body’s own flora came by no door, and its card says the organ it lived in, not a way in. With that line taken out, the new card’s test must FAIL saying an own-flora card does not say so.',
    file: 'packages/ui/src/play/Arrivals.tsx',
    mutate: (t) =>
      t.replace(
        "if (arrival.flora) return t('arrivals.fromFlora', { place: organDisplayName(arrival.flora) });",
        "if (arrival.flora && organDisplayName.length < 0) return '';",
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'AN OWN-FLORA CARD DOES NOT SAY SO',
  },
  {
    id: 'mode-says-what-is-different',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): beneath each body beyond the standard game, a card says the organs it adds with what damage to each does. With the organs left out of what a mode adds, the mode screen’s test must FAIL saying the full body does not say what it adds.',
    file: 'packages/ui/src/screens/ModeScreen.tsx',
    mutate: (t) =>
      t.replace(
        'for (const o of p.brings.organs) if (!organs.includes(o)) organs.push(o);',
        'for (const o of p.brings.organs) if (organs.includes(o)) organs.push(o);',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ModeScreen.test.ts',
    expect: 'THE FULL BODY DOES NOT SAY WHAT IT ADDS',
  },
  {
    id: 'full-board-pinch-enlarges',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): sixteen organs on one board are small on a phone, so two fingers pinch the full body’s board larger. With the spread of the fingers ignored, the camera’s test must FAIL saying a pinch does not enlarge the board.',
    file: 'packages/ui/src/board/camera.ts',
    mutate: (t) =>
      t.replace(
        'const zoom = spread0 > 0 && spread1 > 0 ? (z0 * spread1) / spread0 : z0;',
        'const zoom = spread0 > 0 && spread1 < 0 ? (z0 * spread1) / spread0 : z0;',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/board/camera.test.ts',
    expect: 'A PINCH DOES NOT ENLARGE THE BOARD',
  },
  {
    id: 'public-relay-makes-no-full-body-room',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): the full body is played together with up to twenty-three, on a relay started to hold such rooms and not on the public one, so no player there meets a seat the app before it cannot draw. With the relay’s switch ignored, the hub’s test must FAIL saying a relay without rooms for another body made one.',
    file: 'packages/server/src/hub.ts',
    mutate: (t) =>
      t.replace(
        '(this.options.otherBodies !== true || ',
        '(this.options.otherBodies === undefined && false || ',
      ),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/hub.test.ts',
    expect: 'A RELAY WITHOUT ROOMS FOR ANOTHER BODY MADE ONE',
  },
  {
    id: 'full-body-room-offers-its-seats',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): a room for the full body has a seat for each of its twenty-three pieces, the seven cells and a resident for each of the sixteen organs. With the room given today’s fourteen whatever it was made for, the room’s test must FAIL saying a full-body room does not offer its seats.',
    file: 'packages/room/src/room.ts',
    mutate: (t) => t.replace('seats: other ? seats : STANDARD_SEATS', 'seats: STANDARD_SEATS'),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'A FULL-BODY ROOM DOES NOT OFFER ITS SEATS',
  },
  {
    id: 'captain-takes-the-unheld-seats',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §85): in a room for another body the captain takes every seat nobody holds when the game starts, so no piece stands idle. With that left out, the room’s test must FAIL saying the captain did not take the seats nobody held.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        'room.body === null ? room : withUnheldSeatsFor(room, msg.ref)',
        'room.body === null ? room : room',
      ),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'THE CAPTAIN DID NOT TAKE THE SEATS NOBODY HELD',
  },
  {
    id: 'lobby-draws-a-full-body-room',
    why: 'Ruled 22 December 2026 (docs/LOOK_PLAN.md §84): the lobby draws the seats the room says it has. With the lobby drawing today’s fourteen whatever the room says, the lobby model’s test must FAIL saying the lobby does not draw a full-body room.',
    file: 'packages/ui/src/together/model.ts',
    mutate: (t) => t.replace('(room.seats ?? STANDARD_SEATS)', 'STANDARD_SEATS'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/together/model.test.ts',
    expect: 'THE LOBBY DOES NOT DRAW A FULL-BODY ROOM',
  },
  {
    id: 'catalogue-no-sentence-left-behind',
    why: '2 October 2026, when what is no longer needed was removed: 22 sentences of the screens’ catalogue were asked for by no screen, left behind as screens were replaced, and a Hindi translator would have been handed every one. With a sentence added that nothing asks for, the catalogue’s test must FAIL naming it. Its own planted controls hold the other half: a named, a built and a grown key each count as used.',
    file: 'packages/content/src/i18n/en/ui.json',
    mutate: (t) =>
      t.replace(
        '  "title.newGame":',
        '  "title.leftBehind": "Nobody asks for this",\n  "title.newGame":',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/catalogue.test.ts',
    expect: 'NO SCREEN ASKS FOR: title.leftBehind',
  },
  {
    id: 'hi-catalogue-is-whole',
    why: '24 November 2026, the Hindi edition: a key the Hindi catalogue lacks falls back to the English silently on the screen, so only a test can say the Hindi is whole. With one key dropped from hi/ui.json, the Hindi test must FAIL naming it.',
    file: 'packages/content/src/i18n/hi/ui.json',
    mutate: (t) => t.replace(/\n {2}"title\.newGame": "[^"\n]*",/, ''),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/i18n-hi.test.ts',
    expect: 'HINDI IS MISSING, ui: title.newGame',
  },
  {
    id: 'locale-catalogue-is-whole',
    why: '15 December 2026, eighteen more languages: a key a language lacks falls back to the English on the screen without a word, so only a test can say each language is whole. With one key dropped from bn/ui.json, the locales test must FAIL naming it.',
    file: 'packages/content/src/i18n/bn/ui.json',
    mutate: (t) => t.replace(/\n {2}"title\.class": "[^"\n]*",/, ''),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/i18n-locales.test.ts',
    expect: 'bn/ui IS MISSING: title.class',
  },
  {
    id: 'lesson-names-the-button-that-is-there',
    why: '26 December 2026: the lesson told a beginner to tap Plan your turn, a button gone since 25 November, in twenty languages, and the walk passed because it presses what is lit. With one old sentence put back in Tamil, the test must FAIL naming it.',
    file: 'packages/content/src/i18n/ta/ui.json',
    mutate: (t) => {
      const j = JSON.parse(t) as Record<string, unknown>;
      const s = (j['strings'] ?? j) as Record<string, string>;
      const said = s['guide.t3.cards'] ?? '';
      return t.replace(said, said.replace(s['play.beginCommand'] ?? '', s['reveal.plan'] ?? ''));
    },
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/i18n-buttons.test.ts',
    expect: 'ta guide.t3.cards NAMES A BUTTON THAT IS NOT THERE',
  },
  {
    id: 'hi-placeholders-are-kept',
    why: '24 November 2026, the Hindi edition: a {n} dropped from a translation is a number a player never sees, and the sentence still reads. With the placeholder taken out of one Hindi sentence, the Hindi test must FAIL naming the key.',
    file: 'packages/content/src/i18n/hi/ui.json',
    mutate: (t) =>
      t.replace('"selection.needsAp": "{n} AP चाहिए"', '"selection.needsAp": "AP चाहिए"'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/i18n-hi.test.ts',
    expect: 'A PLACEHOLDER IS LOST, ui: selection.needsAp',
  },
  {
    id: 'hi-library-is-whole',
    why: "24 November 2026, the Hindi edition's second batch: the library's text (the disease cards, the cell cards, the why essays, the organ and class notes) is Kartik's science, and a sentence the Hindi lacks falls back to the English on the card without a word. With one sentence dropped from hi/library.json, the Hindi test must FAIL naming it.",
    file: 'packages/content/src/i18n/hi/library.json',
    mutate: (t) => t.replace(/\n {2}"library\.Cholera\.r": "[^"\n]*",/, ''),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/i18n-hi.test.ts',
    expect: 'HINDI LIBRARY IS MISSING: library.Cholera.r',
  },
  {
    id: 'hi-review-sheet-refuses-a-lost-placeholder',
    why: '24 November 2026: the Hindi is reviewed in a spreadsheet generated from the catalogues and read back by key, and the read-back refuses a cell whose placeholders no longer match the English. With that refusal taken out of the tool, its own check must FAIL saying the placeholder control did not fire.',
    file: 'tools/i18n/review_sheet.py',
    mutate: (t) =>
      t.replace(
        '                if want != got:\n                    refused.append(',
        '                if False:\n                    refused.append(',
      ),
    gate: 'pnpm i18n:sheet:check',
    expect: 'THE PLACEHOLDER CONTROL DID NOT FIRE',
  },
  {
    id: 'title-one-main-button',
    why: 'Stage L5: the coral button is the thing a screen is for, one to a screen; on the title that is Continue when a game is waiting and New game when none is. With New game always coral, the title’s test must FAIL saying there are two.',
    file: 'packages/ui/src/screens/TitleScreen.tsx',
    mutate: (t) => t.replace("kind={waiting || learnFirst ? 'rest' : 'main'}", 'kind="main"'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE TITLE HAS TWO MAIN BUTTONS',
  },
  {
    id: 'settings-old-record-is-kept',
    why: 'Stage L5: the sound setting was added to a record players already have. Without a default, a record stored before it fails the schema and reads as the defaults, and a player’s text size is reset by an update. With the default taken off the new field, the settings test must FAIL saying an old record was read as the defaults.',
    file: 'packages/app/src/settings.ts',
    mutate: (t) =>
      t.replace("sound: z.enum(SOUND_SETTINGS).default('on'),", 'sound: z.enum(SOUND_SETTINGS),'),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'AN OLD RECORD WAS READ AS THE DEFAULTS',
  },
  {
    id: 'settings-vibration-inherits-sound',
    why: 'PR #290: the old switch muted sound and vibration together. A record stored with sound off and no vibration field must keep vibration off.',
    file: 'packages/app/src/settings.ts',
    mutate: (t) =>
      t.replace(
        '.transform((s) => ({ ...s, vibration: s.vibration ?? s.sound }));',
        ".transform((s) => ({ ...s, vibration: s.vibration ?? 'on' }));",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/settings.test.ts',
    expect: 'OLD MUTED RECORD TURNED VIBRATION BACK ON',
  },
  {
    id: 'page-ground-is-the-kits-table',
    why: 'Stage L5: the app’s pages paint the table’s colour before any script runs, as text, and the kit names it in its tokens: copies of one value drift. With the app’s page painted white, the app’s test must FAIL naming the page.',
    file: 'packages/app/index.html',
    mutate: (t) => t.replace('background: #0e2a30;', 'background: #ffffff;'),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE PAGE’S GROUND IS NOT THE KIT’S TABLE: index.html',
  },
  {
    id: 'settings-guide-row-says-what-it-costs',
    why: 'Stage L6: the guided game can be played again from Settings, but not from inside a game, and the row must say so: a button that does nothing and says nothing is a dead end. With the reason no longer given to the row, the screen’s test must FAIL saying the row does not say why it is unavailable.',
    file: 'packages/ui/src/screens/SettingsScreen.tsx',
    mutate: (t) =>
      t.replace(
        "blockedKey: guide.block === 'inPlay' ? 'settings.guideInPlay' : null,",
        'blockedKey: null,',
      ),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE GUIDED GAME’S ROW DOES NOT SAY WHY IT IS UNAVAILABLE',
  },
  {
    id: 'title-guided-game-leads-a-new-phone',
    why: 'Stage L6, ruled 2 October 2026: on a phone that has never played, the title’s main button is the guided game. With the guided game drawn as a resting button there, a newcomer’s title has New game resting too and no main button at all, and the title’s test must FAIL saying the guided game is not the main button of a new phone’s title.',
    file: 'packages/ui/src/screens/TitleScreen.tsx',
    mutate: (t) => t.replace("kind={learnFirst && !waiting ? 'main' : 'rest'}", 'kind="rest"'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE GUIDED GAME IS NOT THE MAIN BUTTON OF A NEW PHONE’S TITLE',
  },
  {
    id: 'spread-story-says-only-what-happened',
    why: 'FINDINGS #130: the engine names a Toxin released beat every turn toxins are in the game, which is every game, and the screens listed every beat, so every spread said a toxin had been released. With every beat listed again, the story test must FAIL saying the spread says something happened that did not.',
    file: 'packages/ui/src/play/spreadStory.ts',
    mutate: (t) => t.replace('    if (!changed && !ALWAYS.has(key)) return;', ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/spread-story.test.ts',
    expect: 'THE SPREAD SAYS SOMETHING HAPPENED THAT DID NOT',
  },
  {
    id: 'spread-plays-only-what-did-something',
    why: 'FINDINGS #130: a beat that changed nothing and rolled nothing put its name over a board where nothing happened. With every beat played again, the story test must FAIL saying a beat that did nothing is played.',
    file: 'packages/ui/src/play/spreadStory.ts',
    mutate: (t) =>
      t.replace(
        'return i === beats.length - 1 || changed || rolled(b) || ALWAYS.has(beatKey(b.label));',
        'return true;',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/spread-story.test.ts',
    expect: 'A BEAT THAT DID NOTHING IS PLAYED',
  },
  {
    id: 'spread-story-sees-what-a-player-sees',
    why: 'FINDINGS #130, found by the test on its first run: compared whole, an invader changes every turn by a count it keeps for itself (a toxin maker counts the turns it is left alone), and every spread said a toxin had been released. With the whole invader compared again, the story test must FAIL saying a toxin was released on the wrong turn.',
    file: 'packages/ui/src/play/spreadStory.ts',
    mutate: (t) => t.replace('SEEN.map((k) => iv[k] ?? null)', 'iv'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/spread-story.test.ts',
    expect: 'A TOXIN WAS RELEASED ON THE WRONG TURN',
  },
  {
    id: 'spread-why-is-the-engines',
    why: 'Step 3: each why under a beat is a rule, and the ones a newcomer meets first are held to the engine. With the organ damage why saying an invader takes 2, the story test must FAIL saying the why is not what the engine does.',
    file: 'packages/content/src/i18n/en/ui.json',
    mutate: (t) =>
      t.replace(
        'An invader that reaches an organ takes 1 of its integrity.',
        'An invader that reaches an organ takes 2 of its integrity.',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/spread-story.test.ts',
    expect: 'THE WHY IS NOT WHAT THE ENGINE DOES',
  },
  {
    id: 'lesson-resumes-at-every-chapter',
    why: 'Step 3 (docs/LOOK_PLAN.md section 28): a player who stopped comes back to the next chapter, and since a game on rails is never saved the session plays the lesson to it again on the same dice. With one step too many played, the guide test must FAIL saying the player is not brought to the game the chapter begins with.',
    file: 'packages/session/src/lesson.ts',
    mutate: (t) => t.replace('turn.steps.slice(0, to.step)', 'turn.steps.slice(0, to.step + 1)'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'A PLAYER COMING BACK IS NOT BROUGHT TO THE GAME THE CHAPTER BEGINS WITH',
  },
  {
    id: 'chapter-card-holds-the-draw',
    why: 'Step 3: while a chapter card is up the next turn is not drawn, or the next chapter cards would come in under the card that says the last one is done. With only the lesson end holding the draw, the guide test must FAIL saying a chapter card lets the next turn be drawn.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace('lessonOver(lesson, pos) || pos.at !== undefined;', 'lessonOver(lesson, pos);'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'A CHAPTER CARD LETS THE NEXT TURN BE DRAWN',
  },
  {
    id: 'meter-late-follows-the-refresh',
    why: 'Stage L7 (ruled 25 November 2026; docs/TODO.md row 11): inside the Android app the S25 refreshes every 8.3 ms, and a frame one refresh late arrives at 16.7, under the fixed 20 ms line. The meter counts late frames against the screen’s own refresh. With the late line put back at the fixed 20 ms, the meter’s test must FAIL saying a frame one refresh late at 120 is not counted.',
    file: 'packages/app/src/frameMeter.ts',
    mutate: (t) =>
      t.replace(
        'late: deltas.filter((x) => x >= LATE_AT * refresh).length,',
        'late: deltas.filter((x) => x >= SLOW_MS).length,',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/frameMeter.test.ts',
    expect: 'A FRAME ONE REFRESH LATE AT 120 IS NOT COUNTED',
  },
  {
    id: 'lesson-place-keeps-the-most',
    why: 'Step 3: playing the lesson again from Settings and stopping early does not take a player place back. With the place written as given, the place test must FAIL saying it was taken back.',
    file: 'packages/app/src/lessonPlace.ts',
    mutate: (t) => t.replace('Math.max(done, readChaptersDone(store))', 'done'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/lessonPlace.test.ts',
    expect: 'PLACE IN THE LESSON WAS TAKEN BACK',
  },
  {
    id: 'lesson-chapter-begins-at-a-step',
    why: 'Step 3: a chapter begins at a step of the lesson, named by its id, which no compiler checks. With the check that the step exists switched off, the lesson file test must FAIL saying a chapter that begins nowhere was accepted.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) => t.replace('      if (i < 0) {', '      if (i < -1) {'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/guide.test.ts',
    expect: 'A CHAPTER THAT BEGINS NOWHERE WAS ACCEPTED',
  },
  {
    id: 'guide-later-tap-names-its-button',
    why: 'Step 3: a later tap of a step says a few words, naming the button by the word on it. With every row named as Move, the guide test must FAIL saying a later tap does not say what its button says.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace('params: { action: `action.${row}` }', "params: { action: 'action.move' }"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'A LATER TAP DOES NOT SAY WHAT ITS BUTTON SAYS',
  },
  {
    id: 'title-keeps-the-guided-game',
    why: 'Ruled 16 October 2026: a chapter done is green and can be played again, so Learn to play stays on the title once the lesson or a game has been finished, where it had left. With it drawn only for a phone that has never played, the title test must FAIL saying the guided game has left the title.',
    file: 'packages/ui/src/screens/TitleScreen.tsx',
    mutate: (t) => t.replace('        {onLearn ? (', '        {onLearn && learnFirst ? ('),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/TitleScreen.test.ts',
    expect: 'THE GUIDED GAME HAS LEFT THE TITLE',
  },
  {
    id: 'mode-screen-waits-for-a-second-mode',
    why: 'Section 52: the screen that picks how to play is shown only when there is more than one mode to choose, so that New game is not a tap longer while the standard game is the only one. With it shown for one mode, the mode screen’s test must FAIL saying a screen with one choice is shown on every new game.',
    file: 'packages/ui/src/screens/ModeScreen.tsx',
    mutate: (t) =>
      t.replace(
        'choosableModes(players, modes).length > 1',
        'choosableModes(players, modes).length > 0',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ModeScreen.test.ts',
    expect: 'A SCREEN WITH ONE CHOICE IS SHOWN ON EVERY NEW GAME',
  },
  {
    id: 'full-body-is-drawn-on-the-full-board',
    why: 'Section 83: a body with an organ today’s board does not draw is drawn on the full-body board. With every body read as today’s, the full board’s test must FAIL saying a full body is drawn on today’s board.',
    file: 'packages/ui/src/board/geometry.ts',
    mutate: (t) =>
      t.replace(
        "some((o) => !(o in organTable)) ? 'full' : 'standard'",
        "some((o) => !(o in organTable)) ? 'standard' : 'standard'",
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/board/fullBoard.test.ts',
    expect: 'A FULL BODY IS DRAWN ON TODAY’S BOARD',
  },
  {
    id: 'hidden-modes-only-on-uat',
    why: 'Section 83: the full body, the newborn and the weakened body are offered on UAT only. With them offered on every build, the test must FAIL saying a hidden mode is offered outside UAT.',
    file: 'packages/app/src/uatModes.ts',
    mutate: (t) => t.replace('if (!uat) return MODES;', 'if (!uat && false) return MODES;'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/uatModes.test.ts',
    expect: 'A HIDDEN MODE IS OFFERED OUTSIDE UAT',
  },
  {
    id: 'node-swallow-once-a-turn',
    why: 'Section 83: a lymph node’s own macrophage swallows once a turn, and the body offers it only while it has not. With the offer made whether or not it has eaten, the node test must FAIL saying it was offered twice in a turn.',
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) => t.replace("    if (nodes[lane]?.['ate'] === true) continue;\n", ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/node-offers.test.ts',
    expect: 'IT WAS OFFERED TWICE IN A TURN',
  },
  {
    id: 'node-row-only-with-the-nodes',
    why: 'Section 83: the node’s swallow is a row of the body only in a game that has the nodes as places, so no other game’s rows change. With the row in every game, the node test must FAIL saying a game without the nodes offers it.',
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) => t.replace('if (needs !== undefined && g[needs] === undefined) continue;', ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/node-offers.test.ts',
    expect: 'A GAME WITHOUT THE NODES OFFERS THE NODE’S SWALLOW',
  },
  {
    id: 'unseen-infection-is-hidden-from-the-screens',
    why: 'Section 83: an infection that arrived unseen, with the Eyes damaged, is the unknown pathogen everywhere the screens look, its name in none of what they are given. With an unseen invader handed over as the engine holds it, the test must FAIL saying the screens were told what it is.',
    file: 'packages/session-core/src/unseen.ts',
    mutate: (t) =>
      t.replace(
        "if (typeof o['id'] === 'string' && ids.has(o['id']) && 'disease' in o) return masked(o);",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/hidden-and-body.test.ts',
    expect: 'THE SCREENS WERE TOLD WHAT AN UNSEEN INFECTION IS',
  },
  {
    id: 'unseen-infection-is-not-named-in-the-log',
    why: 'Section 83: a line of the log about an infection nobody can yet tell says the unknown pathogen. With the lines left as the engine wrote them, the test must FAIL saying the log named it.',
    file: 'packages/session-core/src/unseen.ts',
    mutate: (t) => t.replace("return { ...o, msg: maskLine(o['msg'], names) };", 'return o;'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/hidden-and-body.test.ts',
    expect: 'THE LOG NAMED AN UNSEEN INFECTION',
  },
  {
    id: 'conditions-are-in-the-top-bar',
    why: 'Section 83: a weakened body’s long-term conditions are a chip each in the top bar. With the chips left out, the test must FAIL saying the conditions are not in the top bar.',
    file: 'packages/ui/src/play/effects.ts',
    mutate: (t) =>
      t.replace(
        'for (const k of view.queries.conditions ?? []) {',
        'for (const k of [] as string[]) {',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/hidden-and-body.test.ts',
    expect: "A WEAKENED BODY'S CONDITIONS ARE NOT IN THE TOP BAR",
  },
  {
    id: 'queue-q48-outbreak-arrives-unknown-until-named',
    why: 'Queue Q48 (docs/LOOK_PLAN.md section 86): an outbreak’s disease arrives as an unknown infection until the turn it is identified. With the port naming it at once, the queue’s test must FAIL saying turn 1 was not an unknown infection.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        '  if (g.seen[dz] === true) return false;\n  // Named by',
        '  if (g.seen[dz] !== true) return false;\n  // Named by',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'TURN 1 WAS NOT AN UNKNOWN INFECTION',
  },
  {
    id: 'queue-q48-stopped-disease-arrives-no-more',
    why: 'Queue Q48: once the chain of infection is cut, the outbreak’s disease arrives no more. With the port ignoring the stop, the queue’s test must FAIL saying Nipah arrived after it was stopped.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace('    if (stopped) continue;', '    if (stopped && false) continue;'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'NIPAH ARRIVED AFTER IT WAS STOPPED',
  },
  {
    id: 'queue-q49-the-search-goes-a-step-a-turn',
    why: 'Queue Q49 (docs/LOOK_PLAN.md section 87): in an outbreak of a disease new to the body, the clone search goes one step a turn. With the port letting it go twice in a turn, the queue’s test must FAIL saying the search went two steps in one turn.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        'if (slow && g.cloneTurn === g.turn)',
        'if (slow && g.cloneTurn === g.turn && false)',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE CLONE SEARCH WENT TWO STEPS IN ONE TURN',
  },
  {
    id: 'queue-q49-no-vaccine-is-refused',
    why: 'Queue Q49: there is no vaccine against an outbreak disease that has none. With the port making one, the queue’s test must FAIL saying a vaccine was made against Nipah.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        'if (g.outbreak?.arrivals.some((x) => x.dz === dz && x.noVaccine))',
        'if (g.outbreak?.arrivals.some((x) => x.dz === dz && x.noVaccine) && false)',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A VACCINE WAS MADE AGAINST NIPAH',
  },
  {
    id: 'queue-q49-a-new-virus-still-hides',
    why: 'Queue Q49: a disease new to the body in an outbreak is a real virus and hides inside cells, where Pathogen X does not. With the port keeping every novel virus out of cells, the queue’s test must FAIL saying Nipah never hid inside a cell.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) =>
      t.replace(
        'if (iv.novel && !g.outbreak?.arrivals.some((x) => x.dz === iv.disease && x.novel)) return;',
        'if (iv.novel) return;',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'NIPAH NEVER HID INSIDE A CELL',
  },
  {
    id: 'queue-q50-the-killer-t-cell-needs-the-clone',
    why: 'Queue Q50: the Killer T-Cell cannot strike a germ new to the body until its matching clone is found; the NK Cell can. With that gate taken out of the port, the queue’s test must FAIL saying the Killer T-Cell struck it before its clone was found.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) => t.replace('if (iv.novel && g.outbreak && !g.cloneFound) return false;', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'BEFORE ITS CLONE WAS FOUND',
  },
  {
    id: 'queue-q50-a-wrong-guess-rules-it-out',
    why: 'Queue Q50: a wrong guess rules that suspect out. With the port no longer keeping it, the queue’s test must FAIL saying a suspect ruled out was guessed again.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace('        r.ruledOut.push(s);\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A SUSPECT RULED OUT WAS GUESSED AGAIN',
  },
  {
    id: 'queue-q50-tracing-stops-it',
    why: 'Queue Q50: contacts traced stop the outbreak arriving two turns later. With the port setting the stop far off, the queue’s test must FAIL saying tracing did not stop it two turns on.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace('r.traceStop = g.turn + r.traceAfter;', 'r.traceStop = g.turn + r.traceAfter + 9;'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'TRACING DID NOT STOP IT TWO TURNS ON',
  },
  {
    id: 'queue-q50-protecting-cuts-the-chance',
    why: 'Queue Q50: protecting the hospital cuts the outbreak’s chance of arriving. With the port ignoring it, the queue’s test must FAIL saying protecting the hospital spared nobody.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace('const times = r?.protected ? r.protectTimes : 1;', 'const times = 1;'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'PROTECTING THE HOSPITAL SPARED NOBODY',
  },
  {
    id: 'scenario-town-stars-without-a-win',
    why: 'Section 88: the town’s stars are earned whether or not the patient is saved. With the chain-cut star asking for a win, the scenarios test must FAIL saying the town stars are not earned when the patient is lost.',
    file: 'packages/session/src/scenario.ts',
    mutate: (t) =>
      t.replace(
        "return typeof outbreak?.traceStop === 'number' && outbreak.traceStop <= star.turn;",
        "return won && typeof outbreak?.traceStop === 'number' && outbreak.traceStop <= star.turn;",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/scenarios.test.ts',
    expect: 'TOWN STARS NOT EARNED WHEN THE PATIENT IS LOST',
  },
  {
    id: 'scenario-saved-both-is-earned',
    why: 'Section 88: the seventh star is earned by saving the patient and cutting the chain in one game. With it never met, the scenarios test must FAIL saying saved both was not earned.',
    file: 'packages/session/src/scenario.ts',
    mutate: (t) =>
      t.replace(
        "return won && typeof outbreak?.traceStop === 'number' && outbreak.traceStop <= star.turn;",
        'return false;',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/scenarios.test.ts',
    expect: 'SAVED BOTH NOT EARNED',
  },
  {
    id: 'queue-q28-every-cell-sees',
    why: 'FINDINGS #138: a cell that carries no `alive` is alive, and sees a hidden germ it stands with. With only the cells that carry it counted, the queue’s test must FAIL saying the Monocyte did not see it.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace('c.alive !== false && samePlace(iv, c)', 'c.alive && samePlace(iv, c)'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE macrophage STOOD WITH IT AND DID NOT SEE IT',
  },
  {
    id: 'undo-any-move-since-the-last-action',
    why: 'Section 91 (26 December 2026): a plain move after an antibody was refused. With a committing action ending undo for the rest of the turn again, the undo test must FAIL saying a plain move could not be taken back.',
    file: 'packages/session/src/local.ts',
    mutate: (t) =>
      t.replace(
        '      this.takeBack.push(before);',
        "      if (this.barrier !== 'committed') this.takeBack.push(before);",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/undo-rule.test.ts',
    expect: 'A PLAIN MOVE COULD NOT BE TAKEN BACK',
  },
  {
    id: 'undo-restores-the-whole-game',
    why: 'Section 91: taking a move back puts the game back exactly. With the copy missing one thing a move changes, the undo test must FAIL saying it did not.',
    file: 'packages/session/src/local.ts',
    mutate: (t) =>
      t.replace('    this.g = before;', "    this.g = { ...before, ap: this.g['ap'] };"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/undo-rule.test.ts',
    expect: 'TAKING A MOVE BACK DID NOT RESTORE THE GAME',
  },
  {
    id: 'undo-keeps-what-was-shown',
    why: 'Section 91 and queue Q28: a move that shows what an unseen germ is stays made, or undo is a free look. With what is unseen no longer read, the undo test must FAIL saying the look was offered back.',
    file: 'packages/session/src/local.ts',
    mutate: (t) => t.replace('before !== null && unseenIds(this.g) === hidden', 'before !== null'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/undo-rule.test.ts',
    expect: 'A LOOK AT A HIDDEN GERM WAS OFFERED BACK',
  },
  {
    id: 'oval-forecast-is-the-engines',
    why: 'Section 91: the oval board says an organ will be hurt only when it will. With a worm forecast to hurt the organ it settles in, the board test must FAIL saying an organ forecast to be hurt was not.',
    file: 'packages/app/src/oval/model.ts',
    mutate: (t) => t.replace("if (iv.type === 'worm') continue;", ''),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/boards.test.ts',
    expect: 'AN ORGAN FORECAST TO BE HURT WAS NOT',
  },
  {
    id: 'oval-steps-stand-apart',
    why: 'Section 91: the oval board keeps its steps far enough apart to tap. With the rim a plain ellipse, the board test must FAIL saying two steps are too close.',
    file: 'packages/app/src/oval/layouts.ts',
    mutate: (t) => t.replace('cy - 26 * k], 2.5)', 'cy - 26 * k], 1.4)'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/oval/boards.test.ts',
    expect: 'STEPS TOO CLOSE',
  },
  {
    id: 'outbreak-badges-are-kept',
    why: 'Section 88: a badge a game earned is kept on the device and added to. With the store keeping only what was there before, the badges test must FAIL saying a badge earned was not kept.',
    file: 'packages/app/src/badges.ts',
    mutate: (t) =>
      t.replace('const next = [...new Set([...had, ...earned])];', 'const next = [...had];'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/badges.test.ts',
    expect: 'A BADGE EARNED WAS NOT KEPT',
  },
  {
    id: 'outbreak-panel-strikes-a-ruled-out-suspect',
    why: 'Section 88: a suspect ruled out cannot be guessed again from the panel. With every suspect offered, the panel’s test must FAIL saying a suspect ruled out can still be guessed.',
    file: 'packages/ui/src/panels/OutbreakPanel.tsx',
    mutate: (t) => t.replace('o.ruledOut.includes(s) ? (', 'false ? ('),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/OutbreakPanel.test.ts',
    expect: 'A SUSPECT RULED OUT CAN STILL BE GUESSED',
  },
  {
    id: 'outbreak-only-on-uat',
    why: 'Section 86: the real outbreaks are offered on UAT alone. With them offered to every build, the test must FAIL saying an outbreak is offered outside UAT.',
    file: 'packages/app/src/uatModes.ts',
    mutate: (t) =>
      t.replace(
        'return uat ? SCENARIOS.filter((s) => s.offered === true) : [];',
        'return SCENARIOS.filter((s) => s.offered === true || uat);',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/uatModes.test.ts',
    expect: 'AN OUTBREAK IS OFFERED OUTSIDE UAT',
  },
  {
    id: 'outbreak-result-gives-its-sources',
    why: 'Section 86: the result of an outbreak says what really happened and where its figures come from. With that card taken off, the test must FAIL saying the result does not say what happened.',
    file: 'packages/ui/src/screens/ResultScreen.tsx',
    mutate: (t) => t.replace('<div data-result-debrief="" ', '<div data-result-after="" '),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/OutbreaksScreen.test.ts',
    expect: 'THE RESULT OF AN OUTBREAK DOES NOT SAY WHAT HAPPENED',
  },
  {
    id: 'scenario-says-an-unknown-arrival',
    why: 'Section 86: a card an outbreak brings unknown says that nobody yet knows what it is. With the line taken off, the card’s test must FAIL saying an unknown outbreak card does not say so.',
    file: 'packages/ui/src/play/Arrivals.tsx',
    mutate: (t) =>
      t.replace("{...(arrival.unknown === true ? { 'data-arrival-unknown': '' } : {})}", ''),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Arrivals.test.ts',
    expect: 'AN UNKNOWN OUTBREAK CARD DOES NOT SAY SO',
  },
  {
    id: 'new-card-says-the-mother',
    why: 'Section 83: a newborn’s infection from its mother says so on its card. With the line taken off, the card’s test must FAIL saying a card from the mother does not say so.',
    file: 'packages/ui/src/play/Arrivals.tsx',
    mutate: (t) =>
      t.replace(
        '<span data-arrival-mother={arrival.mother}',
        '<span data-arrival-from={arrival.mother}',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Arrivals.test.ts',
    expect: 'A CARD FROM THE MOTHER DOES NOT SAY SO',
  },
  {
    id: 'unlock-locked-pack-needs-the-record',
    why: 'Section 52, the unlock layer: a locked pack is unlocked only when this device’s record names it. With every pack read as unlocked, the unlock test must FAIL saying a locked pack was unlocked without the record.',
    file: 'packages/app/src/unlocks.ts',
    mutate: (t) =>
      t.replace(
        "pack.access === 'free' || unlocks[pack.id] !== undefined",
        "pack.access === 'free' || unlocks[pack.id] === undefined || true",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/unlocks.test.ts',
    expect: 'A LOCKED PACK WAS UNLOCKED WITHOUT THE RECORD',
  },
  {
    id: 'mode-screen-locked-cannot-be-pressed',
    why: 'Section 52, the unlock layer: a mode that plays a pack this device has not unlocked is listed flat and cannot be pressed. With it drawn as any other row, the mode screen’s test must FAIL saying a locked mode can be pressed.',
    file: 'packages/ui/src/screens/ModeScreen.tsx',
    mutate: (t) => t.replace('unavailable={!open}', 'unavailable={false}'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ModeScreen.test.ts',
    expect: 'A LOCKED MODE CAN BE PRESSED',
  },
  {
    id: 'room-refuses-a-mode-it-cannot-play',
    why: 'Section 52, the fourth foundation: a room starts only a mode the content has, offered to a table, of a kind the room builds. With the guard taken out, the room’s test must FAIL saying a room started a mode it cannot play.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "if (!mode || !mode.players.includes('together') || mode.kind !== 'standard')",
        'if (false)',
      ),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'A ROOM STARTED A MODE IT CANNOT PLAY',
  },
  {
    id: 'packs-every-row-in-a-pack',
    why: 'Section 52: every row of the shared tables belongs to exactly one pack, so that a disease, an organ or a cell added later cannot reach every game without a pack claiming it. With the check for a row no pack brings taken out, the packs’ test must FAIL on a disease that belongs to no pack.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) => t.replace('if (!owner.has(row)) {', 'if (false && !owner.has(row)) {'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/packs.test.ts',
    expect: 'refuses a disease that belongs to no pack',
  },
  {
    id: 'chapters-locked-cannot-be-pressed',
    why: 'Ruled 16 October 2026: only the first chapter is playable at first, and each after it only once the one before is done; the rest are not clickable. With a locked chapter drawn as an ordinary button, the chapter screen’s test must FAIL saying a locked chapter can be pressed.',
    file: 'packages/ui/src/screens/ChaptersScreen.tsx',
    mutate: (t) => t.replace("unavailable={state === 'locked'}", 'unavailable={false}'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ChaptersScreen.test.ts',
    expect: 'A LOCKED CHAPTER CAN BE PRESSED',
  },
  {
    id: 'chapters-next-follows-the-done',
    why: 'Ruled 16 October 2026: the chapter after the last one done is the next, orange and playable. With the next counted one too far, the chapter screen’s test must FAIL saying the next chapter is not the one after the last done.',
    file: 'packages/ui/src/screens/ChaptersScreen.tsx',
    mutate: (t) =>
      t.replace("c === done ? 'open' : 'locked'", "c === done + 1 ? 'open' : 'locked'"),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ChaptersScreen.test.ts',
    expect: 'THE NEXT CHAPTER IS NOT THE ONE AFTER THE LAST DONE',
  },
  {
    id: 'chapters-say-what-the-lesson-does-to-a-save',
    why: 'Stage L6: when the lesson’s last chapter ends its game is the player’s, and is saved in place of a game already saved. Settings’ confirm said so until 16 October 2026; the chapters say it now. With the sentence never shown, the chapter screen’s test must FAIL saying the chapters do not say what the lesson does to a saved game.',
    file: 'packages/ui/src/screens/ChaptersScreen.tsx',
    mutate: (t) =>
      t.replace('      {replacesSave ? (', '      {replacesSave && chapters.length < 0 ? ('),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ChaptersScreen.test.ts',
    expect: 'THE CHAPTERS DO NOT SAY WHAT THE LESSON DOES TO A SAVED GAME',
  },
  {
    id: 'guide-count-begins-again-at-a-chapter',
    why: 'Ruled 16 October 2026: the card says "Step 3 of 9", the step of its chapter, where it said the chapter and two bare numbers. With the lesson counted whole, the guide’s test must FAIL saying the count does not begin again at a chapter.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        'const mine = all.filter((b) => b.chapter === here.chapter);',
        'const mine = all.filter((b) => b.chapter >= 0);',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'THE COUNT DOES NOT BEGIN AGAIN AT A CHAPTER',
  },
  {
    id: 'guide-walk-reads-the-count',
    why: 'Ruled 16 October 2026: every card says which step of its chapter it is. The walk counts the cards from its own list of the lesson and reads what each says on the page. With every card given the last word’s count, the walk must FAIL saying a card does not say which step it is.',
    file: 'packages/ui/src/play/PlayScreen.tsx',
    mutate: (t) =>
      t.replace('count={stepText(guide.lesson, beat.id)}', "count={stepText(guide.lesson, 'end')}"),
    gate: 'pnpm guide:walk --build',
    expect: 'THE CARD DOES NOT SAY WHICH STEP IT IS',
  },
  {
    id: 'lesson-show-is-in-the-game',
    why: 'Ruled 16 October 2026: what a card talks about is shown, undimmed. The lesson file names it, and a name that is no cell, or a disease that has not arrived yet, would show nothing. With the check taken off, the lesson file’s test must FAIL saying a card shows what is not in the game.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) =>
      t.replace(
        'if (!cells.includes(x) && !arrived.has(x)) {',
        "if (!cells.includes(x) && !arrived.has(x) && x === '') {",
      ),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/guide.test.ts',
    expect: 'A CARD SHOWS WHAT IS NOT IN THE GAME',
  },
  {
    id: 'guide-shows-what-a-step-acts-on',
    why: 'Ruled 16 October 2026: “when we talk about whooping cough … we should see it clearly”. A step that acts on a disease shows it without the lesson file saying so. With that default taken out, the guide’s test must FAIL saying a step does not show what it acts on.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        "  if ('disease' in step) return [step.disease];\n",
        "  if ('disease' in step) return [];\n",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'A STEP DOES NOT SHOW WHAT IT ACTS ON',
  },
  {
    id: 'guide-walk-finds-what-is-shown',
    why: 'Ruled 16 October 2026: the guide finds what a card talks about by the board’s own hooks. A hook misnamed finds nothing, and the bacterium the sentence is about stays dimmed. With the board’s invader ids put under another name, the walk must FAIL saying a card shows nothing of what it talks about.',
    file: 'packages/ui/src/board/ClayBoard.tsx',
    mutate: (t) => t.replace('      data-invader-ids={', '      data-invader-idz={'),
    gate: 'pnpm guide:walk --build',
    expect: 'THE CARD SHOWS NOTHING OF WHAT IT TALKS ABOUT',
  },
  {
    id: 'guide-walk-shown-is-not-pressable',
    why: 'Ruled 16 October 2026: what is shown is seen, and “should still not be interactable”. Only the lit control’s own button takes a press; the guide swallows every other. With the guide’s cover letting a finger through, the walk must FAIL saying what is shown can be pressed.',
    file: 'packages/ui/src/guide/Spotlight.tsx',
    mutate: (t) =>
      t.replace(
        "<div data-guide-block=\"\" style={{ position: 'fixed', inset: 0, pointerEvents: 'auto' }} />",
        "<div data-guide-block=\"\" style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }} />",
      ),
    gate: 'pnpm guide:walk --build',
    expect: 'WHAT IS SHOWN CAN BE PRESSED',
  },
  {
    id: 'guide-walk-no-ring-left-standing',
    why: 'Found 17 October 2026, on the lesson’s last card: a ring drawn round what one card talks about stayed on the page when the next card talked about nothing, round where Malaria had been. Each card began its count of what is drawn at nothing, so a change to nothing was never drawn. With the count begun at nothing again, the walk must FAIL saying a ring is left on what no card talks about.',
    file: 'packages/ui/src/guide/Spotlight.tsx',
    mutate: (t) =>
      t.replace(
        '    let shownNow: string | undefined;\n',
        "    let shownNow: string | undefined = '';\n",
      ),
    gate: 'pnpm guide:walk --build',
    expect: 'A RING IS LEFT ON WHAT NO CARD TALKS ABOUT',
  },
  {
    id: 'undo-is-hidden',
    why: 'Ruled 17 October 2026: Undo is hidden beneath a switch in code, and kept. With the switch turned on, the frame test must FAIL saying the Undo is on the screen: the hiding is held by a test, and turning it back on is a choice a person makes.',
    file: 'packages/ui/src/play/Frame.tsx',
    mutate: (t) => t.replace('export const UNDO_SHOWN = false;', 'export const UNDO_SHOWN = true;'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Frame.test.ts',
    expect: 'THE UNDO IS ON THE SCREEN',
  },
  {
    id: 'guide-walk-names-a-stuck-beat',
    why: 'Stage L6: the guided game is walked in the built app by pressing only what the guide lights. A beat whose control is not on the page lights nothing, and a player would be left looking at a sentence with nothing to tap. With the hook for the Neutrophil’s NET misnamed, the walk must FAIL naming that beat and saying nothing is lit, and not run on to a time limit.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        "return byCell(view, 'neutrophil', 'net', '', '');",
        "return byCell(view, 'neutrophil', 'nett', '', '');",
      ),
    gate: 'pnpm guide:walk --build',
    expect: 'STUCK at t3.net: nothing on the page is lit',
  },
  {
    id: 'guide-one-card-between-chapters',
    why: 'Gate 2’s polish, piece 4 (LOOK_PLAN §33): two cards stood between chapters, each wanting a tap, the second saying only what the next chapter is about. The card that says a chapter is done now carries that line, and Next chapter goes to the next chapter’s first step. With Next chapter sent to the opening card again, the guide’s test must FAIL saying it does not go to the chapter’s first step.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        "if (pos.at === 'done') return { turn: pos.turn, step: pos.step };",
        "if (pos.at === 'done') return { turn: pos.turn, step: pos.step, at: 'intro' };",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'NEXT CHAPTER DOES NOT GO TO THE CHAPTER',
  },
  {
    id: 'guide-chapter-end-says-the-next',
    why: 'The same change: the opening card a player no longer meets said what the chapter is about, so the card that says the last one is done must say it. With that card saying nothing more, the guide’s test must FAIL saying a chapter’s end does not say what the next is about.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        "alsoKey: pos.at === 'done' ? `guide.chapter.${lesson.chapters[c]?.id ?? ''}.intro` : null,",
        'alsoKey: null,',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'DOES NOT SAY WHAT THE NEXT IS ABOUT',
  },
  {
    id: 'guide-opening-card-is-not-a-step',
    why: 'The same change: a chapter’s opening card is met only from the chapters screen. Counted as a step, a chapter would be Step 1 of 13 from the chapters and Step 2 of 13 after Next chapter. With the opening card put back among the lesson’s counted cards, the guide’s test must FAIL saying it is counted as a step.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        '    chapter = k;\n  };',
        "    chapter = k;\n    out.push({ id: `chapter.${lesson.chapters[k]?.id ?? ''}.intro`, chapter });\n  };",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'OPENING CARD IS COUNTED AS A STEP',
  },
  {
    id: 'guide-walk-chapter-end-says-the-next',
    why: 'The guide’s test holds the model; the page is the walk’s. With the play screen no longer handing the guide’s card its second sentence, the walk must FAIL at the first chapter’s end saying the card does not say what the next chapter is about.',
    file: 'packages/ui/src/play/PlayScreen.tsx',
    mutate: (t) =>
      t.replace('also={beat.alsoKey !== null ? t(beat.alsoKey) : null}', 'also={null}'),
    gate: 'pnpm guide:walk --build',
    expect: 'DOES NOT SAY WHAT THE NEXT CHAPTER IS ABOUT',
  },
  {
    id: 'guide-walk-card-is-read-whole',
    why: 'Gate 2’s polish, piece 4: the card between chapters carries two sentences, and a card whose words run past it has to be scrolled inside itself on a screen where everything else is dimmed. The walk reads how far each card’s content runs past the card. With the card held to 40 px, the walk must FAIL saying a card must be scrolled to be read.',
    file: 'packages/ui/src/guide/Spotlight.tsx',
    mutate: (t) => t.replace('maxHeight: Math.max(96, room - 8),', 'maxHeight: 40,'),
    gate: 'pnpm guide:walk --build',
    expect: 'A CARD MUST BE SCROLLED TO BE READ',
  },
  {
    id: 'pause-quit-asks-nothing',
    why: 'Gate 2’s polish, piece 4 (LOOK_PLAN §33): the menu’s Quit asked for a confirm whose note said the game was saved, a confirm that protected nothing. The row says so under its name and a press quits. With the press opening a question again, the menu’s test must FAIL saying Quit asked before it quit.',
    file: 'packages/ui/src/panels/PauseSheet.tsx',
    mutate: (t) => t.replace('onPress={onQuit}', "onPress={() => setConfirming('leave')}"),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/PauseSheet.quit.test.ts',
    expect: 'QUIT ASKED BEFORE IT QUIT',
  },
  {
    id: 'spread-button-is-quiet',
    why: 'Gate 2’s polish, piece 4: the spread moves on by itself, and a tap on its coral button skipped a beat a newcomer was meant to watch. Coral is kept for a step the player must take. With the spread’s button coral again, the frame’s test must FAIL saying so.',
    file: 'packages/ui/src/play/Frame.tsx',
    mutate: (t) =>
      t.replace(
        "kind={keyName === 'spread' ? 'rest' : keyName === 'endTurnWin' ? 'go' : 'main'}",
        'kind="main"',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Frame.test.ts',
    expect: 'BUTTON IS THE COLOUR OF A STEP TO TAKE',
  },
  {
    id: 'cards-show-next-turn-ap',
    why: 'PR #289: on the new cards after spending all AP, the corner must show next turn’s AP, not 0 left from the turn before.',
    file: 'packages/ui/src/play/turnCues.ts',
    mutate: (t) =>
      t.replace(
        'if ((input.planOpen || input.arrivalsOpen) && input.apNext !== null) {',
        'if (false) {',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/turnCues.test.ts',
    expect: 'AP ON CARDS READ ZERO INSTEAD OF NEXT TURN POOL',
  },
  {
    id: 'win-cue-not-a-turn-early',
    why: 'PR #289: End turn (Win!) must only show when turn > maxTurn, matching spread.ts, never a turn before.',
    file: 'packages/ui/src/play/turnCues.ts',
    mutate: (t) => t.replace('turn > maxTurn &&', 'turn >= maxTurn &&'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/turnCues.test.ts',
    expect: 'WIN BUTTON SHOWN A TURN TOO EARLY',
  },
  {
    id: 'entry-labels-distinct-from-organs',
    why: 'PR #289: standalone Gut and Blood entry coins must stay distinct from the Gut organ and Bloodstream.',
    file: 'packages/ui/src/names.ts',
    mutate: (t) => t.replace("if (lane === 'gut') return t('route.entry.gut');", ''),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/turnCues.test.ts',
    expect: 'GUT ENTRY LABEL MATCHES PLAIN ORGAN NAME',
  },
  {
    id: 'inspect-sheet-gathers-what-is-alike',
    why: 'Gate 2’s polish, piece 4: six Tuberculosis after division were six identical rows, 468 px inside a 218 px middle. Invaders alike in everything their row says and offers are one row with their number. With nothing gathered, the sheet’s test must FAIL saying six alike are not one row.',
    file: 'packages/ui/src/panels/InspectSheet.tsx',
    mutate: (t) =>
      t.replace('if (group) group.count += 1;', 'if (group && group.count < 0) group.count += 1;'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/InspectSheet.test.ts',
    expect: 'SIX ALIKE ARE NOT ONE ROW',
  },
  {
    id: 'inspect-sheet-keeps-apart-what-differs',
    why: 'The other half of the same rule: a row that gathered too much would hide the one difference a player has to act on. With the coat left out of what makes two invaders alike, the sheet’s test must FAIL saying a coated one is counted with the uncoated.',
    file: 'packages/ui/src/panels/InspectSheet.tsx',
    mutate: (t) => t.replace('      iv.coated,\n', ''),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/InspectSheet.test.ts',
    expect: 'A COATED ONE IS COUNTED WITH THE UNCOATED',
  },
  {
    id: 'sr-walk-a-layer-hides-what-is-behind',
    why: 'Screen reader support, ruled 25 November 2026 (LOOK_PLAN §36): a dialog, the menu, a card and the messages cover the screen, but a screen reader reads the page’s elements and not what covers what, so behind the menu it went on reading the board and End turn, and could press them. A layer now makes everything else inert while it is up. With nothing made inert, the screen reader’s walk must FAIL saying what is behind a layer is read.',
    file: 'packages/ui/src/nav/modal.ts',
    mutate: (t) => t.replace('    el.inert = true;\n', '    el.inert = false;\n'),
    gate: 'pnpm sr:walk --build',
    expect: 'WHAT IS BEHIND A LAYER IS READ',
  },
  {
    id: 'sr-walk-focus-goes-to-the-layer',
    why: 'The same ruling: a screen reader announces a dialog when focus moves into it, and says nothing when a dialog is only drawn. With focus left where it was, the walk must FAIL saying focus is not in the layer.',
    file: 'packages/ui/src/nav/modal.ts',
    mutate: (t) => t.replace('    layer.focus({ preventScroll: true });\n', ''),
    gate: 'pnpm sr:walk --build',
    expect: 'FOCUS IS NOT IN THE LAYER',
  },
  {
    id: 'sr-walk-the-turn-is-said-in-words',
    why: 'The same ruling: the top bar’s "3/15" is read by a screen reader as "three slash fifteen". The figure is hidden from it and the turn said in words beside it. With the figure read again, the walk must FAIL saying the turn is not said in words.',
    file: 'packages/ui/src/play/Frame.tsx',
    mutate: (t) => t.replace('<span data-turn="" aria-hidden="true">', '<span data-turn="">'),
    gate: 'pnpm sr:walk --build',
    expect: 'THE TURN IS NOT SAID IN WORDS',
  },
  {
    id: 'sr-walk-a-new-card-says-what-it-shows',
    why: 'The same ruling: a new card’s label of "About Nipah" replaced everything on the card for a screen reader, which was told neither its class nor where it came in. With the class left out of the card’s name, the walk must FAIL saying a new card does not say what it shows.',
    file: 'packages/ui/src/play/Arrivals.tsx',
    mutate: (t) => t.replace("family !== '' ? familyDisplayName(family) : '',", "'',"),
    gate: 'pnpm sr:walk --build',
    expect: 'A NEW CARD DOES NOT SAY WHAT IT SHOWS',
  },
  {
    id: 'sr-walk-the-goal-is-on-turn-1',
    why: 'Gate 2’s polish, piece 3, ruled 24 and 25 November 2026 (LOOK_PLAN §37): a new game opened on a dialog to be answered before anything could be seen. Its three sentences are on turn 1’s middle card now, beside the new cards. With that card saying nothing of the goal, the walk must FAIL saying the goal is not read on turn 1.',
    file: 'packages/ui/src/play/PlayScreen.tsx',
    mutate: (t) =>
      t.replace("const firstTurn = Number(game['turn']) === 1;", 'const firstTurn = false;'),
    gate: 'pnpm sr:walk --build',
    expect: 'THE GOAL IS NOT READ ON TURN 1',
  },
  {
    id: 'sr-walk-planning-is-folded-alone',
    why: 'The same ruling: alone, planning was one more stop on every turn, between the new cards and the board. The cards’ button begins the command stage now; together, planning stays, being where the captain hands out the points. With the fold taken off, the walk must FAIL saying planning is not folded away.',
    file: 'packages/ui/src/play/PlayScreen.tsx',
    mutate: (t) => t.replace('const folded = !p.together;', 'const folded = false;'),
    gate: 'pnpm sr:walk --build',
    expect: 'PLANNING IS NOT FOLDED AWAY',
  },
  {
    id: 'sr-walk-the-body-tile-draws-the-body',
    why: 'The same ruling: the body seen from outside, which planning drew, is the Body tile’s now, in the play area with the panel of antivenom and vaccines below. With the figure not drawn there, the walk must FAIL saying the Body tile does not draw the body.',
    file: 'packages/ui/src/play/PlayScreen.tsx',
    mutate: (t) =>
      t.replace(
        "  const bodyFigure =\n    drawer === 'body' &&",
        "  const bodyFigure =\n    false &&\n    drawer === 'body' &&",
      ),
    gate: 'pnpm sr:walk --build',
    expect: 'THE BODY TILE DOES NOT DRAW THE BODY',
  },
  {
    id: 'sr-walk-what-an-action-did-is-said',
    why: 'Screen reader support, its second part (LOOK_PLAN §38): a sighted player sees what a tap did on the board; a screen reader is told nothing of the pictures, so the log’s new lines are said. With them never said, the walk must FAIL saying what an action did is not said.',
    file: 'packages/ui/src/play/Announcer.tsx',
    mutate: (t) => t.replace('if (fresh.length > 0) say(', 'if (fresh.length < 0) say('),
    gate: 'pnpm sr:walk --build',
    expect: 'WHAT AN ACTION DID IS NOT SAID',
  },
  {
    id: 'sr-walk-the-spread-is-said',
    why: 'The same part: the spread is watched on the board, beat by beat. Each beat’s name is said as it is shown. With the beats never said, the walk must FAIL saying the spread is not said.',
    file: 'packages/ui/src/play/Announcer.tsx',
    mutate: (t) =>
      t.replace(
        'if (frame !== null) say(engineText(frame.label));',
        'if (frame === undefined) say(engineText(frame.label));',
      ),
    gate: 'pnpm sr:walk --build',
    expect: 'THE SPREAD IS NOT SAID',
  },
  {
    id: 'sr-walk-nothing-is-said-as-a-game-opens',
    why: 'The other half: what is in the log when a game opens, new or resumed, was not just done, and saying it would tell a screen reader of moves nobody made. With the first view compared against nothing as if it were new, the walk must FAIL saying a game that opens is said to have done something.',
    file: 'packages/ui/src/play/Announcer.tsx',
    mutate: (t) =>
      t
        .replace('    if (before === null || spreadEnded) return;', '    if (spreadEnded) return;')
        .replace(
          'const fresh = newLines(before, lines);',
          'const fresh = newLines(before ?? [], lines);',
        ),
    gate: 'pnpm sr:walk --build',
    expect: 'A GAME THAT OPENS IS SAID TO HAVE DONE SOMETHING',
  },
  {
    id: 'announcer-finds-what-is-new',
    why: 'The same part: the engine’s log is newest first and kept to a length, so what an action added stands before where the log stood. Found wrong, a screen reader is told an old line again. With the search starting a line late, the announcer’s test must FAIL saying the new lines are not found.',
    file: 'packages/ui/src/play/Announcer.tsx',
    mutate: (t) =>
      t.replace(
        'for (let k = 0; k + probe.length <= now.length; k += 1) {',
        'for (let k = 1; k + probe.length <= now.length; k += 1) {',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Announcer.test.ts',
    expect: 'THE NEW LINES ARE NOT FOUND',
  },
  {
    id: 'sr-walk-the-board-is-a-list',
    why: 'Screen reader support, its third part (LOOK_PLAN §39): the board is pictures and a tap on it is read by where the finger lands, so a screen reader could not play on it. Beside it, not seen, is the same board as a list of places with what stands on each. With the places left out, the walk must FAIL saying the board is not a list.',
    file: 'packages/ui/src/play/BoardList.tsx',
    mutate: (t) =>
      t.replace(
        '{[...places.values()].map((p) => (',
        '{[...places.values()].slice(0, 0).map((p) => (',
      ),
    gate: 'pnpm sr:walk --build',
    expect: 'THE BOARD IS NOT A LIST',
  },
  {
    id: 'sr-walk-a-cell-moves-by-the-list',
    why: 'The same part: with a piece in hand, its moves glow on steps that are not buttons. The list makes each a button that moves there. With the moves left out, the walk must FAIL saying a cell’s moves are not buttons.',
    file: 'packages/ui/src/play/BoardList.tsx',
    mutate: (t) =>
      t.replace(
        "const moves = targets.filter((tg) => tg.kind === 'move' || tg.kind === 'hop');",
        'const moves: BoardTarget[] = [];',
      ),
    gate: 'pnpm sr:walk --build',
    expect: "A CELL'S MOVES ARE NOT BUTTONS",
  },
  {
    id: 'guide-walk-hindi-in-the-bundled-face',
    why: 'The Hindi edition’s own face is bundled (ruled 25 November 2026, LOOK_PLAN §34). A face that fails to load is an error nowhere: the words are drawn in whatever the machine has, and look right on any PC with a Devanagari font. The Hindi walk asks Chrome which fonts drew the title’s button. With the face declared under a name the kit does not ask for, the walk must FAIL saying Hindi is not drawn in the bundled face.',
    file: 'packages/app/index.html',
    mutate: (t) =>
      t.replace("font-family: 'Noto Sans Devanagari';", "font-family: 'Noto Sans Devanagarx';"),
    gate: 'pnpm guide:walk --build --lang hi',
    expect: 'HINDI IS NOT DRAWN IN THE BUNDLED FACE',
  },
  {
    id: 'engulf-is-chip-only-when-it-wounds',
    why: 'FINDINGS #114: the Monocyte’s engulf is worded Chip on a fungus or a parasite, because it wounds them; but on the target’s last hit point it kills, the engine’s log says engulfed, and a parasite is only ever offered on its last hit point. With the word chosen by the kind of target alone again, the test must FAIL saying the row says Chip for a kill.',
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) => t.replace(' && (hp === null || hp > 1))', ')'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/engulf-word.test.ts',
    expect: 'THE ROW SAYS CHIP FOR A KILL',
  },
  {
    id: 'guide-lets-go-when-the-game-parts',
    why: 'Stage L6: the guide moves on only when the engine has accepted exactly the step the lesson asked for. When it accepts something else the player and the lesson have parted, and a guide that stayed would light a step the game is no longer at. With the guide staying where it is on an action it did not ask for, its test must FAIL saying the guide did not let go.',
    file: 'packages/ui/src/guide/model.ts',
    mutate: (t) =>
      t.replace(
        "  if (!expected || !sameAction(expected, sent)) return { kind: 'parted' };",
        "  if (!expected || !sameAction(expected, sent)) return { kind: 'stay' };",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'THE GUIDE DID NOT LET GO',
  },
  {
    id: 'guide-every-beat-has-its-sentence',
    why: 'Stage L6: a beat’s sentence is found by a key built from the step’s name, which no compiler checks, so a step renamed in the lesson would show its key in brackets to a newcomer. With one sentence’s key changed, the guide’s test must FAIL naming the beat that has none.',
    file: 'packages/content/src/i18n/en/ui.json',
    mutate: (t) => t.replace('"guide.t3.net":', '"guide.t3.nett":'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'A BEAT OF THE LESSON HAS NO SENTENCE: guide.t3.net',
  },
  {
    id: 'guide-light-is-on-what-is-seen',
    why: 'Stage L6: the guide rings what can be seen of the control it lights. A row of actions cut off by the middle, which scrolls, has a rectangle that runs on over the tiles below, and ringed whole the light stood over a tile it did not light: at 200% text the Gate 1 audit could not tell which was lit. With the light put round the control’s whole rectangle again, its test must FAIL saying the light stands over a control it does not light.',
    file: 'packages/ui/src/guide/box.ts',
    mutate: (t) => t.replace('  const r = seenPart(own, clips) ?? own;', '  const r = own;'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/guide/box.test.ts',
    expect: 'THE LIGHT STANDS OVER A CONTROL IT DOES NOT LIGHT',
  },
  {
    id: 'differences-worm-start-is-the-engines',
    why: 'Stage L6: the card of the main differences says where a worm starts on each difficulty, and that is a rule the engine has written in itself, so the screens keep a table of which sentence each difficulty gets. A second copy of a rule drifts. With Normal’s worm said to start at the far end of its branch, the test that plays a game on each difficulty must FAIL saying what the card says and where the engine put the worm.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) => t.replace("  normal: 'half',", "  normal: 'far',"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE CARD SAYS A WORM STARTS "far" ON normal',
  },
  {
    id: 'differences-memory-is-the-engines',
    why: 'Stage L6: the card says what makes the body remember a disease on each difficulty, and on Hard that using the memory costs an Action Point. With Hard said to be as Normal, where using it is free, the test that vaccinates and then uses the memory on each difficulty must FAIL saying what the card says and what the engine did.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) => t.replace("  hard: 'vaccineCosts',", "  hard: 'vaccine',"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE CARD SAYS MEMORY COMES FROM "vaccine" ON hard, AND THE ENGINE DOES: vaccineCosts',
  },
  {
    id: 'differences-numbers-are-the-engines',
    why: 'Stage L6: four rows of the card are numbers read from the content pack’s tables. A row that read the wrong table would show a number, and a wrong one. With the store’s row reading the Action Points’ table, the test that asks the engine for a store’s cap on each difficulty must FAIL on that row.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) => t.replace('({ n: AB_CAP_FAM_BY_DIFF[d] })', '({ n: DIFF[d].ap })'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'the most one store holds',
  },
  {
    id: 'differences-cards-are-the-dies',
    why: 'Stage L6: the card says how many new infections a turn brings, read off the die’s table. With the most read one too high, the test that draws a turn on each face of the die on each difficulty must FAIL on the most a turn brings.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace('  const most = Math.max(...table);', '  const most = Math.max(...table) + 1;'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'the most a turn brings',
  },
  {
    id: 'differences-antivenom-is-the-engines',
    why: 'Stage L6: the table of what changes says how many doses of antivenom a game starts with, which the engine has written in itself. With Normal said to start with 2, the test that asks a new game on each difficulty must FAIL saying what the table says and what the game starts with.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        '  training: 2,\n  normal: 1,\n  hard: 0,',
        '  training: 2,\n  normal: 2,\n  hard: 0,',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE TABLE SAYS 2 DOSES OF ANTIVENOM ON normal, AND THE GAME STARTS WITH 1',
  },
  {
    id: 'differences-division-is-the-engines',
    why: 'Stage L6: the table says on which rolls an uncoated bacterium divides. With Normal said to divide on 1 or 2, as Easy does, the test that runs a spread on each face of the die on each difficulty must FAIL saying what the table says and what the engine made.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        "  training: 2,\n  normal: 3,\n  hard: 'always',",
        "  training: 2,\n  normal: 2,\n  hard: 'always',",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect:
      'THE TABLE SAYS A BACTERIUM ON normal MAKES 1,1,0,0,0,0 COPIES ON THE SIX FACES, AND THE ENGINE MADE 1,1,1,0,0,0',
  },
  {
    id: 'differences-organ-is-the-engines',
    why: 'Stage L6: the table says a hurt organ never heals on Hard. With Hard said to heal, the test that hurts the lungs and lets the turns pass on each difficulty must FAIL saying what the table says and where the engine left the lungs.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        '  training: true,\n  normal: true,\n  hard: false,\n};\n\n/** Does an uncoated invader',
        '  training: true,\n  normal: true,\n  hard: true,\n};\n\n/** Does an uncoated invader',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE TABLE SAYS A HURT ORGAN HEALS ON hard, AND THE ENGINE LEFT THE LUNGS AT 2 OF 3',
  },
  {
    id: 'differences-lymph-is-the-engines',
    why: 'Stage L6: the table says infections spread along the lymph on Hard alone. With Normal said to spread too, the test that puts a virus at a lymph node and runs a spread on each face on each difficulty must FAIL saying what the table says and what the engine did.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        '  training: null,\n  normal: null,\n  hard: 2,',
        '  training: null,\n  normal: 2,\n  hard: 2,',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect:
      'THE TABLE SAYS AN INFECTION ON normal SPREADS BY THE LYMPH ON [true,true,false,false,false,false]',
  },
  {
    id: 'differences-produce-is-the-engines',
    why: 'Stage L6: the table says practice against one class adds an antibody on Easy alone, and that antigens presented raise what a Produce makes on Easy and Normal. With practice said to add on Normal too, the test that asks the engine what a Produce makes must FAIL saying what the table says.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        '  training: true,\n  normal: false,\n  hard: false,',
        '  training: true,\n  normal: true,\n  hard: false,',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE TABLE SAYS PRACTICE ADDS ON normal, AND THE ENGINE MADE 3 THEN 3',
  },
  {
    id: 'differences-pathogen-x-is-the-engines',
    why: 'Stage L6: the table says in how many games of ten Pathogen X is due. With Normal said to be 5 in 10, the test that starts 4,000 seeded games on each difficulty must FAIL on the share that had it.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        '  training: 2,\n  normal: 6,\n  hard: 10,',
        '  training: 2,\n  normal: 5,\n  hard: 10,',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'of 4000 games',
  },
  {
    id: 'differences-range-is-the-engines',
    why: 'Stage L6: the table says the Killer T-Cell’s range. With that row reading the antibody store’s table, the test that puts a hidden virus one to five steps out on each difficulty must FAIL on a step the engine does not reach.',
    file: 'packages/ui/src/screens/difficultyFacts.ts',
    mutate: (t) =>
      t.replace(
        "row('range', (d): DifferenceCell => ({ n: SNIPE_RANGE_BY_DIFF[d] }))",
        "row('range', (d): DifferenceCell => ({ n: AB_CAP_FAM_BY_DIFF[d] }))",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: '4 steps out',
  },
  {
    id: 'differences-table-is-whole',
    why: 'Stage L6, ruled 2 October 2026: the table of what changes holds every place the engine reads the difficulty, and a test counts those places in the engine’s source so that a new one cannot arrive unseen. With one more read of the difficulty written into the engine, changing nothing it does, the count must FAIL asking whether the new one is on the table.',
    file: 'packages/engine/src/effects.ts',
    mutate: (t) =>
      t.replace(
        "      g.difficulty === 'training' &&\n",
        "      g.difficulty === 'training' &&\n      g.difficulty !== 'hard' &&\n",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/differences.test.ts',
    expect: 'THE ENGINE READS THE DIFFICULTY SOMEWHERE THE TABLE WAS NOT WRITTEN FROM',
  },
  {
    id: 'result-says-what-changes-after-easy',
    why: 'Stage L6, ruled 2 October 2026: the guided game ends as a game on Easy, and the result of a game on Easy is where its player is told that Normal and Hard differ. With the card shown after a game on Hard and not on Easy, the result’s test must FAIL saying the result of a game on Easy does not say what changes.',
    file: 'packages/ui/src/screens/ResultScreen.tsx',
    mutate: (t) =>
      t.replace(
        "{difficulty === 'training' && scenario === null ? (",
        "{difficulty === 'hard' && scenario === null ? (",
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/ResultScreen.test.ts',
    expect: 'THE RESULT OF A GAME ON EASY DOES NOT SAY WHAT CHANGES',
  },
  {
    id: 'moves-are-one-list',
    why: 'FINDINGS #113: a resident’s Recall, a rule since queue Q6, had no button on the play screen, because the screens’ own list of moves was not the session’s, and a button offer that is not on it is drawn nowhere. The two lists are held together. With Recall taken off the screens’ list again, the test must FAIL saying they disagree.',
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) => t.replace("  'resmove',\n  'resrecall',\n]);", "  'resmove',\n]);"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/guide.test.ts',
    expect: 'THE SCREENS AND THE SESSION DISAGREE ABOUT WHAT A MOVE IS',
  },
  {
    id: 'top-bar-menu-at-start-turn-at-end',
    why: 'Ruled 16 October 2026: the top bar is the menu at its start, what is in force between, and the turn at its end, so that the banner has all the room between them; the Action Points and the messages are in the play area’s corners. With the menu taken out of the bar, the frame test must FAIL saying the menu is not at its start.',
    file: 'packages/ui/src/play/Frame.tsx',
    mutate: (t) => t.replace('        {menu}\n      </span>', '      </span>'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Frame.test.ts',
    expect: 'THE MENU IS NOT AT THE TOP BAR',
  },
  {
    id: 'guide-ring-takes-in-the-edge',
    why: 'Ruled 16 October 2026, after he played the lesson: a ringed button looked sunken. A kit button stands on a lip drawn below its own box, and the ring cut across it. With the lip no longer read, the ring test must FAIL saying the ring cuts across the button’s edge.',
    file: 'packages/ui/src/guide/box.ts',
    mutate: (t) =>
      t.replace(
        'if (blur === 0) below = Math.max(below, y + spread);',
        'if (blur === 0) below = Math.max(below, 0);',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/guide/box.test.ts',
    expect: 'THE RING CUTS ACROSS THE BUTTON',
  },
  {
    id: 'guide-ring-reads-a-measured-rectangle',
    why: 'Found building the tight ring, 16 October 2026: a browser’s rectangle keeps its edges on its prototype, so spreading it gives an empty object, and the first build drew its ring at no place at all while a test of plain rectangles passed. With the rectangle spread again, the ring test must FAIL saying the ring is at no place.',
    file: 'packages/ui/src/guide/box.ts',
    mutate: (t) =>
      t.replace('    left: own.left,\n    top: own.top,\n    right: own.right,\n', '    ...own,\n'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/guide/box.test.ts',
    expect: 'THE RING IS AT NO PLACE',
  },
  {
    id: 'guide-hole-is-the-rings-shape',
    why: 'Found 16 October 2026: four panes round a rectangle left the corners of a round control clear, light squares round a round ring. The dimming has a hole in the ring’s own rounded shape for each thing lit or shown. With the corner no longer kept to the hole’s size, the test must FAIL saying the hole is not the ring’s shape.',
    file: 'packages/ui/src/guide/box.ts',
    mutate: (t) =>
      t.replace('Math.max(0, Math.min(radius, b.width / 2, b.height / 2))', 'Math.max(0, radius)'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/guide/box.test.ts',
    expect: 'THE HOLE IS NOT THE RING',
  },
  {
    id: 'frame-pips-show-what-is-left',
    why: 'Stage L4: the Action Points are drawn as pips. Since 16 October 2026 they stand in the play area’s corner as a number, and their sheet shows the pips. A row of pips that lit them all would say a full turn’s points were left when none were. With every pip lit, the frame test must FAIL naming a count.',
    file: 'packages/ui/src/panels/ApTerms.tsx',
    mutate: (t) => t.replace('have={pips.have}', 'have={Math.max(pips.of, pips.have)}'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE PIPS DO NOT SHOW WHAT IS LEFT',
  },
  {
    id: 'clay-page-and-blender-agree',
    why: 'Stage L4: the board is a picture Blender rendered with a margin round it, and the page lays every piece over that picture with the same margin. If the two numbers drift, every piece stands beside its step, and nothing else would say so. With the page given another margin, the board test must FAIL naming the number.',
    file: 'packages/ui/src/board/clay.ts',
    mutate: (t) => t.replace('export const CLAY_PAD = 24;', 'export const CLAY_PAD = 15;'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE PAGE AND BLENDER DISAGREE: CLAY_PAD',
  },
  {
    id: 'clay-every-disease-has-a-picture',
    why: 'Stage L4: a piece is drawn by its kind and its antigen class. A disease whose pair has no picture would be drawn as the unknown piece, which is a quiet falsehood. With one picture taken out of the list, the test must FAIL naming a disease that lost its picture.',
    file: 'packages/ui/src/board/clay.ts',
    mutate: (t) => t.replace("  'fungus-EUK',\n", ''),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'CLAY PIECE: Mucormycosis',
  },
  {
    id: 'clay-no-words-on-the-board',
    why: 'Stage L4, ruled 1 October 2026: no words on the board; a name is its picture’s label and is said on the card. A test that only looked at an empty board would pass any board. With a word written beside a count, the test must FAIL quoting what is written.',
    file: 'packages/ui/src/board/ClayBoard.tsx',
    mutate: (t) => t.replace('          {t.count}\n', '          {t.count} here\n'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'THE BOARD HAS WORDS ON IT',
  },
  {
    id: 'clay-board-art-in-the-worker',
    why: 'Stage L4: the board is drawn in Clay, so its pictures are part of what the game needs with no network. If the service worker did not store them, the game would open offline to a board with nothing on it. With the board’s pictures left out of the worker’s list, the build test must FAIL naming one.',
    file: 'packages/app/vite.config.ts',
    mutate: (t) => t.replace("  'art/clay/board/*@3x.webp',\n", "  'art/clay/nothing/*',\n"),
    gate: 'pnpm --filter @immunity-wars/app test',
    expect: 'THE WORKER DOES NOT STORE THE BOARD',
  },
  {
    id: 'clay-board-read-where-geometry-says',
    why: 'Stage L4: the gate holds the board’s routes, branches and steps to 3:1 by reading the picture at the places geometry.json gives, with the margin Blender drew. A gate that read the wrong places would be measuring bare board and calling it a route, or passing a board with no routes. With the margin changed, the places are wrong and the check must FAIL.',
    file: 'tools/art-pipeline/clay/board.py',
    mutate: (t) => t.replace('\nPAD = 24\n', '\nPAD = 60\n'),
    gate: 'pnpm art:clay:check',
    expect: 'table/board',
  },
  {
    id: 'start-check-refuses',
    why: 'FINDINGS #92, ruled 26 September 2026: a build that does not start is never deployed. The React split made the app throw as it loaded, and every other check passed it; a build that throws as it loads must be refused. (Also measured by hand against the real split build, which it refused with React error #527.)',
    file: 'packages/app/src/main.tsx',
    mutate: (t) => `throw new Error('start-check control: this build does not start');\n${t}`,
    gate: 'pnpm start:check --build',
    expect: 'DID NOT START',
  },
  {
    id: 'start-check-words-free',
    why: 'The check waits for the title itself, not for its words. A check that looked for "New game" would refuse the Hindi edition, a committed grant deliverable, and every rewording after it.',
    file: 'packages/content/src/i18n/en/ui.json',
    mutate: (t) => t.replace('"title.newGame": "New game"', '"title.newGame": "नया खेल"'),
    gate: 'pnpm start:check --build',
    expect: '(unused — mustPass control)',
    mustPass: true,
  },
  {
    id: 'body-drawer-captain-only',
    why: "Ruled 26 September 2026, after the P3.6 session: played together, the Body drawer is the captain's alone. A perspective that gave the body to every player would show it to a player who is neither captain nor B-Cell, as it did in the session.",
    file: 'packages/ui/src/play/table.ts',
    mutate: (t) => t.replace('body: room.captain === me,', 'body: true,'),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'are Cells alone for a player who is neither',
  },
  {
    id: 'antibodies-drawer-bcell-only',
    why: "Ruled the same day: the Antibodies drawer, where antibodies are produced, is the B-Cell's player's alone. Offered to every player, the captain without the B-Cell would have it.",
    file: 'packages/ui/src/play/table.ts',
    mutate: (t) =>
      t.replace("if (seats.mine('bcell')) tabs.push('antibodies');", "tabs.push('antibodies');"),
    gate: 'pnpm --filter @immunity-wars/ui test',
    expect: 'are Cells and the Body for the captain',
  },
  {
    id: 'body-rings-captain-only',
    why: "The memory response and antivenom are offered as rings on the board as well as in the Body drawer, so hiding the drawer alone would have left them to every player (FINDINGS #94). With nothing selected, anyone but the captain is offered none of the body's actions.",
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) =>
      t.replace(
        '  if (!cell && !resident) return seats.body ? bodyOffers(view) : NO_BODY;',
        '  if (!cell && !resident) return bodyOffers(view);',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests test',
    expect: 'none of them to anyone else',
  },
  {
    id: 'start-needs-pieces',
    why: 'Ruled 26 September 2026, after the P3.6 session: the game starts only when every connected player but the captain holds a piece. Without the rule a player with none is in the game with nothing to command, and Action Points they cannot spend.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      if (unseated) return reject(room, msg.ref, 'someoneUnseated', unseated.name);\n",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'refuses the start while a connected player other than the captain holds none',
  },
  {
    id: 'room-cap-15',
    why: 'Ruled the same day: a room holds at most fifteen. Until then there was no limit, so a code shared widely could fill a room without end.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      if (room.members.length >= most) return reject(room, msg.ref, 'roomFull');\n",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'admits the fifteenth and refuses the sixteenth',
  },
  {
    id: 'away-pieceless-left-out',
    why: 'A player away and holding nothing when the game starts is left out of it. Kept in, they would be a player with nothing, and counting them before the start would let one closed app keep a room from ever starting.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        '      const players = room1.members.filter((m) => m.connected || m.seats.length > 0);',
        '      const players = room1.members;',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'leaves out a player who is away and holds nothing',
  },
  {
    id: 'engine-undo-refunds-budget',
    why: "DEVIATIONS #8, ruled 27 September 2026: played together, undo gives the player's Action Points back. Legacy's snapshot did not hold the budgets, so an undo returned the piece and kept the point spent.",
    file: 'packages/engine/src/view.ts',
    mutate: (t) =>
      t.replace('    ...(g.multiplayer ? { apBudget: clone(g.apBudget) } : {}),\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/undo-budget.test.ts',
    expect: "the port's gives it back",
  },
  {
    id: 'engine-undo-budget-together-only',
    why: "DEVIATIONS #8's confinement: the budgets are saved in a snapshot only in a game played together. Saved alone as well, every single-player snapshot would differ from legacy's.",
    file: 'packages/engine/src/view.ts',
    mutate: (t) =>
      t.replace(
        '    ...(g.multiplayer ? { apBudget: clone(g.apBudget) } : {}),',
        '    apBudget: clone(g.apBudget),',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/undo-budget.test.ts',
    expect: 'never alone',
  },
  {
    id: 'coverage-rule-a-arm-precise',
    why: "FINDINGS #97: the coverage gate's rule A decided by the LINE, so arms that only shared a line with a `??` were excluded as defensive: a live left operand (ap.ts:31), a ternary's else, and an `||` between two real alternatives (simulate.ts:167). It decides by the operator that led to the arm now; an `||` is a fallback only before a literal.",
    file: 'tests/equivalence/src/rule-a.ts',
    mutate: (t) =>
      t.replace(
        "(a.op === '??' || (a.op === '||' && LITERAL.test(a.span)))",
        "(a.op === '??' || a.op === '||')",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/rule-a.test.ts',
    expect: 'keeps an || that is a real alternative',
  },
  {
    id: 'engine-mp-arms-held-to-legacy',
    why: "The multiplayer arms Phase 3 owed are held to legacy byte for byte (multiplayer-arms.test.ts). A port that said '1 Action Points' at a pool of one would differ from legacy in its log, the one arm reached only by a constructed state.",
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace("Action Point${pool === 1 ? '' : 's'}", 'Action Points'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/multiplayer-arms.test.ts',
    expect: 'singular, when the pool is exactly one',
  },
  {
    id: 'engine-spendap-no-player',
    why: 'DEVIATIONS #9, ruled 30 September 2026: the port\'s spendAP writes no budget for no player, where legacy writes one named "null". A port without its guard would match legacy there, and the ruled difference would be gone unseen unless the two cases pinning it (multiplayer-arms.test.ts) said so.',
    file: 'packages/engine/src/ap.ts',
    mutate: (t) => t.replace('  if (pid == null) return;\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/multiplayer-arms.test.ts',
    expect: 'the port writes nothing',
  },
  {
    id: 'selftest-inert-on-every-verify',
    why: 'FINDINGS #100: a control whose mutation matches nothing checks nothing, and room-no-ref-in-view was that for five days, because only a full run noticed. --inert runs on every verify; a line reworded under a control, the same meaning in other words, must turn it red.',
    file: 'packages/engine/src/ap.ts',
    mutate: (t) =>
      t.replace(
        '  if (pid == null) return;\n',
        '  if (pid === null || pid === undefined) return;\n',
      ),
    gate: 'pnpm -s ci:selftest:inert',
    expect: 'engine-spendap-no-player THE MUTATION DID NOTHING',
  },
  {
    id: 'update-reload-after-switch',
    why: 'FINDINGS #93, Update now ruled 28 September 2026: the page must reload AFTER the newer version has taken over. A reload first brings the older version back, which is the failure of the P3.6 morning.',
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) =>
      t.replace(
        '  const outcome = await takeNewerWorker(container, timeoutMs);\n  reload();\n',
        '  reload();\n  const outcome = await takeNewerWorker(container, timeoutMs);\n',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/serviceWorker.test.ts',
    expect: 'and the reload comes after it has',
  },
  {
    id: 'update-only-for-version',
    why: 'FINDINGS #93: Update now answers one refusal, the versions differing. Offered under any other, it would reload a phone for nothing and take it out of its room.',
    file: 'packages/ui/src/together/model.ts',
    mutate: (t) =>
      t.replace(
        "export const offersUpdate = (code: string): boolean => code === 'version';",
        "export const offersUpdate = (code: string): boolean => code !== '';",
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/together/model.test.ts',
    expect: 'no other refusal offers it',
  },
  {
    id: 'update-worker-contract',
    why: "FINDINGS #93: the message that tells the newer worker to take over is the plugin's, not ours. The build test holds our message to the worker the build emits, so a message that no longer matches it must turn the build test red.",
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) =>
      t.replace(
        "export const SKIP_WAITING = { type: 'SKIP_WAITING' } as const;",
        "export const SKIP_WAITING = { type: 'SKIP_WAITING_NOW' } as const;",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'which Update now depends on',
  },
  {
    id: 'update-check-reload-alone',
    why: 'FINDINGS #93: the P3.6 morning itself. A button that only reloads the page brings back the older version, because the newer one waits until it is told to take over; the update check must refuse it.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        '  void updateNow(browserUpdates(), () => window.location.reload());',
        '  void browserUpdates;\n  void updateNow;\n  window.location.reload();',
      ),
    gate: 'pnpm update:check',
    expect: 'still ran the older build',
  },
  {
    id: 'update-check-no-button',
    why: 'FINDINGS #93: the version refusal must offer Update now on the screen where the P3.6 session met it, Create a room; the update check must refuse a build where it does not.',
    file: 'packages/ui/src/screens/TogetherScreen.tsx',
    mutate: (t) =>
      t.replace(
        '{refusal && onUpdate && offersUpdate(refusal.code) ? <UpdateNow onUpdate={onUpdate} /> : null}',
        '{refusal && onUpdate && offersUpdate(refusal.code) ? null : null}',
      ),
    gate: 'pnpm update:check',
    expect: 'offered no Update now',
  },
  {
    id: 'update-title-no-loop',
    why: 'FINDINGS #93, ruled 30 September 2026: the title takes a newer version by itself, and reloads only once it has taken over. A reload that brought the same version back would find the same waiting worker and reload again, for ever.',
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) => t.replace("    if (outcome === 'switched') reload();", '    reload();'),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/serviceWorker.test.ts',
    expect: 'so it cannot reload for ever',
  },
  {
    id: 'update-watch-first-install',
    why: 'FINDINGS #93: a first install is not a newer version. A page nothing answers yet has no older version to replace, and telling its new worker to take over would wait for a switch that never comes.',
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) =>
      t.replace(
        "worker.state === 'installed' && container.controller !== null) listener();",
        "worker.state === 'installed') listener();",
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/serviceWorker.test.ts',
    expect: 'a first install is not a newer version',
  },
  {
    id: 'update-check-title-takes-it',
    why: 'FINDINGS #93, ruled 30 September 2026: on the title, a newer version is taken by itself. Without it every deploy reaches a returning player only once every copy of the app is closed; the update check must refuse a build that never takes it.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        '    if (!onTitle) return undefined;',
        '    if (onTitle || !onTitle) return undefined;',
      ),
    gate: 'pnpm update:check',
    expect: 'the title did not take the newer build by itself',
  },
  {
    id: 'update-check-title-only',
    why: 'FINDINGS #93, ruled 30 September 2026: the title ONLY. A reload in a game would drop a game played together; the update check must refuse a build that takes a newer version anywhere.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        "  const onTitle = screen.name === 'title';",
        "  const onTitle = screen.name !== 'nowhere';",
      ),
    gate: 'pnpm update:check',
    expect: 'the page reloaded during a game',
  },
  {
    id: 'update-waiting-needs-an-older-one',
    why: 'Ruled 3 October 2026: the game’s menu and About say when a newer version is ready. A first visit has nothing older to be newer than, and its worker is not a new version. With the check on an older version answering the page taken out, the test must FAIL saying a first visit was called a newer version.',
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) =>
      t.replace(
        'if (container === undefined || container.controller === null) return false;',
        'if (container === undefined) return false;',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/serviceWorker.test.ts',
    expect: 'A FIRST VISIT WAS CALLED A NEWER VERSION',
  },
  {
    id: 'update-menu-together-offers-no-reload',
    why: 'Ruled 3 October 2026: in a game together the menu says a newer version is ready and does not offer it, because a reload would drop this player from the table. With Update now offered together as well, the menu’s test must FAIL saying so.',
    file: 'packages/ui/src/panels/PauseSheet.tsx',
    mutate: (t) =>
      t.replace(
        "{update === 'alone' ? <UpdateNow onUpdate={onUpdate} /> : null}",
        '<UpdateNow onUpdate={onUpdate} />',
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/panels/PauseSheet.test.ts',
    expect: 'A GAME TOGETHER IS OFFERED A RELOAD',
  },
  {
    id: 'about-says-not-medical-advice',
    why: 'Ruled 4 December 2026: the cards say how a disease is prevented and treated, so About says the game is not medical advice. With that section taken off About, its test must FAIL saying so.',
    file: 'packages/ui/src/screens/AboutScreen.tsx',
    mutate: (t) =>
      t.replace(
        "<p style={{ ...BODY, marginBottom: 0 }}>{t('medical.body')}</p>",
        "<p style={{ ...BODY, marginBottom: 0 }}>{t('medical.title')}</p>",
      ),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/AboutScreen.test.ts',
    expect: 'ABOUT DOES NOT SAY THE GAME IS NOT MEDICAL ADVICE',
  },
  {
    id: 'library-says-not-medical-advice',
    why: 'Ruled 4 December 2026: the notice stands at the head of the disease library, before any card is opened. Moved to the foot of the list, where nobody reads it, its test must FAIL saying it stands below the list.',
    file: 'packages/ui/src/screens/LibraryScreen.tsx',
    mutate: (t) => {
      const notice =
        '      <div style={CARD} data-library-medical="">\n        <p style={{ ...P, margin: 0 }}>{t(\'medical.body\')}</p>\n      </div>\n';
      const foot =
        "      <KitButton style={ROW_BTN} onPress={() => onView({ kind: 'why', entry: null })}>";
      if (!t.includes(notice) || !t.includes(foot)) return t;
      return t.replace(notice, '').replace(foot, notice + foot);
    },
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/LibraryScreen.test.ts',
    expect: 'THE NOTICE STANDS BELOW THE LIST',
  },
  {
    id: 'new-card-in-the-games-face',
    why: "Found 4 December 2026: a new card's words were in the phone's default face, because the card's `font: inherit` stood after the kit card's family and set it back to the play area's, which names none. With it put back after the family, the card's test must FAIL saying a new card is not in the game's face.",
    file: 'packages/ui/src/play/Arrivals.tsx',
    mutate: (t) =>
      t.replace("  font: 'inherit',\n  ...kitCardStyle,", "  ...kitCardStyle,\n  font: 'inherit',"),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/play/Arrivals.test.ts',
    expect: "A NEW CARD IS NOT IN THE GAME'S FACE",
  },
  {
    id: 'library-says-how-a-kind-is-beaten-in-the-language',
    why: "Found 4 December 2026: in the Hindi edition the library said how each kind is beaten in English, because it read the content pack's table itself and not through the names. With that read put back, its test must FAIL saying the library says it in English.",
    file: 'packages/ui/src/screens/LibraryScreen.tsx',
    mutate: (t) =>
      t.includes('{beatText(g.type)}')
        ? "import { BEAT_BY_TYPE as EN_BEAT } from '@immunity-wars/content';\n" +
          t.replace(
            '{beatText(g.type)}',
            "{(EN_BEAT as Record<string, string | undefined>)[g.type] ?? ''}",
          )
        : t,
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/LibraryScreen.test.ts',
    expect: 'THE LIBRARY SAYS HOW A KIND IS BEATEN IN ENGLISH',
  },
  {
    id: 'library-marks-extra-diseases',
    why: 'PR #291: only diseases outside today’s standard game may be marked as not in today’s game.',
    file: 'packages/ui/src/screens/LibraryScreen.tsx',
    mutate: (t) =>
      t.replace("data-library-extra={e.inCore ? undefined : '1'}", 'data-library-extra="1"'),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/LibraryScreen.test.ts',
    expect: 'CORE DISEASE MARKED AS EXTRA',
  },
  {
    id: 'about-shows-the-version',
    why: 'Ruled 3 October 2026: About shows the version a build was released as, so a phone can be read against the server. With About ignoring the version it is given, its test must FAIL saying so.',
    file: 'packages/ui/src/screens/AboutScreen.tsx',
    mutate: (t) => t.replace("{version ?? t('about.versionLocal')}", "{t('about.versionLocal')}"),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/AboutScreen.test.ts',
    expect: 'ABOUT DOES NOT SHOW THE VERSION',
  },
  {
    id: 'build-carries-its-version',
    why: 'Ruled 3 October 2026: the deploy script names the version and puts it into the build, and About shows it. With the app no longer reading it, the build test must FAIL saying the build does not carry its version.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        'const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? null;',
        'const APP_VERSION: string | null = null;',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'THE BUILD DOES NOT CARRY ITS VERSION',
  },
  {
    id: 'uat-report-not-in-public-build',
    why: 'PR #292: Shantanu ruled the UAT issue report tool never goes into production. Enabling TUTOR_BUILD unconditionally must make the public build test fail.',
    file: 'packages/app/src/tutor.ts',
    mutate: (t) =>
      t.replace(
        "export const TUTOR_BUILD = import.meta.env.MODE === 'uat';",
        'export const TUTOR_BUILD = true;',
      ),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/entries-build.test.ts',
    expect: 'UAT REPORT TOOL LEAKED INTO PUBLIC BUILD',
  },
  {
    id: 'update-check-menu-says-it',
    why: 'Ruled 3 October 2026: in a game the menu says a newer version is ready. With the shell no longer telling the menu, the update check must refuse, saying the menu did not say it.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        "newerReady && !guided ? (roomRef.current !== null ? 'together' : 'alone') : null",
        'null',
      ),
    gate: 'pnpm update:check',
    expect: 'the menu did not say a newer version is ready',
  },
  {
    id: 'title-picture-laid-over-its-box',
    why: 'FINDINGS #127: on an iPhone the title’s picture ran down over the game’s name. Its browser did not resolve a height of 100% against a box whose height comes from flexing inside a screen only at least one tall; Chrome and WebKit 26.6 do, so nothing run here saw it. With the picture sized by its box again, the title’s test must FAIL saying so.',
    file: 'packages/ui/src/screens/TitleScreen.tsx',
    mutate: (t) => t.replace("            position: 'absolute',\n", ''),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/screens/TitleScreen.test.ts',
    expect: 'THE TITLE’S PICTURE IS SIZED BY A FLEXED BOX',
  },
  {
    id: 'app-looks-when-it-comes-back',
    why: 'FINDINGS #126: an iPhone played a version from before the look, days after it went up. The browser looks for a newer version only when a page is opened fresh, and a tab or a home-screen app brought back to the front is not; the app asks itself now. With the asking on coming back taken out, the test must FAIL saying so.',
    file: 'packages/app/src/serviceWorker.ts',
    mutate: (t) => t.replace("  page.addEventListener('visibilitychange', look);\n", ''),
    gate: 'pnpm --filter @immunity-wars/app exec vitest run src/serviceWorker.test.ts',
    expect: 'THE APP DOES NOT LOOK FOR A NEWER VERSION WHEN IT COMES BACK',
  },
  {
    id: 'update-check-app-looks-itself',
    why: 'FINDINGS #126: the update check passed while the app never looked for a newer version, because the check asked on its behalf and then deployed inside the second in which Chrome looks after a page loads. With the app’s own looking taken out of main.tsx, the check must refuse it.',
    file: 'packages/app/src/main.tsx',
    mutate: (t) =>
      t.replace(
        '  if (import.meta.env.PROD) lookForNewer(browserUpdates(), document);\n',
        '  void lookForNewer;\n',
      ),
    gate: 'pnpm update:check',
    expect: 'the title did not take the newer build by itself',
  },
  {
    id: 'room-rematch-captain-only',
    why: "Another game in the same room (protocol v5, ruled 30 September 2026) is the captain's to start, as a game is. A room that let anyone call it would let any guest end the Result for everyone.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "starts it.\n      if (room.captain !== msg.ref) return reject(room, msg.ref, 'notCaptain');\n",
        'starts it.\n',
      ),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'only the captain may, as only the captain starts a game',
  },
  {
    id: 'room-rematch-after-the-end-only',
    why: 'Another game in the same room follows a game that has ENDED. Called mid-game, it would throw away a game in progress for everyone at the table.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "      if (room.phase === 'playing') return reject(room, msg.ref, 'alreadyStarted');\n",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'not in a game under way',
  },
  {
    id: 'room-rematch-keeps-seats',
    why: "Ruled 30 September 2026: everyone's pieces carry over from the last game into the lobby. A rematch that emptied the seats would have every player claim theirs again.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "const next: RoomState = { ...room, phase: 'lobby', game: null, undoRun: null };",
        "const next: RoomState = { ...room, members: room.members.map((m) => ({ ...m, seats: [] })), phase: 'lobby', game: null, undoRun: null };",
      ),
    gate: 'pnpm --filter @immunity-wars/room exec vitest run src/room.test.ts',
    expect: 'the same people in the same seats',
  },
  {
    id: 'session-rematch-new-session',
    why: "Protocol v5: after a rematch the phone must begin a NEW session with the next game's first view. One that kept the last would hand the new game's views to a finished game's session, and the play screen would open on the old game.",
    file: 'packages/session/src/relay.ts',
    mutate: (t) =>
      t.replace("        if (msg.room.phase === 'lobby') this.relaySession = null;\n", ''),
    gate: 'pnpm --filter @immunity-wars/server exec vitest run src/relay.test.ts',
    expect: 'the next game is a new session',
  },
  {
    id: 'queue-q3-no-play-change',
    why: "Queue Q3 (Kartik, 5 September 2026) declares Pathogen X's tropism as any, a generalist on purpose, where it had been a lookup miss. It must change no play: an engine that no longer read any as a missing entry would roll it for a different organ than the original, untouched.",
    file: 'packages/engine/src/construct.ts',
    mutate: (t) => t.replace("if (declared === 'any' || !declared) {", 'if (!declared) {'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/pathogen-x.test.ts',
    expect: 'rolls the same organ in the original',
  },
  {
    id: 'queue-q7-engine-reads-content',
    why: "Queue Q7 moved the actions' own numbers into content, one source for the engine and the screens. An engine still holding its own literal would ignore content; changing content's antivenom cost must make the engine disagree with the original.",
    file: 'packages/content/src/rules/tuning.json',
    mutate: (t) => t.replace('"ANTIVENOM_AP": 3,', '"ANTIVENOM_AP": 4,'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/coverage-scenarios.test.ts',
    expect: 'antivenom in stock but not enough AP',
  },
  {
    id: 'queue-q10-science-gone',
    why: 'Queue Q10 (Shantanu, 6 September 2026) removed the inert science field from the state and the view, in the port and in the original as ruled. A view that still carried it must disagree with the oracle.',
    file: 'packages/engine/src/view.ts',
    mutate: (t) => t.replace('    lost: g.lost,\n', '    lost: g.lost,\n    science: false,\n'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/construct.test.ts',
    expect: 'projects identically across the whole B2 state corpus',
  },
  {
    id: 'queue-q2-no-free-actions',
    why: "Queue Q2 (Kartik, 5 September 2026) removed the Helper T-Cell's free-action slot, which also closed FINDINGS #99. A no-points gate that still let a free action through must let the hand-built action of #99 past it again.",
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "if (apNow(g) <= 0 && !freeNow && !resFree && !nodeFree) return err('No Action Points.');",
        "if (apNow(g) <= 0 && !freeNow && !resFree && !nodeFree && !((g as unknown as { free?: Record<string, number> }).free?.[ck as string] ?? 0)) return err('No Action Points.');",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/multiplayer-arms.test.ts',
    expect: 'is refused before anything is spent',
  },
  {
    id: 'queue-q5-old-save-carried-forward',
    why: 'Ruled 30 September 2026: a game saved before the engine change queue is carried forward. Its save has no id counter (queue Q5 put it in the state), so the session works one out from the ids the game holds. Without that, the next arrival after a resume gets no proper id.',
    file: 'packages/session-core/src/ids.ts',
    mutate: (t) =>
      t.replace("  if (typeof g['idCounter'] !== 'number') g['idCounter'] = highestId(g);\n", ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/resume-ids.test.ts',
    expect: 'plays on with every id unique',
  },
  {
    id: 'queue-q4-antivenom-no-memory',
    why: 'Queue Q4 (Kartik, 5 September 2026; FINDINGS #55): antivenom is passive immunity, so a kill by it teaches the body nothing. An engine that granted memory for it again must fail against the original as ruled.',
    file: 'packages/engine/src/effects.ts',
    mutate: (t) => t.replace("      by !== 'antivenom' &&\n", ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'no memory of it is left',
  },
  {
    id: 'queue-q9-burn-where-the-fight-is',
    why: 'Queue Q9 (FINDINGS #57): an eosinophil degranulating burns the tissue it is in, so the organ burns only when the fight is at branch step 0. An engine that burned it from anywhere on the branch again must fail against the original as ruled.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "if (iv.zone === 'branch' && iv.step === 0 && iv.organ && g.organs[iv.organ]) {",
        "if (iv.zone === 'branch' && iv.organ && g.organs[iv.organ]) {",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'at step 1, leaves the organ whole',
  },
  {
    id: 'queue-q1-antigenic-variation-reachable',
    why: 'Queue Q1 (Kartik, 5 September 2026, option (a); FINDINGS #4): antibodies may attempt a trypanosome, so the coat change that teaches why sleeping sickness has no vaccine can happen. An engine that turned it away again must fail against the original as ruled.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "(iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite')) ||\n        (iv.type === 'parasite' && !!iv.variant);\n      if (!ok2)",
        "(iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite'));\n      if (!ok2)",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'is offered and accepted in the port',
  },
  {
    id: 'queue-q6-recall-undoable',
    why: "Queue Q6 (Kartik, 5 September 2026; FINDINGS #5): a resident's Recall is a move, so undo takes it back, point and all. An engine that took no snapshot before it could not undo it.",
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace("  'resrecall',\n  'resengulf',\n]);", "  'resengulf',\n]);"),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'undo takes it back',
  },
  {
    id: 'queue-q6-recall-in-the-move-class',
    why: "Queue Q6: the session's move class decides what a player may take back, alone and together. A Recall left out of it would end undo like an attack.",
    file: 'packages/session-core/src/moves.ts',
    mutate: (t) => t.replace("  'resrecall',\n", ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/resident-reasons.test.ts',
    expect: 'can be undone, like any move',
  },
  {
    id: 'queue-q6-recall-offered-where-accepted',
    why: 'Queue Q6: the screens offer Recall exactly where the engine accepts it. Offered from the organ box itself, it would be a button the engine refuses.',
    file: 'packages/ui/src/play/offered.ts',
    mutate: (t) =>
      t.replace(
        'if (canPatrol && ap > 0 && step > 0 && !infected) {',
        'if (canPatrol && ap > 0 && step >= 0 && !infected) {',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/resident-reasons.test.ts',
    expect: 'is NOT offered from the organ box',
  },
  {
    id: 'queue-q8-toast-by-template',
    why: 'Queue Q8 (FINDINGS #102): a rejection that carries a value renders through the catalogue. The toast looked strings up exactly, so "Antivenom costs 3 AP." rendered as a loud marker whatever the catalogue held.',
    file: 'packages/ui/src/engineText.ts',
    mutate: (t) =>
      t.replace(
        '  const r = engineLogText(message);\n  return r.matched ? r.text : `⟪engine: ${message}⟫`;',
        '  const key = KEY_OF_TEXT.get(message);\n  return key === undefined ? `⟪engine: ${message}⟫` : (ENGINE_I18N_EN[key] ?? message);',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/engine-text.test.ts',
    expect: 'two refusals the engine writes with a value in them render as themselves',
  },
  {
    id: 'queue-q8-own-entry-in-the-catalogue',
    why: "Queue Q8 (FINDINGS #102): every catalogue message comes back by its own entry, the one a translator translates. Ordered by template length with the placeholder names counted, the crisis event's entry claimed the rare event's line: the same English, the wrong sentence in Hindi.",
    file: 'packages/ui/src/engineText.ts',
    mutate: (t) =>
      t.replace(
        'out.sort((a, b) => literalLength(b.key) - literalLength(a.key));',
        "out.sort((a, b) => (ENGINE_I18N_EN[b.key] ?? '').length - (ENGINE_I18N_EN[a.key] ?? '').length);",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/engine-text.test.ts',
    expect: 'comes back as itself, by its own entry',
  },
  {
    id: 'queue-q8-no-ambiguous-log-line',
    why: 'Queue Q8 (FINDINGS #102): on recorded play, where two catalogue entries match one log line, the one fixing the most text is chosen, strictly. English renders a wrong choice as the same words, so only this can see it.',
    file: 'packages/ui/src/engineText.ts',
    mutate: (t) =>
      t.replace(
        'out.sort((a, b) => literalLength(b.key) - literalLength(a.key));',
        "out.sort((a, b) => (ENGINE_I18N_EN[b.key] ?? '').length - (ENGINE_I18N_EN[a.key] ?? '').length);",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/log-text.test.ts',
    expect: 'no line is ambiguous',
  },
  {
    id: 'queue-q8-rare-event-once',
    why: "Queue Q8 (FINDINGS #58, corrected): the engine logs a rare event itself, at the end of fireRare, and always has. The screens added a second line on the premise that it did not, so each rare event was in the log twice until the engine's line scrolled out.",
    file: 'packages/ui/src/play/effects.ts',
    mutate: (t) =>
      t.replace(
        "    (l) => ({ t: Number(l.t ?? 0), msg: String(l.msg ?? ''), kind: String(l.kind ?? '') }),\n  );\n}",
        "    (l) => ({ t: Number(l.t ?? 0), msg: String(l.msg ?? ''), kind: String(l.kind ?? '') }),\n  ).concat(g['rareBanner'] ? [{ t: 0, msg: `Rare event: ${String((g['rareBanner'] as { name?: unknown }).name)}`, kind: 'bad' }] : []);\n}",
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/engine-text.test.ts',
    expect: 'a rare event is in the log once',
  },
  {
    id: 'queue-q8-no-composed-log-site',
    why: 'Queue Q8 (FINDINGS #53): every log line and rejection is a literal the catalogue can hold. A message composed into a variable first reaches the player in English whatever the catalogue says, as five did until Q8.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "else pushLog(g, `Antibody <b>coated</b> ${iv.disease}.`, 'good');",
        "else {\n        const coated = `Antibody <b>coated</b> ${iv.disease}.`;\n        pushLog(g, coated, 'good');\n      }",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/i18n-engine.test.ts',
    expect: 'a log line or rejection composed where the catalogue cannot see it',
  },
  {
    id: 'queue-q8-no-log-line-misses',
    why: 'Queue Q8: no recorded log line misses the catalogue. A line the catalogue lost would render plainly, in English, in the Hindi edition, and nothing on the screen would say so.',
    file: 'packages/content/src/i18n/en/engine.json',
    mutate: (t) =>
      t.replace('  "actions.monocyteEngulfed": "<b>Monocyte</b> engulfed {disease}.",\n', ''),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/log-text.test.ts',
    expect: 'no log line misses the catalogue',
  },
  {
    id: 'balance-bands-24-arms',
    why: "FINDINGS #103: the documented recalibration command ran 8 arms and said 24. Bands on 8 arms sat at 0.72x their analytic floor and inflated every σ by ~28% (#35), so a bands file below the rule's 24 must not ship.",
    file: 'tests/balance/bands.json',
    mutate: (t) => t.replace('"arms": 24,', '"arms": 8,'),
    gate: 'pnpm --filter @immunity-wars/balance exec vitest run src/bands.test.ts',
    expect: 'was calibrated on the 24 independent arms the rule requires',
  },
  {
    id: 'balance-bands-current-rules',
    why: 'FINDINGS #103: bands measured on other rules name a game nobody plays. A rules version that moves without a recalibration must fail in the fast tier, not wait for someone to read the provenance.',
    file: 'packages/content/src/rules/pack.json',
    mutate: (t) => t.replace(/"rulesVersion": "[^"]+"/, '"rulesVersion": "9.9.9"'),
    gate: 'pnpm --filter @immunity-wars/balance exec vitest run src/bands.test.ts',
    expect: 'was measured on the rules and content version the engine carries',
  },
  {
    id: 'reachability-report-whole',
    why: "FINDINGS #104: the reachability report's currency check sampled two numbers, so when queue Q3 declared Pathogen X's tropism the report went on saying it had none, and the check passed. It compares the whole report now.",
    file: 'docs/CONTENT_REACHABILITY.md',
    mutate: (t) => t.replace('TROPISM: **369 entries**', 'TROPISM: **368 entries**'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/content-reachability.test.ts',
    expect: 'is up to date with the content it describes',
  },
  {
    id: 'lesson-seed-plays-the-lesson',
    why: 'Stage L6: the guided game’s lesson is a file, and what makes it a lesson is that the real engine, handed its arrivals and its dice, accepts every step. The dice are a seed in that file. With the seed changed to its neighbour, the lesson’s test must FAIL saying the seed does not play it, which is also what a change to the rules that breaks the lesson would look like.',
    file: 'packages/content/src/guide/lesson.json',
    mutate: (t) => t.replace('"seed": 37,', '"seed": 38,'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/lesson.test.ts',
    expect: 'THE LESSON’S SEED DOES NOT PLAY IT',
  },
  {
    id: 'lesson-dice-are-put-back',
    why: 'Stage L6: the lesson’s dice are swapped in round each call to the engine and put back before anything else runs. With the putting back taken out, the lesson still plays, because the engine goes on drawing from its own dice; what is wrong is that the page is left drawing from them too. The test that reads the page’s random source after every call must FAIL saying so.',
    file: 'packages/session/src/local.ts',
    mutate: (t) =>
      t.replace(
        '  } finally {\n    Math.random = pages;\n  }\n}',
        '  } finally {\n    void pages;\n  }\n}',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/lesson.test.ts',
    expect: 'THE PAGE WAS LEFT ON THE LESSON’S DICE',
  },
  {
    id: 'lesson-not-saved-on-rails',
    why: 'Stage L6, ruled 2 October 2026: a lesson that is left starts again, so a game on rails is not saved. A saved game could not carry the lesson’s dice in any case. With the session saving it all the same, the test must FAIL saying a game on rails was saved.',
    file: 'packages/session/src/local.ts',
    mutate: (t) =>
      t.replace(
        '    if (this.dice !== null) return;\n    await this.storage.put',
        '    await this.storage.put',
      ),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/lesson.test.ts',
    expect: 'A GAME ON RAILS WAS SAVED',
  },
  {
    id: 'lesson-file-held-to-the-cards',
    why: 'Stage L6: the lesson’s file is held to the rules’ own tables when the pack loads, so that a disease no card carries is refused there and not found by a player led to it. With that one check switched off, the file’s test must FAIL at the case that plants such a name.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) =>
      t.replace('        if (!cards.includes(dz)) {', '        if (cards.length < 0) {'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/guide.test.ts',
    expect: 'rejects an arrival no card carries',
  },
  {
    id: 'queue-q13-a-written-turn-rolls-nothing',
    why: 'Queue Q13 (Shantanu, 2 October 2026): the guided game hands a game its first turns, written. A written turn rolls nothing, which is what makes the lesson the same every time. With the port rolling the die for how many arrive and then ignoring it, the arrivals are still the written ones, and only the count of numbers drawn shows it: the queue’s test must FAIL saying a written draw rolled a die.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        'let nSpawn = written ? written.length : spawnCount(g);',
        'const rolledAnyway = spawnCount(g);\n  let nSpawn = written ? written.length : rolledAnyway;',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A WRITTEN DRAW ROLLED A DIE',
  },
  {
    id: 'queue-q19-placed-stands-where-put',
    why: 'Queue Q19 (docs/LOOK_PLAN.md section 52, the second foundation): a scenario hands a game what is already in the body, each where it is put. With the port ignoring the step it is given, the invader is still placed, at the end of its route: the queue’s test must FAIL saying a placed invader is not where it was put.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) => t.replace('        iv.step = p.step;\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A PLACED INVADER IS NOT WHERE IT WAS PUT',
  },
  {
    id: 'scenario-placed-reaches-the-engine',
    why: 'Section 52, scenarios: the session hands the engine what a scenario places. With the session dropping it, the game begins with an empty body: the scenarios’ test must FAIL saying what a scenario placed is not in the body.',
    file: 'packages/session/src/local.ts',
    mutate: (t) => t.replace('...(config.placed ? { placed: config.placed } : {}),', '...{},'),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/scenarios.test.ts',
    expect: 'WHAT A SCENARIO PLACED IS NOT IN THE BODY',
  },
  {
    id: 'queue-q20-pool-limits-the-deal',
    why: 'Queue Q20 (docs/LOOK_PLAN.md section 53): a mode that plays some packs deals only their diseases. With the port ignoring the pool when it builds the deck, every disease can be dealt: the queue’s test must FAIL saying a disease not in the pool can be dealt.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        '!c.novel && !MOTHER.cards[c.dz]?.only && (!pool || pool.diseases.includes(c.dz))',
        '!c.novel && !MOTHER.cards[c.dz]?.only',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A DISEASE NOT IN THE POOL CAN BE DEALT',
  },
  {
    id: 'queue-q23-a-pack-deals-its-cards',
    why: 'Queue Q23 (docs/LOOK_PLAN.md section 56): a game made of a pool that names the new cards deals them. With the port building every deck from today’s cards alone, the queue’s test must FAIL saying a new card is not dealt by its pack.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'const cards = pool ? [...DECK_MASTER, ...DECK_MORE] : DECK_MASTER;',
        'const cards = DECK_MASTER;',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A NEW CARD IS NOT DEALT BY ITS PACK',
  },
  {
    id: 'queue-q23-todays-deck-has-no-new-card',
    why: 'Queue Q23: a game handed no pool deals today’s deck alone, so nothing changes for a player of today’s game. With the port dealing the new cards in every game, the queue’s test must FAIL saying a new card is in today’s deck.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'const cards = pool ? [...DECK_MASTER, ...DECK_MORE] : DECK_MASTER;',
        'const cards = [...DECK_MASTER, ...DECK_MORE];',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: "IS IN TODAY'S DECK",
  },
  {
    id: 'queue-q24-real-organs-overrule-forced',
    why: 'Queue Q24 (docs/LOOK_PLAN.md section 57): a card’s real organs, where they are in play, overrule the organ it is forced to, so Amoebiasis goes to the Gut with the Gut in play. With the port keeping the forced organ always, the queue’s test must FAIL saying Amoebiasis was still forced to the liver.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'forced: realOrgans(g, c.dz) ? null : c.forced || null,',
        'forced: c.forced || null,',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'AMOEBIASIS WAS STILL FORCED TO THE LIVER WITH THE GUT IN PLAY',
  },
  {
    id: 'queue-q24-the-gut-says-it-let-one-in',
    why: 'Queue Q24: on Hard the extra infection says which barrier let it in. With the port saying the skin whatever was damaged, the queue’s test must FAIL saying a damaged Gut never let one more in on Hard.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "else if (damaged(g, 'gut')) pushLog(g, `The damaged gut lets one more infection in.`, 'bad');",
        "else if (damaged(g, 'gut')) pushLog(g, `The broken skin lets one more infection in.`, 'bad');",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A DAMAGED GUT NEVER LET ONE MORE IN ON HARD',
  },
  {
    id: 'queue-q25-a-tract-card-lands-on-the-tract',
    why: 'Queue Q25 (docs/LOOK_PLAN.md section 58): the sexually transmitted cards go to the urinary and reproductive tract where it is in play. With Gonorrhoea’s real row taken out of the content, it walks the Contact route with the tract in play: the queue’s test must FAIL saying it passed through the blood.',
    file: 'packages/content/src/rules/tropism.json',
    mutate: (t) => t.replace('"Gonorrhoea": ["tract"],\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'GONORRHOEA PASSED THROUGH THE BLOOD WITH THE TRACT IN PLAY',
  },
  {
    id: 'queue-q25-the-tract-says-it-let-one-in',
    why: 'Queue Q25: on Hard the extra infection says which barrier let it in. With the port saying the gut whatever was damaged, the queue’s test must FAIL saying a damaged tract never let one more in on Hard.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "pushLog(g, `The inflamed tract lets one more infection in.`, 'bad');",
        "pushLog(g, `The damaged gut lets one more infection in.`, 'bad');",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A DAMAGED TRACT NEVER LET ONE MORE IN ON HARD',
  },
  {
    id: 'queue-q26-a-node-disease-settles-in-its-node',
    why: 'Queue Q26 (docs/LOOK_PLAN.md section 59): Plague, Glandular fever, HIV and Filariasis settle in the lymph node of their way in when the nodes are in play. With Plague taken off the content’s list of what lodges, it walks its route: the queue’s test must FAIL saying Plague did not settle in its node.',
    file: 'packages/content/src/rules/board.json',
    mutate: (t) => t.replace('"lodges": ["Plague", ', '"lodges": ['),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'PLAGUE DID NOT SETTLE IN ITS NODE',
  },
  {
    id: 'queue-q26-a-full-node-closes-its-crossing',
    why: 'Queue Q26: a node holding two germs is swollen shut, and no cell crosses through it. With the port no longer counting a full node as closed, a cell crosses a full node: the queue’s test must FAIL saying so.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) =>
      t.replace('node.hp <= 0 || held.length >= LYMPH_NODES.holds ||', 'node.hp <= 0 ||'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A FULL NODE LET A CELL ACROSS',
  },
  {
    id: 'queue-q26-filariasis-can-be-drawn',
    why: 'Queue Q26: a filarial worm that settles in a node has no organ to burrow into. With the port naming one again, the draw throws: the queue’s test must FAIL saying drawing Filariasis stopped the game.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace("else if (c.type === 'worm' && iv.organ)", "else if (c.type === 'worm')"),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'DRAWING FILARIASIS STOPPED THE GAME',
  },
  {
    id: 'body-gut-organ-is-not-the-gut-way-in',
    why: 'In the whole body the gut is an organ and a way in. With one id for both, a germ in the gut is counted at the way in too: the session’s test must FAIL saying two places share one id.',
    file: 'packages/ui/src/play/planning.ts',
    mutate: (t) => t.replace("const ORGAN_PLACE = 'organ:';", "const ORGAN_PLACE = '';"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/hidden-and-body.test.ts',
    expect: 'TWO PLACES SHARE ONE ID',
  },
  {
    id: 'queue-q27-an-own-germ-comes-through-no-door',
    why: 'Queue Q27 (docs/LOOK_PLAN.md section 60): in a game with the body’s own flora, a germ that lives on the body gets out of its home and comes through no door. With E. coli’s home taken off the content’s list, it walks the Gut route: the queue’s test must FAIL saying E. coli came through a door.',
    file: 'packages/content/src/rules/tropism.json',
    mutate: (t) => t.replace('"Urinary infection (E. coli)": "gut",', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'E. COLI CAME THROUGH A DOOR',
  },
  {
    id: 'queue-q27-an-own-germ-climbs-to-the-kidneys',
    why: 'Queue Q27: an own germ that reaches the tract uncoated climbs toward the kidneys. With the port spending it at the tract as any other arrival, the queue’s test must FAIL saying it did not climb.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) =>
      t.replace("!!iv.flora && iv.organ === 'tract'", "!!iv.flora && iv.organ === 'none'"),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE GERM DID NOT CLIMB',
  },
  {
    id: 'queue-q28-damaged-eyes-hide-an-arrival',
    why: 'Queue Q28 (docs/LOOK_PLAN.md section 62): while the Eyes are damaged, a new infection arrives unseen. With the port no longer marking it, the queue’s test must FAIL saying an infection was seen with damaged eyes.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "if (eyesDamaged(g) && !(memoryHit(g, c.dz) && c.type !== 'venom')) iv.unseen = true;",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'AN INFECTION WAS SEEN WITH DAMAGED EYES',
  },
  {
    id: 'queue-q28-inflammation-scars-the-eyes',
    why: 'Queue Q28: a NET cast in the Eyes costs them 1, by immune privilege. With the port no longer scarring them after a NET, the queue’s test must FAIL saying a NET in the eyes left them whole.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "if (n.zone === 'branch' && n.organ === 'eyes' && g.organs.eyes) privilegeScar(g);",
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A NET IN THE EYES LEFT THEM WHOLE',
  },
  {
    id: 'queue-q29-bones-heal-slowly',
    why: 'Queue Q29 (docs/LOOK_PLAN.md section 63): bone heals slowly, after 4 clear turns. With the port reading the rule’s own 2 for every organ, the queue’s test must FAIL saying bone healed as fast as the lungs.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) =>
      t.replace(
        'const healAfter = (ORGANS[o].healAfter ?? HEAL_AFTER) *',
        'const healAfter = HEAL_AFTER *',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'BONE HEALED AS FAST AS THE LUNGS',
  },
  {
    id: 'queue-q29-bones-are-no-barrier',
    why: 'Queue Q29: bones and joints are fed straight from a Wound and are no barrier. With the port counting every organ but the Eyes as a barrier, the queue’s test must FAIL saying damaged bones let a germ in.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) => t.replace("ORGANS[o].kind === 'defence' &&", "ORGANS[o].kind !== 'sense' &&"),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'DAMAGED BONES LET A GERM IN',
  },
  {
    id: 'queue-q30-a-newborn-catches-from-its-mother',
    why: 'Queue Q30 (docs/LOOK_PLAN.md section 64): a germ the mother passes on during birth lands on the Eyes or the Skin where it goes there. With the port placing it on its own way in, the queue’s test must FAIL saying Gonorrhoea missed the eyes.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        "? surfaceOrgans(g, 'contact').find((o) => declared.includes(o))\n      : undefined;\n    if (surface) {",
        "? surfaceOrgans(g, 'contact').find((o) => declared.includes(o))\n      : undefined;\n    if (surface && false) {",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'GONORRHOEA MISSED THE EYES',
  },
  {
    id: 'queue-q30-the-mother-passes-her-antibodies',
    why: 'Queue Q30: a newborn carries its mother’s antibodies, so every store starts full. With the port leaving the stores empty, the queue’s test must FAIL saying a store is not full.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        '      g.ab[f] = capFam(g, f);\n    });\n    pushLog(',
        '      g.ab[f] = 0;\n    });\n    pushLog(',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'STORE IS NOT FULL',
  },
  {
    id: 'queue-q34-both-engines-deal-the-breathing-pack',
    why: 'Queue Q34 (docs/LOOK_PLAN.md section 68): the breathing pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Hendra virus out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Hendra virus",type:"virus",lane:"nose"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q34',
    expect: 'THE ORIGINAL DOES NOT DEAL Hendra virus',
  },
  {
    id: 'queue-q35-both-engines-deal-the-touch-pack',
    why: 'Queue Q35 (docs/LOOK_PLAN.md section 69): the skin and touch pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Yaws out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Yaws",type:"bacteria",lane:"contact"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q35',
    expect: 'THE ORIGINAL DOES NOT DEAL Yaws',
  },
  {
    id: 'queue-q36-both-engines-deal-the-haemorrhagic-pack',
    why: 'Queue Q36 (docs/LOOK_PLAN.md section 70): the haemorrhagic fevers pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Lassa fever out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Lassa fever",type:"virus",lane:"contact"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q36',
    expect: 'THE ORIGINAL DOES NOT DEAL Lassa fever',
  },
  {
    id: 'queue-q37-both-engines-deal-the-sexual-pack',
    why: 'Queue Q37 (docs/LOOK_PLAN.md section 71): the sexual and urinary pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Chancroid out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Chancroid",type:"bacteria",lane:"contact"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q37',
    expect: 'THE ORIGINAL DOES NOT DEAL Chancroid',
  },
  {
    id: 'queue-q38-both-engines-deal-the-hospital-pack',
    why: 'Queue Q38 (docs/LOOK_PLAN.md section 72): the hospital pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Pseudomonas pneumonia out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Pseudomonas pneumonia",type:"bacteria",lane:"nose"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q38',
    expect: 'THE ORIGINAL DOES NOT DEAL Pseudomonas pneumonia',
  },
  {
    id: 'queue-q38-a-condition-deals-its-new-opportunists',
    why: 'Queue Q38: advanced HIV deals the hospital pack’s AIDS-defining infections a second time, in both engines. With the original’s edit leaving Talaromycosis off the condition, the queue’s test must FAIL saying the original did not deal it again.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) =>
      t.replace('"Tuberculosis","Talaromycosis","Mycobacterium', '"Tuberculosis","Mycobacterium'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q38',
    expect: 'Talaromycosis NOT DEALT AGAIN',
  },
  {
    id: 'queue-q39-uncontrolled-hiv-advances',
    why: 'Queue Q39 (docs/LOOK_PLAN.md section 74): HIV in the body as four spreads in a row begin becomes advanced HIV. With the port never counting it, the queue’s test must FAIL saying uncontrolled HIV did not advance.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) => t.replace('a.hivTurns = hivIn ? a.hivTurns + 1 : 0;', 'a.hivTurns = 0;'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q39',
    expect: 'UNCONTROLLED HIV DID NOT ADVANCE',
  },
  {
    id: 'queue-q39-a-failed-spleen-is-no-loss',
    why: 'Queue Q39: in a game that brings acquired conditions a Spleen that fails does not end the game. With the port reading every organ at 0 as fallen, the queue’s test must FAIL saying a failed Spleen ended the game.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) =>
      t.replace(
        'return !(g.acquired && CONDITIONS.list[ACQUIRED.spleen]?.chronic === o);',
        'return true;',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q39',
    expect: 'A FAILED SPLEEN ENDED THE GAME',
  },
  {
    id: 'queue-q39-measles-forgets-half',
    why: 'Queue Q39: measles that reaches an organ wipes out half of what the body remembers. With the port forgetting none, the queue’s test must FAIL saying measles did not wipe out half of the memory.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) => t.replace('if (iv.amnesia && g.acquired) forgetForMeasles(g);', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q39',
    expect: 'MEASLES DID NOT WIPE OUT HALF OF THE MEMORY',
  },
  {
    id: 'queue-q40-both-engines-deal-the-rare-pack',
    why: 'Queue Q40 (docs/LOOK_PLAN.md section 75): the rare pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Aeromonas infection out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Aeromonas infection",type:"bacteria",lane:"gut"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q40',
    expect: 'THE ORIGINAL DOES NOT DEAL Aeromonas infection',
  },
  {
    id: 'queue-q41-both-engines-deal-the-opportunists-pack',
    why: 'Queue Q41 (docs/LOOK_PLAN.md section 76): the opportunists pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Serratia infection out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Serratia infection",type:"bacteria",lane:"blood"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q41',
    expect: 'THE ORIGINAL DOES NOT DEAL Serratia infection',
  },
  {
    id: 'queue-q42-a-mouth-card-lands-on-the-mouth',
    why: 'Queue Q42 (docs/LOOK_PLAN.md section 77): a card of the mouth heads for the mouth, which is in play only where its pack is. With Tooth decay sent to the lungs in the content, the queue’s test must FAIL saying it did not land on the mouth.',
    file: 'packages/content/src/rules/tropism.json',
    mutate: (t) => t.replace('"Tooth decay": ["mouth"]', '"Tooth decay": ["lungs"]'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q42',
    expect: 'TOOTH DECAY DID NOT LAND ON THE MOUTH',
  },
  {
    id: 'queue-q43-a-germ-left-in-the-ears-reaches-the-brain',
    why: 'Queue Q43 (docs/LOOK_PLAN.md section 78): an uncoated bacterium settled in the Ears counts down and then moves on to the brain. With the port never counting it down, the queue’s test must FAIL saying it never spread to the brain.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) => t.replace('iv.settled -= 1;', 'iv.settled -= 0;'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q43',
    expect: 'IT NEVER SPREAD TO THE BRAIN',
  },
  {
    id: 'queue-q43-losing-the-ears-is-no-loss',
    why: 'Queue Q43: losing the Ears never ends the game. With the port reading the Ears at 0 as fallen like any organ, the queue’s test must FAIL saying losing the Ears ended the game.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) =>
      t.replace(
        '  if (ORGANS[o].nonFatal) return false; // the Ears (queue Q43): losing them never ends the game\n',
        '',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q43',
    expect: 'LOSING THE EARS ENDED THE GAME',
  },
  {
    id: 'queue-q44-a-louse-passes-on-what-it-carries',
    why: 'Queue Q44 (docs/LOOK_PLAN.md section 79): a louse settled on the Skin and left uncoated passes on a germ it carries, with a bite. With the port reading every carrier as carrying nothing, the queue’s test must FAIL saying the lice passed nothing on.',
    file: 'packages/engine/src/spread.ts',
    mutate: (t) =>
      t.replace('const carries = VECTORS.carries[iv.disease];', 'const carries: string[] = [];'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q44',
    expect: 'THE LICE PASSED NOTHING ON',
  },
  {
    id: 'queue-q45-both-engines-deal-the-extra-pack',
    why: 'Queue Q45 (docs/LOOK_PLAN.md section 80): the cards the parts already built can hold are made twice, in the content and as edits to the original, and both engines deal them. With the original’s edit leaving Whipple disease out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Whipple disease",type:"bacteria",lane:"gut"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q45',
    expect: 'THE ORIGINAL DOES NOT DEAL Whipple disease',
  },
  {
    id: 'queue-q46-muscle-damage-hurts-the-kidneys',
    why: 'Queue Q46 (docs/LOOK_PLAN.md section 81): muscle that is damaged spills myoglobin, which hurts the kidneys, so each time the Muscles are damaged the kidneys are hurt too on a roll of 1 or 2. With the port never hurting the kidneys, the queue’s test must FAIL saying the kidneys were never hurt by the muscles.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) => t.replace('  if (d6() > a.on) return;\n', '  if (d6() > 0) return;\n'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q46',
    expect: 'THE KIDNEYS WERE NEVER HURT BY THE MUSCLES',
  },
  {
    id: 'queue-q46-losing-the-muscles-is-no-loss',
    why: 'Queue Q46: losing the Muscles never ends the game. With the content no longer marking them as never fatal, the queue’s test must FAIL saying losing the muscles ended the game.',
    file: 'packages/content/src/rules/board.json',
    mutate: (t) =>
      t.replace(
        '"fedBy": ["wound"],\n      "nonFatal": true,\n      "alsoHurts"',
        '"fedBy": ["wound"],\n      "alsoHurts"',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q46',
    expect: 'LOSING THE MUSCLES ENDED THE GAME',
  },
  {
    id: 'queue-q47-a-throat-card-lands-on-the-throat',
    why: 'Queue Q47 (docs/LOOK_PLAN.md section 82): the throat and sinuses are fed straight from the Nose, so a Nose card that heads for them lands on their branch. With the content no longer feeding the throat from the Nose, the queue’s test must FAIL saying the card did not land on the throat.',
    file: 'packages/content/src/rules/board.json',
    mutate: (t) => t.replace('"fedBy": ["nose"]', '"fedBy": ["bite"]'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q47',
    expect: 'DID NOT LAND ON THE THROAT',
  },
  {
    id: 'queue-q47-the-throat-says-it-let-one-in',
    why: 'Queue Q47: on Hard the extra infection names the barrier that let it in, and until Q47 a damaged mouth was said to be the tract. With the port saying the tract for the mouth again, the queue’s test must FAIL saying a damaged mouth was said to be the tract.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "else if (damaged(g, 'mouth')) pushLog(g, `The sore mouth lets one more infection in.`, 'bad');",
        "else if (damaged(g, 'mouth')) pushLog(g, `The inflamed tract lets one more infection in.`, 'bad');",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q47',
    expect: 'A DAMAGED MOUTH WAS SAID TO BE THE TRACT',
  },
  {
    id: 'opportunists-pack-only-for-the-weakened-body',
    why: 'Queue Q41: the locked opportunists pack is played by the weakened body and by no other mode. With the newborn playing it too, the queue’s test must FAIL saying a mode but the weakened body plays it.',
    file: 'packages/content/src/packs/modes.json',
    mutate: (t) =>
      t.replace(
        '"acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
        '"acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "opportunists",\n        "newborn"',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q41',
    expect: 'A MODE BUT THE WEAKENED BODY PLAYS THE OPPORTUNISTS PACK',
  },
  {
    id: 'hospital-pack-only-for-the-weakened-body',
    why: 'Queue Q38: the locked hospital pack is played by the weakened body and by no other mode. With the newborn playing it too, the queue’s test must FAIL saying a mode but the weakened body plays it.',
    file: 'packages/content/src/packs/modes.json',
    mutate: (t) =>
      t.replace(
        '"acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
        '"acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "hospital",\n        "newborn"',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q38',
    expect: 'A MODE BUT THE WEAKENED BODY PLAYS THE HOSPITAL PACK',
  },
  {
    id: 'themed-packs-dealt-by-every-whole-body',
    why: 'Queues Q34 to Q37: the breathing, skin and touch, haemorrhagic fevers, and sexual and urinary packs are dealt by every hidden mode of the whole body. With the newborn no longer playing the haemorrhagic fevers, the packs’ test must FAIL naming the mode.',
    file: 'packages/content/src/packs/modes.json',
    mutate: (t) =>
      t.replace(
        '"haemorrhagic",\n        "sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
        '"sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
      ),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/packs.test.ts',
    expect: "to include 'haemorrhagic'",
  },
  {
    id: 'queue-q33-both-engines-deal-the-bites-pack',
    why: 'Queue Q33 (docs/LOOK_PLAN.md section 67): the ticks and mosquitoes pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Loiasis out, the queue’s test must FAIL saying the original does not deal it. (Not Oropouche fever: queue Q34’s edit is found after it.)',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Loiasis",type:"worm",lane:"bite"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q33',
    expect: 'THE ORIGINAL DOES NOT DEAL Loiasis',
  },
  {
    id: 'bites-pack-dealt-by-every-whole-body',
    why: 'Queue Q33: the ticks and mosquitoes pack is dealt by every hidden mode of the whole body. With the newborn no longer playing it, the packs’ test must FAIL naming the mode.',
    file: 'packages/content/src/packs/modes.json',
    mutate: (t) =>
      t.replace(
        '"bites",\n        "breathing",\n        "touch",\n        "haemorrhagic",\n        "sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
        '"breathing",\n        "touch",\n        "haemorrhagic",\n        "sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
      ),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/packs.test.ts',
    expect: "to include 'bites'",
  },
  {
    id: 'queue-q32-both-engines-deal-the-food-pack',
    why: 'Queue Q32 (docs/LOOK_PLAN.md section 66): the food and water pack is made twice, in the content and as edits to the original, and both engines deal its cards. With the original’s edit leaving Pinworm out, the queue’s test must FAIL saying the original does not deal it.',
    file: 'tests/equivalence/src/ruled.ts',
    mutate: (t) => t.replace('{dz:"Pinworm",type:"worm",lane:"gut"},\\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts -t Q32',
    expect: 'THE ORIGINAL DOES NOT DEAL Pinworm',
  },
  {
    id: 'food-pack-dealt-by-every-whole-body',
    why: 'Queue Q32: the food and water pack is dealt by every hidden mode of the whole body. With the newborn no longer playing it, the packs’ test must FAIL naming the mode.',
    file: 'packages/content/src/packs/modes.json',
    mutate: (t) =>
      t.replace(
        '"food",\n        "bites",\n        "breathing",\n        "touch",\n        "haemorrhagic",\n        "sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
        '"bites",\n        "breathing",\n        "touch",\n        "haemorrhagic",\n        "sexual",\n        "acquired",\n        "rare",\n        "mouth",\n        "ears",\n        "lice",\n        "extra",\n        "muscles",\n        "throat",\n        "newborn"',
      ),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/packs.test.ts',
    expect: "to include 'food'",
  },
  {
    id: 'queue-q31-a-weakened-body-starts-with-a-condition',
    why: 'Queue Q31 (docs/LOOK_PLAN.md section 65): a game whose pool brings the mechanic weakened starts with one or two long-term conditions. With the port drawing none, the queue’s test must FAIL saying a weakened body starts with no condition.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'g.conditions = shuffle(ids).slice(0, n);',
        'g.conditions = shuffle(ids).slice(0, n * 0);',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A WEAKENED BODY STARTS WITH NO CONDITION',
  },
  {
    id: 'queue-q31-a-condition-weakens-the-body',
    why: 'Queue Q31: diabetes lets a germ through the skin start a step further in. With the port no longer reading the condition, the queue’s test must FAIL saying diabetes let it in no further.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'if (barrierBroken(g, c.lane) || conditionFurtherIn(g, c.lane))',
        'if (barrierBroken(g, c.lane))',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'DIABETES LET IT IN NO FURTHER',
  },
  {
    id: 'condition-said-in-the-language',
    why: 'Queue Q31: a weakened body’s log line names its condition and says what it does, in the language the game is shown in. With the screens no longer pairing what a condition does with its translation, the test must FAIL saying what it does is in English.',
    file: 'packages/ui/src/names.ts',
    mutate: (t) => t.replace('    add(`condition.${k}.tell`, v.tell);\n', ''),
    gate: 'pnpm --filter @immunity-wars/ui exec vitest run src/engineText.test.ts',
    expect: 'WHAT IT DOES IS IN ENGLISH',
  },
  {
    id: 'queue-q22-a-card-goes-to-its-real-organ',
    why: 'Queue Q22 (docs/LOOK_PLAN.md section 55): a card on a stand-in organ goes to its real organs when every one of them is in play. With the port no longer reading the real row, Ringworm goes to its stand-in with the Skin in play: the queue’s test must FAIL saying so.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace('if (real && real.every((o) => g.organList.includes(o))) return real;', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'RINGWORM WENT TO ITS STAND-IN WITH THE SKIN IN PLAY',
  },
  {
    id: 'queue-q22-real-row-leaves-todays-board',
    why: 'Queue Q22: a real row names an organ only a pack brings, so today’s game never reads it. With the content no longer refusing a row of board organs alone, the content’s test must FAIL saying such a row was accepted.',
    file: 'packages/content/src/schema.ts',
    mutate: (t) =>
      t.replace('if (organs.every((o) => board.includes(o))) {', 'if (organs.length < 0) {'),
    gate: 'pnpm --filter @immunity-wars/content exec vitest run src/load.test.ts',
    expect: "would change today's game",
  },
  {
    id: 'queue-q21-skin-is-fed-from-its-way-in',
    why: 'Queue Q21 (docs/LOOK_PLAN.md section 54): a germ that comes for the Skin by Contact or a Wound lands on its branch and never passes the blood. With the port no longer looking for the organ its way in feeds, it walks the route: the queue’s test must FAIL saying a germ for the Skin passed through the blood.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace('surfaceOrgans(g, c.lane).find((o) => declared.includes(o))', 'undefined'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A GERM FOR THE SKIN PASSED THROUGH THE BLOOD',
  },
  {
    id: 'queue-q21-broken-skin-lets-in-further',
    why: 'Queue Q21: while the Skin is damaged, germs by Contact or a Wound start one step further in. With the port no longer reading the broken barrier, they start where they always did: the queue’s test must FAIL saying a broken skin let nothing in further.',
    file: 'packages/engine/src/construct.ts',
    mutate: (t) =>
      t.replace(
        'if (barrierBroken(g, c.lane) || conditionFurtherIn(g, c.lane))',
        'if (conditionFurtherIn(g, c.lane))',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A BROKEN SKIN LET NOTHING IN FURTHER',
  },
  {
    id: 'queue-q13-a-written-turn-brings-what-is-written',
    why: 'Queue Q13: on a written turn the card is taken by its name and the deck is left alone. With the port no longer taking it by name, as many arrive as were written but they come off the deck: the queue’s test must FAIL saying a written turn did not bring what was written.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace("    if (written) c = cardNamed(written[k] ?? '');\n", ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'A WRITTEN TURN DID NOT BRING WHAT WAS WRITTEN',
  },
  {
    id: 'ruled-label-is-as-ruled',
    why: 'Ruled 2 October 2026: the kind named Hidden Virus is named Hidden Pathogen, because two of its diseases are protozoa. The labels are pinned to the original interface’s, value for value, and a ruled value is the one exception, held to being what was ruled. With the label put back to Hidden Virus, the pin must FAIL saying a ruled label is not what was ruled.',
    file: 'packages/content/src/labels/labels.json',
    mutate: (t) => t.replace('"n": "Hidden Pathogen",', '"n": "Hidden Virus",'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/ui-content.test.ts',
    expect: 'A RULED LABEL IS NOT WHAT WAS RULED',
  },
  {
    id: 'ruled-label-leaves-the-rest-pinned',
    why: 'The other half of the ruled label: allowing one value to differ from the original must not loosen the table it is in. With another kind’s name changed in the same table, the pin must still FAIL on that table.',
    file: 'packages/content/src/labels/labels.json',
    mutate: (t) => t.replace('"n": "Fungus",', '"n": "Fungi",'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/ui-content.test.ts',
    expect: 'UI_ — same values, same key order',
  },
  {
    id: 'queue-q15-diphtheria-is-a-bacterium',
    why: 'Queue Q15 (Shantanu, 2 October 2026): Diphtheria is a bacterium that releases its toxin, where it was a toxin card whose toxin nothing released. With the pack’s Diphtheria card a toxin again, the queue’s test must FAIL saying the card is not a bacterium (and the corpus, which compares the port with the original as ruled, fails with it).',
    file: 'packages/content/src/rules/deck.json',
    mutate: (t) =>
      t.replace(
        '"dz": "Diphtheria",\n      "type": "bacteria",',
        '"dz": "Diphtheria",\n      "type": "toxin",',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE DIPHTHERIA CARD IS NOT A BACTERIUM',
  },
  {
    id: 'queue-q15-anthrax-releases-its-toxin',
    why: 'Queue Q15: Anthrax goes with Diphtheria, a bacterium that releases Anthrax toxin. With Anthrax taken off the pack’s list of toxin makers, the queue’s test must FAIL saying Anthrax did not release its toxin.',
    file: 'packages/content/src/rules/invaders.json',
    mutate: (t) =>
      t.replace(
        '"Diphtheria": "Diphtheria toxin",\n    "Anthrax": "Anthrax toxin"',
        '"Diphtheria": "Diphtheria toxin"',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'ANTHRAX DID NOT RELEASE ITS TOXIN',
  },
  {
    id: 'queue-q16-the-engine-says-hidden-pathogen',
    why: 'Queue Q16 (Shantanu, 2 October 2026): the kind that holds two protozoa is named Hidden Pathogen, and the Killer T-Cell’s refusal for want of a target said hidden virus. With the port saying virus again, the queue’s test must FAIL saying the engine still says hidden virus.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace("err('No hidden pathogen in range.')", "err('No hidden virus in range.')"),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE ENGINE STILL SAYS HIDDEN VIRUS',
  },
  {
    id: 'queue-q17-the-net-leaves-a-hidden-pathogen',
    why: 'Queue Q17 (Shantanu, 6 December 2026; FINDINGS #136): a NET holds what is outside cells, and a hidden pathogen is inside one. With the port’s NET taking hidden pathogens again, the queue’s test must FAIL saying the NET caught a hidden pathogen.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) => t.replace("        iv.type !== 'hidden' &&\n", ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE NET CAUGHT A HIDDEN PATHOGEN',
  },
  {
    id: 'queue-q17-the-net-leaves-malaria',
    why: 'Queue Q17: malaria is a protozoan living inside liver cells and red cells, and the NET does not hold it either. With the port’s NET taking malaria again, the queue’s test must FAIL saying the NET caught malaria.',
    file: 'packages/engine/src/queries.ts',
    mutate: (t) => t.replace("        iv.type !== 'malaria' &&\n", ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE NET CAUGHT MALARIA',
  },
  {
    id: 'queue-q17-the-net-says-outside-your-cells',
    why: 'Queue Q17: the NET with nothing it may take says it holds microbes outside your cells. With the port’s refusal in the old words, the queue’s test must FAIL saying the refusal does not say so.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) => t.replace('living microbes outside your cells, but', 'living microbes, but'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: "THE NET'S REFUSAL DOES NOT SAY OUTSIDE YOUR CELLS",
  },
  {
    id: 'queue-q18-transfusion-malaria-arrives-in-the-blood',
    why: 'Queue Q18 (Shantanu, 6 December 2026; LOOK_PLAN §41): parasites in transfused blood are already inside red cells, so the card arrives in the blood stage. With the pack’s card unmarked, the queue’s test must FAIL saying it arrived as a sporozoite.',
    file: 'packages/content/src/rules/deck.json',
    mutate: (t) =>
      t.replace('      "lane": "blood",\n      "bloodStage": true\n', '      "lane": "blood"\n'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'TRANSFUSION MALARIA ARRIVED AS sporozoite',
  },
  {
    id: 'queue-q18-transfusion-malaria-heads-for-the-spleen-or-brain',
    why: 'Queue Q18: in the blood stage it heads where blood-stage malaria does. With the pack’s tropism sending it to the liver again, the queue’s test must FAIL naming the liver as where it went.',
    file: 'packages/content/src/rules/tropism.json',
    mutate: (t) =>
      t.replace('"Transfusion malaria": ["spleen", "brain"],', '"Transfusion malaria": ["liver"],'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: "to include 'liver'",
  },
  {
    id: 'reachability-finds-the-row-nothing-produces',
    why: 'FINDINGS #23 and queue Q15: the reachability report had to find Diphtheria toxin, the one record nothing produced, without being told. The content has no such record now, so the answer is demanded with Diphtheria taken out of the toxin makers the generator is handed. With the generator counting every FAMILY entry as producible, its test must FAIL saying the report did not find the row nothing produces.',
    file: 'tests/equivalence/reachability-report.ts',
    mutate: (t) =>
      t.replace(
        '    family: Object.keys(content.FAMILY).filter((d) => !producible.has(d)),',
        '    family: Object.keys(content.FAMILY).filter((d) => !producible.has(d) && false),',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/content-reachability.test.ts',
    expect: 'THE REPORT DID NOT FIND THE ROW NOTHING PRODUCES',
  },
  {
    id: 'ruled-record-is-in-the-pack',
    why: 'Queue Q15: Anthrax toxin is a record the original interface does not have, and the labels’ pin takes it out before comparing. With the record gone from the pack, the pin must FAIL saying a ruled record is not in the pack, so that the allowance cannot outlive what it allows.',
    file: 'packages/content/src/diseases/diseases.json',
    mutate: (t) => t.replace('    "Anthrax toxin": [1, 5, 5, 2, "Rare"],\n', ''),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/ui-content.test.ts',
    expect: 'A RULED RECORD IS NOT IN THE PACK',
  },
  {
    id: 'queue-q14-the-engine-says-coated',
    why: 'Queue Q14 (Shantanu, 2 October 2026): what an antibody does to a bacterium, a worm or a parasite is one thing with one word, coat; the engine said tagged in three sentences. With the port logging a coated bacterium as tagged again, the queue’s test must FAIL saying the engine still says tagged (and the corpus, which compares the port with the original as ruled, fails with it).',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        'else pushLog(g, `Antibody <b>coated</b> ${iv.disease}.`',
        'else pushLog(g, `Antibody <b>tagged</b> ${iv.disease}.`',
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE ENGINE STILL SAYS TAGGED',
  },
  {
    id: 'queue-q12-the-engine-says-easy',
    why: 'Queue Q12 (Shantanu, 1 and 2 October 2026): Training is renamed Easy, on the screens, in the printed texts and in the engine’s own messages. The engine named that difficulty in one message. With the port saying Training again, the queue’s test must FAIL saying the engine does not call it Easy (and the corpus, which compares the port with the original as ruled, fails with it).',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "'On Easy, immunity comes from SURVIVING",
        "'On Training, immunity comes from SURVIVING",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'THE ENGINE DOES NOT CALL IT EASY',
  },
  {
    id: 'queue-q11-no-venom-vaccine',
    why: 'Queue Q11 (Shantanu, 30 September 2026, "do whatever is scientifically accurate"): there is no vaccine against a venom. Venom acts in minutes and even a remembered response takes days; no vaccine against one is licensed for people. An engine that took one must fail against the original as ruled.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace(
        "if (cardNamed(dz)?.type === 'venom') {",
        "if (cardNamed(dz)?.type === 'no such type') {",
      ),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'a venom cannot be vaccinated against',
  },
  {
    id: 'queue-q11-no-memory-response-to-venom',
    why: 'Queue Q11: a venom meets no memory response, whatever memory a game carries. Games from before queue Q4 remember venoms killed by antivenom, and games from before Q11 venoms vaccinated against.',
    file: 'packages/engine/src/actions.ts',
    mutate: (t) =>
      t.replace("if (memoryHit(g, c.dz) && c.type !== 'venom') {", 'if (memoryHit(g, c.dz)) {'),
    gate: 'pnpm --filter @immunity-wars/equivalence exec vitest run src/queue-rules.test.ts',
    expect: 'meets no memory response on arrival',
  },
  {
    id: 'balance-normal-ap-strength',
    why: "FINDINGS #107: on Normal the fast panel control asserts the STRENGTH of a one-AP cut, since queue Q11 left its verdict a coin flip at that scale. A strength assertion must still fail when the cut is not there: here the mutant keeps Normal's five Action Points.",
    file: 'tests/balance/src/metrics-control.test.ts',
    mutate: (t) =>
      t.replace(
        'training:{ap:5,turns:15,spawn:"dice"}, normal:{ap:4,turns:20,spawn:"dice"}',
        'training:{ap:5,turns:15,spawn:"dice"}, normal:{ap:5,turns:20,spawn:"dice"}',
      ),
    gate: 'pnpm --filter @immunity-wars/balance exec vitest run src/metrics-control.test.ts',
    expect: 'the panel barely moved for a whole Action Point',
  },
  {
    id: 'balance-normal-brain-strength',
    why: "FINDINGS #121: on Normal the fast panel control asserts the STRENGTH of the Brain at integrity 1, since queue Q15's deck left its verdict a coin flip at that scale. A strength assertion must still fail when the change is not there: here the mutant keeps the Brain's two points.",
    file: 'tests/balance/src/metrics-control.test.ts',
    mutate: (t) =>
      t.replace(
        'replace: \'brain:   { name:"Brain",       kind:"vital",   integrity:1, branch:3,\',',
        'replace: \'brain:   { name:"Brain",       kind:"vital",   integrity:2,  branch:3,\',',
      ),
    gate: 'pnpm --filter @immunity-wars/balance exec vitest run src/metrics-control.test.ts',
    expect: "the panel barely moved for half the Brain's integrity",
  },
  {
    id: 'turbo-outside-reads-hashed',
    why: "FINDINGS #108: the equivalence suite reads the rulebook document, the reachability report and the original engine from outside its package, and turbo's hash did not see them, so a changed rulebook replayed a cached green for the test that pins the why boxes to it.",
    file: 'tests/equivalence/turbo.json',
    mutate: (t) => t.replace('        "$TURBO_ROOT$/docs/Immunity_Wars_Rulebook_v3_1.docx",\n', ''),
    gate: 'pnpm turbo:check',
    expect: 'TURBO TEST HASH BLIND TO A FILE IT READS',
  },
  {
    id: 'turbo-board-test-reads-hashed',
    why: 'FINDINGS #112, the same blind spot as #108, found a second time: the board’s test in packages/ui holds the page to two numbers written in Blender’s scripts and to the Clay manifest, all three outside packages/ui, so a changed script or manifest replayed a cached green on every verify since stage L4. They are declared in packages/ui/turbo.json; with one taken out, the turbo guard must FAIL naming it.',
    file: 'packages/ui/turbo.json',
    mutate: (t) => t.replace('        "$TURBO_ROOT$/tools/art-pipeline/clay/board.py",\n', ''),
    gate: 'pnpm turbo:check',
    expect: 'TURBO TEST HASH BLIND TO A FILE IT READS',
  },
  {
    id: 'room-bound-actions-owner-only',
    why: "FINDINGS #94, the relay's half: Produce, Coat, Neutralise and the four attacks name no piece, and the room, reading only `cell` and `organ`, let them through from any member. A room that stopped reading the table would again.",
    file: 'packages/room/src/room.ts',
    mutate: (t) => t.replace('  if (bound !== undefined) return bound;\n', ''),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'is refused from anyone who does not hold that piece',
  },
  {
    id: 'room-bound-actions-table-first',
    why: "FINDINGS #94: an action that can only be one piece's is that piece's whatever the message names. Reading the named cell first, a player holding the Neutrophil could engulf by saying so.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        "  if (bound !== undefined) return bound;\n  const cell = action['cell'];\n  if (typeof cell === 'string') return cell;\n",
        "  const cell = action['cell'];\n  if (typeof cell === 'string') return cell;\n  if (bound !== undefined) return bound;\n",
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: 'naming a piece the sender does hold does not make the action theirs',
  },
  {
    id: 'room-body-actions-captain-only',
    why: "FINDINGS #94: the body's actions, the vaccine lab, the clone, antivenom and the memory response, are the captain's on the screens (ruled 26 September 2026) and in the room (30 September). A room that did not check would take them from anyone.",
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace(
        'BODY_ACTIONS.has(name) && room.captain !== me.ref)',
        'BODY_ACTIONS.has(name) && room.captain !== me.ref && false)',
      ),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: "the body's actions are refused from anyone but the captain",
  },
  {
    id: 'room-body-actions-captain-allowed',
    why: 'FINDINGS #94, the permitting half: a room that refused the body from EVERYONE would pass the control above. The captain must still reach the engine.',
    file: 'packages/room/src/room.ts',
    mutate: (t) =>
      t.replace('BODY_ACTIONS.has(name) && room.captain !== me.ref)', 'BODY_ACTIONS.has(name))'),
    gate: 'pnpm --filter @immunity-wars/room test',
    expect: "the captain reaches the engine with the body's actions",
  },
  {
    id: 'room-and-screens-one-table',
    why: "FINDINGS #94: the room's table of whose each action is, and the screens' list of what each piece is offered, are two statements of one fact. Drifting apart, the screens would offer a button the room refuses.",
    file: 'packages/protocol/src/vocabulary.ts',
    mutate: (t) => t.replace("  nkkill: 'nk',", "  nkkill: 'tcell',"),
    gate: 'pnpm --filter @immunity-wars/session-tests exec vitest run src/seat-of-action.test.ts',
    expect: 'every action a cell is offered',
  },
];

/** Tracked-file status, used to prove the run restored everything it touched. */
function gitStatus(): string {
  return execSync('git status --porcelain', { cwd: REPO, encoding: 'utf8' }).trim();
}

/**
 * `--inert`: THE CHEAP HALF, on every `pnpm verify` and in CI's static job (FINDINGS #100). Every
 * control's mutation is applied in memory, never written, and none may leave its file unchanged. No
 * gate runs, so it takes a second. The full run below catches an inert control too, but only when
 * someone runs all of it: `room-no-ref-in-view` matched nothing from 25 to 30 September 2026, when
 * P3.7 renamed the line it mutates, and nothing said so until the next full run.
 */
if (process.argv[2] === '--inert') {
  const inert = CONTROLS.filter((c) => {
    const path = join(REPO, c.file);
    if (!existsSync(path)) return true;
    const text = readFileSync(path, 'utf8');
    return c.mutate(text) === text;
  });
  for (const c of inert) {
    console.log(`✗ ${c.id} THE MUTATION DID NOTHING — this control is inert (${c.file})`);
  }
  if (inert.length > 0) {
    console.log(`${String(inert.length)} of ${String(CONTROLS.length)} controls are inert.`);
    process.exit(1);
  }
  console.log(`${String(CONTROLS.length)} controls, and every mutation changes its file.`);
  process.exit(0);
}

const before = gitStatus();

const only = process.argv[2];
const selected = only ? CONTROLS.filter((c) => c.id === only) : CONTROLS;
if (selected.length === 0) {
  console.error(
    `unknown control ${JSON.stringify(only)}; known: ${CONTROLS.map((c) => c.id).join(', ')}`,
  );
  process.exit(2);
}

/** Run a gate. Returns combined output and whether it failed. */
console.log('='.repeat(95));
console.log('CI SELF-TEST — every gate made to fail on purpose, with the right diagnostic,');
console.log('              and, where a rule also PERMITS something, made to stay green on that');
console.log('='.repeat(95));
console.log('');

let problems = 0;
let ran = 0;

for (const control of selected) {
  const path = join(REPO, control.file);
  if (!existsSync(path)) {
    console.log(`✗ ${control.id.padEnd(20)} target file missing: ${control.file}`);
    problems += 1;
    continue;
  }
  const original = readFileSync(path, 'utf8');
  const mutated = control.mutate(original);

  if (mutated === original) {
    // An inert control is the worst outcome: it reports nothing wrong while checking nothing.
    console.log(`✗ ${control.id.padEnd(20)} THE MUTATION DID NOTHING — this control is inert`);
    console.log(`    ${control.file} no longer contains what the mutation looks for.`);
    problems += 1;
    continue;
  }

  ran += 1;
  let verdict: { failed: boolean; output: string } = { failed: false, output: '' };
  let cut: GateOutputCut | null = null;
  try {
    writeRetrying(path, mutated);
    verdict = runGate(control.gate, REPO);
  } catch (e) {
    // More output than is held is not a verdict either way (tools/ci/run-gate.ts). Said after the
    // file is put back, below.
    if (!(e instanceof GateOutputCut)) throw e;
    cut = e;
  } finally {
    // Through a lock, and loudly if it never lifts (FINDINGS #106): dying here left the engine
    // mutated in the tree once, with nothing on the screen to say so.
    try {
      writeRetrying(path, original);
    } catch (e) {
      console.log(`✗ COULD NOT RESTORE ${control.file}: ${String(e)}`);
      console.log(`    It is still MUTATED. Before anything else: git checkout -- ${control.file}`);
      process.exit(3);
    }
  }

  if (cut !== null) {
    console.log(`✗ ${control.id.padEnd(28)} ${control.gate}`);
    console.log(`    ${cut.message}`);
    process.exit(2);
  }

  if (control.mustPass) {
    // Inverted: the mutation is legitimate and the gate must stay green.
    const ok = !verdict.failed;
    console.log(`${ok ? '✓' : '✗'} ${control.id.padEnd(28)} ${control.gate}`);
    if (ok) {
      console.log('    stayed green on a PERMITTED edge, as it must');
    } else {
      console.log(`    THE GATE WENT RED on something it is supposed to allow: ${control.why}`);
      console.log(`    ${verdict.output.split('\n').filter(Boolean).slice(-TAIL).join('\n    ')}`);
      problems += 1;
    }
    continue;
  }

  const sawDiagnostic = verdict.output.includes(control.expect);
  const ok = verdict.failed && sawDiagnostic;
  console.log(`${ok ? '✓' : '✗'} ${control.id.padEnd(28)} ${control.gate}`);
  if (ok) {
    console.log(`    failed, and said "${control.expect}"`);
  } else if (!verdict.failed) {
    console.log(`    THE GATE PASSED. It did not notice: ${control.why}`);
    problems += 1;
  } else {
    console.log(
      `    failed, but WITHOUT "${control.expect}" — it may be failing for another reason`,
    );
    console.log(`    ${verdict.output.split('\n').filter(Boolean).slice(-TAIL).join('\n    ')}`);
    problems += 1;
  }
}

// Restoration is verified rather than assumed: this script edits tracked files.
//
// Compared against the state BEFORE the run, not against "clean". Uncommitted work is the normal
// case for whoever runs this, and a check that cannot tell "I failed to restore your files" from
// "you had edits already" is a check that cries wolf until someone deletes it.
const after = gitStatus();
if (after !== before) {
  console.error('\nTHE WORKING TREE CHANGED ACROSS THIS RUN. Files may not have been restored.');
  console.error(`  before:\n${before || '    (clean)'}`);
  console.error(`  after:\n${after || '    (clean)'}`);
  console.error('\nRestore with: git checkout -- .');
  process.exit(2);
}

if (ran === 0) {
  console.error('\nVACUITY: no control ran. This is not a check.');
  process.exit(2);
}

console.log(`\n${ran} gate(s) exercised, working tree clean.`);
if (problems > 0) {
  console.error(
    `\n${problems} GATE(S) DID NOT BEHAVE AS SPECIFIED.\n` +
      'A gate that does not fire is a gate nobody has falsified — it will report green through\n' +
      'exactly the defect it was built to catch.',
  );
  process.exit(1);
}
console.log('Every gate behaved as specified: red where it must, green where it must.');
