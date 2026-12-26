/**
 * UAT-ONLY ISSUE REPORT TOOL (Step 1 of the overhaul plan).
 *
 * Captures the current game state (JSON deep-clone with `undo` omitted, matching the legacy
 * `captureSolo` workflow) plus the last 20 actions and a tester note.
 *
 * Strictly zero personal or device data (no user IDs, cookies, emails, player names, room codes,
 * or `pid` values) to respect the DPDP constraint in CLAUDE.md.
 *
 * Gated on `TUTOR_BUILD` (`vite build --mode uat`) in `main.tsx`: never shown or wired in the
 * public web app or the Android store build.
 */
import {
  LocalSession,
  MemoryStorage,
  type ActionOutcome,
  type ViewState,
} from '@immunity-wars/session';
import { z } from 'zod';

export const MAX_REPORT_ACTIONS = 20;

export const ReportActionSchema = z.object({
  at: z.string(),
  action: z.string(),
  params: z.record(z.string(), z.unknown()),
  ok: z.boolean(),
  error: z.string().optional(),
});

export type ReportAction = z.infer<typeof ReportActionSchema>;

export const UatReportSchema = z.object({
  v: z.literal(1),
  capturedAt: z.string(),
  build: z.string(),
  screen: z.string(),
  turn: z.number().int().nonnegative(),
  phase: z.string(),
  difficulty: z.string(),
  locale: z.string().optional(),
  viewport: z.string().optional(),
  note: z.string().max(2000),
  recentActions: z.array(ReportActionSchema).max(MAX_REPORT_ACTIONS),
  /** What Undo offered, and why not when it did not (26 December 2026). */
  undo: z
    .object({
      available: z.boolean(),
      moves: z.number(),
      reason: z.string(),
      committedBy: z.string().nullable(),
    })
    .optional(),
  state: z.record(z.string(), z.unknown()).nullable(),
});

export type UatReport = z.infer<typeof UatReportSchema>;

/** Strips internal player-ref keys (`pid`) and returns a safe JSON-serialisable copy of params. */
function sanitiseParams(action: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(action)) {
    if (k === 'action' || k === 'pid') continue;
    try {
      out[k] = JSON.parse(JSON.stringify(v)) as unknown;
    } catch {
      out[k] = String(v);
    }
  }
  return out;
}

/** Rolling buffer of the last `MAX_REPORT_ACTIONS` actions sent through a local UAT session. */
export class ReportActionLog {
  private entries: ReportAction[] = [];

  clear(): void {
    this.entries = [];
  }

  record(
    action: Record<string, unknown>,
    outcome: ActionOutcome,
    now: () => Date = () => new Date(),
  ): void {
    const entry: ReportAction = {
      at: now().toISOString(),
      action: typeof action['action'] === 'string' ? action['action'] : 'unknown',
      params: sanitiseParams(action),
      ok: outcome.ok,
      ...(outcome.ok || !outcome.error ? {} : { error: outcome.error }),
    };
    this.entries.push(entry);
    if (this.entries.length > MAX_REPORT_ACTIONS) {
      this.entries = this.entries.slice(-MAX_REPORT_ACTIONS);
    }
  }

  list(): readonly ReportAction[] {
    return this.entries.slice();
  }

  /**
   * Wraps `session.sendAction` in place so every action attempted during a UAT game is recorded
   * without modifying the engine or session classes.
   */
  attach(session: LocalSession, now: () => Date = () => new Date()): LocalSession {
    const orig = session.sendAction.bind(session);
    session.sendAction = async (action: Record<string, unknown>): Promise<ActionOutcome> => {
      const outcome = await orig(action);
      this.record(action, outcome, now);
      return outcome;
    };
    return session;
  }
}

export function buildUatReport(input: {
  session: LocalSession | null;
  view: ViewState | null;
  build: string;
  screen: string;
  note: string;
  actions: readonly ReportAction[];
  locale?: string;
  viewport?: string;
  now?: Date;
}): UatReport {
  const now = input.now ?? new Date();
  const state = input.session ? input.session.exportReportState() : null;
  const view = input.view ?? {};
  const turnRaw = Number(view['turn'] ?? state?.['turn'] ?? 0);
  const turn = Number.isFinite(turnRaw) && turnRaw >= 0 ? Math.floor(turnRaw) : 0;
  const phase = typeof view['phase'] === 'string' ? view['phase'] : 'none';
  const difficulty =
    typeof view['difficulty'] === 'string'
      ? view['difficulty']
      : typeof state?.['difficulty'] === 'string'
        ? state['difficulty']
        : 'none';

  return UatReportSchema.parse({
    v: 1,
    capturedAt: now.toISOString(),
    build: input.build,
    screen: input.screen,
    turn,
    phase,
    difficulty,
    ...(input.locale ? { locale: input.locale } : {}),
    ...(input.viewport ? { viewport: input.viewport } : {}),
    note: input.note.trim().slice(0, 2000),
    recentActions: input.actions.slice(-MAX_REPORT_ACTIONS),
    ...(input.session ? { undo: input.session.getView().undo } : {}),
    state,
  });
}

export type ResumeReportResult =
  | { readonly ok: true; readonly session: LocalSession }
  | { readonly ok: false; readonly error: 'no-state' | 'corrupt-state' };

/**
 * Safely resumes a report's saved state in an isolated `MemoryStorage` session so the tester's
 * own IndexedDB autosave is never touched and a damaged file never crashes the app.
 */
export function resumeReportState(state: Record<string, unknown> | null): ResumeReportResult {
  if (state === null) return { ok: false, error: 'no-state' };
  let session: LocalSession | null = null;
  try {
    session = LocalSession.resume(state, {
      storage: new MemoryStorage(),
      saveId: 'report-view',
    });
    // Force a full view read to catch missing engine fields immediately.
    session.getView();
    return { ok: true, session };
  } catch {
    session?.dispose();
    return { ok: false, error: 'corrupt-state' };
  }
}

export type ParseReportResult =
  | { readonly ok: true; readonly report: UatReport }
  | { readonly ok: false; readonly error: string };

export function parseUatReport(raw: string): ParseReportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'not-json' };
  }
  const result = UatReportSchema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, error: 'invalid-schema' };
  }
  return { ok: true, report: result.data };
}

export function reportFilename(report: UatReport): string {
  const stamp = report.capturedAt.replace(/[:.]/g, '-');
  return `iw-report-T${String(report.turn)}-${stamp}.json`;
}

export function downloadUatReport(report: UatReport): void {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = reportFilename(report);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
