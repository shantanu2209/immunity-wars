/**
 * STEP 2 CELL SKETCH REVIEW PAGE (`/cells.html`).
 * Final choices (26 December 2026):
 * - Monocyte, B-Cell, Eosinophil from A
 * - Neutrophil from A with protruding NET outline
 * - Killer T-Cell, NK Cell from C
 * - Helper T-Cell = Alt A (chosen by Shantanu; C removed)
 * - Monocyte gold separated from Helper T pearl
 * - Lymphocytes scaled near 65% vs Monocyte 100%
 * - Eosinophil pink vs EUK magenta measured via CIE76 `apart()` (`tools/art-pipeline/clay/vision.ts`)
 * - All 16 resident macrophages share one rooted macrophage cell body + organ colour + 1 small feature
 *   shown at board size (44px), solid black silhouette, and all 3 colour-vision views + closest pairs!
 */
import { COLOUR, RADIUS, TYPE } from '@immunity-wars/ui/kit';
import { useState, type CSSProperties, type ReactElement } from 'react';

import { CellGlyph, ResidentCellGlyph } from './cellArt';
import {
  BASE_WELL_HEX,
  BOARD_HEX,
  CELL_SPECS,
  EUK_GERMS,
  GERM_SAMPLES,
  REJECTED_DEEP_COBALT_NK,
  RESIDENTS,
  VISIONS,
  VISION_LABELS,
  apart,
  closestResidentPairs,
  colorsFor,
  contrastRatio,
  type PaletteMode,
  type Vision,
} from './cellMetrics';

const CVD_MATRICES: Record<Exclude<Vision, 'full'>, string> = {
  protan: '0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0',
  deutan: '0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0',
  tritan: '1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0',
};

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: `1px solid ${active ? COLOUR.mint : COLOUR.creamSunkEdge}`,
        background: active ? COLOUR.mint : COLOUR.well,
        color: active ? COLOUR.mintInk : COLOUR.onDark,
        borderRadius: RADIUS.pill,
        padding: '5px 12px',
        fontFamily: TYPE.family,
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

const CARD_BOX: CSSProperties = {
  background: COLOUR.board,
  borderRadius: 14,
  border: '1px solid rgba(159, 192, 194, 0.25)',
  padding: 14,
};

export function CellSketches(): ReactElement {
  const [palette, setPalette] = useState<PaletteMode>('proposed');
  const [cvd, setCvd] = useState<Vision>('full');
  const [resSilhouette, setResSilhouette] = useState(false);

  const filterUrl = cvd === 'full' ? undefined : `url(#cvd-${cvd})`;
  const eos = CELL_SPECS.find((c) => c.key === 'eosinophil')!;
  const eosHex = colorsFor(eos, palette).fill;
  const closest = closestResidentPairs(cvd, 5);

  return (
    <div
      style={{
        padding: 16,
        maxWidth: 1180,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {(Object.keys(CVD_MATRICES) as Array<Exclude<Vision, 'full'>>).map((key) => (
            <filter id={`cvd-${key}`} key={key}>
              <feColorMatrix type="matrix" values={CVD_MATRICES[key]} />
            </filter>
          ))}
        </defs>
      </svg>

      <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 style={{ ...TYPE.title, margin: 0, color: COLOUR.onDark }}>
          Immunity Wars — Final Cell Sketches (A + C + Alt A)
        </h1>
        <p style={{ ...TYPE.body, margin: 0, color: COLOUR.onDarkSoft }}>
          Helper T-Cell is Alt A. Lymphocytes are scaled near 65% vs Monocyte 100%. All 16 resident
          macrophages share a rooted macrophage body with organ colour and one feature.
        </p>
      </header>

      {/* Toolbar */}
      <div style={{ ...CARD_BOX, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <strong style={{ fontSize: 12 }}>Palette:</strong>
        <Pill active={palette === 'proposed'} onClick={() => setPalette('proposed')}>
          Proposed (germ-safe)
        </Pill>
        <Pill active={palette === 'present'} onClick={() => setPalette('present')}>
          Present clay colours
        </Pill>
        <span style={{ opacity: 0.4 }}>|</span>
        <strong style={{ fontSize: 12 }}>Vision:</strong>
        {VISIONS.map((v) => (
          <Pill key={v} active={cvd === v} onClick={() => setCvd(v)}>
            {VISION_LABELS[v]}
          </Pill>
        ))}
      </div>

      {/* Seven cells */}
      <section style={{ ...CARD_BOX, filter: filterUrl }}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 8px', color: COLOUR.onDark }}>
          The Seven Cells (Card · Board · Real-Scale Silhouette)
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(138px, 1fr))',
            gap: 10,
          }}
        >
          {CELL_SPECS.map((spec) => {
            const cardPx = Math.round(92 * spec.relativeScale);
            const boardPx = Math.round(48 * spec.relativeScale);
            const silPx = Math.round(32 * spec.relativeScale);
            return (
              <div
                key={spec.key}
                style={{
                  background: COLOUR.well,
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 7,
                  border: '1px solid rgba(244,232,210,0.14)',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <strong style={{ fontSize: 12.5, color: COLOUR.onDark }}>{spec.name}</strong>
                  <div style={{ fontSize: 10, color: COLOUR.gold }}>
                    {spec.source} · {Math.round(spec.relativeScale * 100)}%
                  </div>
                </div>
                <div style={{ width: 96, height: 96, display: 'grid', placeItems: 'center' }}>
                  <CellGlyph spec={spec} palette={palette} size={cardPx} />
                </div>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    background: COLOUR.well,
                    border: `3px solid ${COLOUR.creamEdge}`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CellGlyph spec={spec} palette={palette} size={boardPx} />
                </div>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 8,
                    background: COLOUR.cream,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CellGlyph spec={spec} palette={palette} size={silPx} silhouette />
                </div>
                <span style={{ fontSize: 10, color: COLOUR.onDarkSoft, textAlign: 'center' }}>
                  {spec.cue}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Beside real germs + Eosinophil vs EUK CIE76 table */}
      <section style={{ ...CARD_BOX, background: BOARD_HEX }}>
        <div style={{ filter: filterUrl }}>
          <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
            Beside Real Germs on Board Ground ({BOARD_HEX})
          </h2>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <strong style={{ fontSize: 11, color: COLOUR.mint, width: 64 }}>YOURS:</strong>
            {CELL_SPECS.map((spec) => (
              <div
                key={spec.key}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    background: COLOUR.well,
                    border: `2.5px solid ${COLOUR.creamEdge}`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CellGlyph
                    spec={spec}
                    palette={palette}
                    size={Math.round(44 * spec.relativeScale)}
                  />
                </div>
                <span style={{ fontSize: 9.5, color: COLOUR.onDark }}>{spec.name}</span>
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <strong style={{ fontSize: 11, color: COLOUR.coralLit, width: 64 }}>GERMS:</strong>
            {GERM_SAMPLES.map((g) => (
              <div
                key={g.file}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
              >
                <img
                  alt={g.label}
                  src={`/art/clay/board/${g.file}@3x.webp`}
                  style={{ width: 46, height: 46, display: 'block' }}
                />
                <span style={{ fontSize: 9.5, color: COLOUR.onDarkSoft }}>{g.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 12, color: COLOUR.onDarkSoft }}>
          <strong style={{ color: COLOUR.onDark }}>
            Eosinophil ({eosHex}) vs EUK magenta — CIE76 (`clay/vision.ts` formula, min 10):
          </strong>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {EUK_GERMS.map((g) => (
              <li key={g.file}>
                {g.label} ({g.hex}):{' '}
                {VISIONS.map(
                  (v) => `${VISION_LABELS[v]} ${apart(eosHex, g.hex, v).toFixed(1)}`,
                ).join(' · ')}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 16 Resident Macrophages */}
      <section style={{ ...CARD_BOX, background: BOARD_HEX }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div>
            <h2 style={{ ...TYPE.heading, margin: 0, color: COLOUR.onDark }}>
              The 16 Resident Macrophages (Shared Cell Body + Colour + Feature)
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: COLOUR.onDarkSoft }}>
              Shown at board size (44px) with active vision filter ({VISION_LABELS[cvd]}). Closest
              pairs listed below.
            </p>
          </div>
          <Pill active={resSilhouette} onClick={() => setResSilhouette((v) => !v)}>
            {resSilhouette ? 'Showing silhouettes' : 'Black silhouette test'}
          </Pill>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))',
            gap: 8,
            filter: resSilhouette ? undefined : filterUrl,
          }}
        >
          {RESIDENTS.map((r) => (
            <div
              key={r.organ}
              style={{
                background: resSilhouette ? COLOUR.cream : COLOUR.well,
                borderRadius: 10,
                padding: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                border: '1px solid rgba(244,232,210,0.12)',
              }}
            >
              <ResidentCellGlyph resident={r} size={44} silhouette={resSilhouette} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: resSilhouette ? COLOUR.ink : COLOUR.onDark,
                    lineHeight: 1.2,
                  }}
                >
                  {r.name}
                </div>
                <div
                  style={{
                    fontSize: 9.5,
                    color: resSilhouette ? COLOUR.inkSoft : COLOUR.onDarkSoft,
                  }}
                >
                  {r.feature}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: COLOUR.onDarkSoft }}>
          <strong style={{ color: COLOUR.onDark }}>
            Closest resident colour pairs ({VISION_LABELS[cvd]}):
          </strong>{' '}
          {closest.map((p) => `${p.a} / ${p.b} (${p.dist.toFixed(1)})`).join(' · ')}
        </p>
      </section>

      {/* Contrast table */}
      <section style={CARD_BOX}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
          Contrast vs Base Well ({BASE_WELL_HEX})
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(159,192,194,0.3)' }}>
                <th style={{ padding: '6px 8px' }}>Cell</th>
                <th style={{ padding: '6px 8px' }}>Present</th>
                <th style={{ padding: '6px 8px' }}>Proposed</th>
                <th style={{ padding: '6px 8px' }}>Active vs Well</th>
                <th style={{ padding: '6px 8px' }}>Note</th>
              </tr>
            </thead>
            <tbody>
              {CELL_SPECS.map((c) => {
                const active = colorsFor(c, palette);
                const r = contrastRatio(active.fill, BASE_WELL_HEX);
                return (
                  <tr key={c.key} style={{ borderBottom: '1px solid rgba(159,192,194,0.14)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 800 }}>{c.name}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{c.presentFill}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>
                      {c.proposedFill}
                    </td>
                    <td
                      style={{
                        padding: '6px 8px',
                        fontWeight: 900,
                        color: r >= 3 ? COLOUR.mint : COLOUR.coralLit,
                      }}
                    >
                      {r.toFixed(2)}:1 {r >= 3 ? 'PASS' : 'FAIL'}
                    </td>
                    <td style={{ padding: '6px 8px', color: COLOUR.onDarkSoft }}>{c.colourNote}</td>
                  </tr>
                );
              })}
              <tr style={{ background: 'rgba(232,103,74,0.14)' }}>
                <td style={{ padding: '6px 8px', fontWeight: 800 }}>NK (REJECTED deep cobalt)</td>
                <td style={{ padding: '6px 8px' }}>—</td>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>
                  {REJECTED_DEEP_COBALT_NK}
                </td>
                <td style={{ padding: '6px 8px', fontWeight: 900, color: COLOUR.coralLit }}>
                  {contrastRatio(REJECTED_DEEP_COBALT_NK, BASE_WELL_HEX).toFixed(2)}:1 FAIL
                </td>
                <td style={{ padding: '6px 8px', color: COLOUR.onDarkSoft }}>
                  Too dark against #193033 well.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
