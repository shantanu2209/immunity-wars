/**
 * UAT-ONLY REPORT DIALOG & LOADED-REPORT BANNER.
 * Rendered solely when `TUTOR_BUILD` is true in `main.tsx`.
 */
import { t } from '@immunity-wars/ui';
import { COLOUR, KitButton, RADIUS, TYPE, kitCardStyle } from '@immunity-wars/ui/kit';
import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import type { UatReport } from './uatReport';

const OVERLAY: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(4, 18, 22, 0.72)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 60,
  padding: 16,
  boxSizing: 'border-box',
};

const CARD: CSSProperties = {
  ...kitCardStyle,
  width: 'min(92vw, 420px)',
  padding: '16px 18px 20px',
  boxSizing: 'border-box',
  outline: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};

const TEXTAREA: CSSProperties = {
  width: '100%',
  minHeight: 96,
  boxSizing: 'border-box',
  borderRadius: RADIUS.control,
  border: `2px solid ${COLOUR.creamSunkEdge}`,
  background: COLOUR.creamLit,
  color: COLOUR.ink,
  fontFamily: TYPE.family,
  fontSize: '0.9375rem',
  padding: '10px 12px',
  resize: 'vertical',
};

export function UatReportModal({
  build,
  screen,
  turn,
  phase,
  actionCount,
  onDownload,
  onCancel,
}: {
  build: string;
  screen: string;
  turn: number;
  phase: string;
  actionCount: number;
  onDownload: (note: string) => void;
  onCancel: () => void;
}): ReactElement {
  const [note, setNote] = useState('');
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div style={OVERLAY}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t('uatReport.title')}
        data-uat-report-modal=""
        style={CARD}
      >
        <h2 style={{ ...TYPE.heading, color: COLOUR.ink, margin: 0 }}>{t('uatReport.title')}</h2>
        <p style={{ ...TYPE.body, color: COLOUR.inkSoft, margin: 0 }}>
          {t('uatReport.summary', {
            build,
            turn: String(turn),
            phase,
            screen,
            n: String(actionCount),
          })}
        </p>
        <label
          style={{
            ...TYPE.body,
            color: COLOUR.ink,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <span>{t('uatReport.noteLabel')}</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('uatReport.notePlaceholder')}
            style={TEXTAREA}
          />
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          <KitButton kind="go" onPress={() => onDownload(note)} style={{ flex: 1 }}>
            {t('uatReport.download')}
          </KitButton>
          <KitButton onPress={onCancel} style={{ flex: 1 }}>
            {t('uatReport.cancel')}
          </KitButton>
        </div>
      </div>
    </div>
  );
}

export function UatReportBanner({
  report,
  onDismiss,
}: {
  report: UatReport;
  onDismiss: () => void;
}): ReactElement {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      data-uat-report-banner=""
      style={{
        background: COLOUR.cream,
        color: COLOUR.ink,
        borderBottom: `2px solid ${COLOUR.goldEdge}`,
        padding: '8px 12px',
        fontFamily: TYPE.family,
        fontSize: '0.8125rem',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <strong>
          {t('uatReport.bannerTitle', { turn: String(report.turn), phase: report.phase })}
        </strong>
        <div style={{ display: 'flex', gap: 6 }}>
          <KitButton
            onPress={() => setExpanded((v) => !v)}
            style={{ minHeight: 36, padding: '0 10px', fontSize: '0.75rem' }}
          >
            {t('uatReport.bannerActions', { n: String(report.recentActions.length) })}
          </KitButton>
          <KitButton
            onPress={onDismiss}
            style={{ minHeight: 36, padding: '0 10px', fontSize: '0.75rem' }}
          >
            {t('uatReport.dismiss')}
          </KitButton>
        </div>
      </div>
      {report.note ? <div style={{ color: COLOUR.inkSoft }}>{report.note}</div> : null}
      {expanded && report.recentActions.length > 0 ? (
        <pre
          style={{
            margin: 0,
            maxHeight: 160,
            overflow: 'auto',
            background: COLOUR.creamSunk,
            borderRadius: 8,
            padding: 8,
            fontSize: '0.75rem',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {report.recentActions
            .map(
              (a, i) =>
                `${String(i + 1)}. ${a.action} ${JSON.stringify(a.params)} ${a.ok ? 'ok' : `err:${a.error ?? ''}`}`,
            )
            .join('\n')}
        </pre>
      ) : null}
    </div>
  );
}
