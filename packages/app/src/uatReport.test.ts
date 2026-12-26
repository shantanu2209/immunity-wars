import { LocalSession, MemoryStorage } from '@immunity-wars/session';
import { describe, expect, it } from 'vitest';

import {
  MAX_REPORT_ACTIONS,
  ReportActionLog,
  buildUatReport,
  parseUatReport,
  reportFilename,
  resumeReportState,
} from './uatReport';

describe('UAT report tool', () => {
  it('captures a valid report without undo or player identifiers and resumes cleanly', async () => {
    const log = new ReportActionLog();
    const session = log.attach(
      LocalSession.createGame(
        { difficulty: 'normal' },
        { storage: new MemoryStorage(), saveId: 'test' },
      ),
    );
    await session.sendAction({ action: 'draw' });

    const view = session.getView().game;
    const report = buildUatReport({
      session,
      view,
      build: 'uat-20261226',
      screen: 'play',
      note: 'Saw unexpected state after draw',
      actions: log.list(),
      locale: 'hi',
      viewport: '697x330',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });

    expect(report.v).toBe(1);
    expect(report.locale).toBe('hi');
    expect(report.viewport).toBe('697x330');
    expect(report.turn).toBe(Number(view['turn']));
    expect(report.state?.['undo']).toBeUndefined();
    expect(report.recentActions).toHaveLength(1);
    expect(report.recentActions[0]?.action).toBe('draw');
    expect(report.recentActions[0]?.params['pid']).toBeUndefined();
    expect(reportFilename(report)).toMatch(/^iw-report-T\d+-2026-12-26T12-00-00-000Z\.json$/);

    const parsed = parseUatReport(JSON.stringify(report));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const resumed = resumeReportState(parsed.report.state);
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(resumed.session.getView().game['turn']).toBe(view['turn']);
    expect(resumed.session.getView().game['phase']).toBe(view['phase']);
    expect(resumed.session.getView().game['difficulty']).toBe(view['difficulty']);
    resumed.session.dispose();
    session.dispose();
  });

  it('refuses a damaged report state without crashing', () => {
    expect(resumeReportState({})).toEqual({ ok: false, error: 'corrupt-state' });
    expect(resumeReportState({ broken: true })).toEqual({ ok: false, error: 'corrupt-state' });
    expect(resumeReportState(null)).toEqual({ ok: false, error: 'no-state' });
  });

  it('supports reporting a non-play screen such as the title with state: null', () => {
    const report = buildUatReport({
      session: null,
      view: null,
      build: 'uat-20261226',
      screen: 'title',
      note: 'Layout glitch on title',
      actions: [],
      locale: 'en',
      viewport: '360x697',
    });
    expect(report.screen).toBe('title');
    expect(report.state).toBeNull();
    expect(parseUatReport(JSON.stringify(report)).ok).toBe(true);
  });

  it('keeps only the last 20 actions and strips pid from recorded params', () => {
    const log = new ReportActionLog();
    for (let i = 0; i < MAX_REPORT_ACTIONS + 7; i += 1) {
      log.record({ action: 'move', seq: i, pid: 'secret-pid' }, { ok: true });
    }
    const list = log.list();
    expect(list).toHaveLength(MAX_REPORT_ACTIONS);
    expect(list[0]?.params['seq']).toBe(7);
    expect(list[list.length - 1]?.params['seq']).toBe(26);
    expect(list.every((a) => !('pid' in a.params))).toBe(true);
  });

  it('rejects malformed JSON, invalid schema, and oversized action logs', () => {
    expect(parseUatReport('{bad json').ok).toBe(false);
    expect(parseUatReport(JSON.stringify({ v: 2 })).ok).toBe(false);
    expect(
      parseUatReport(
        JSON.stringify({
          v: 1,
          capturedAt: '2026-12-26T00:00:00.000Z',
          build: 'uat',
          screen: 'play',
          turn: 1,
          phase: 'command',
          difficulty: 'normal',
          note: '',
          recentActions: Array.from({ length: MAX_REPORT_ACTIONS + 1 }, () => ({
            at: '2026-12-26T00:00:00.000Z',
            action: 'move',
            params: {},
            ok: true,
          })),
          state: {},
        }),
      ).ok,
    ).toBe(false);
  });
});
