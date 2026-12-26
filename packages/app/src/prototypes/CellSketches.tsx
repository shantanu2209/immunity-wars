/**
 * STEP 2 CELL SKETCH REVIEW PAGE (`/cells.html`).
 *
 * Shows 4 distinct visual directions for all 7 immune cells before ANY Blender asset is modified:
 * - Card size (84px), Board size (44px), and 28×28px solid black silhouette test
 * - Live WCAG contrast ratios against the `#193033` base well & `#1c484d` board
 *   (explicitly comparing brighter violet NK `#A98BFF` PASS vs rejected deep cobalt `#3B4C9B` FAIL)
 * - Colour-blindness simulator (Normal / Protanopia / Deuteranopia / Tritanopia) via `feColorMatrix`
 */
import { COLOUR, RADIUS, TYPE } from '@immunity-wars/ui/kit';
import { useState, type CSSProperties, type ReactElement } from 'react';

import { CellGlyph } from './cellArt';
import {
  BASE_WELL_HEX,
  BOARD_HEX,
  CELL_SPECS,
  DIRECTIONS,
  REJECTED_DEEP_COBALT_NK,
  contrastRatio,
  type SketchDirection,
} from './cellMetrics';

type CvdMode = 'normal' | 'protan' | 'deutan' | 'tritan';

const CVD_MATRICES: Record<Exclude<CvdMode, 'normal'>, string> = {
  protan:
    '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
  deutan:
    '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
  tritan:
    '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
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
  const [sizeMode, setSizeMode] = useState<'all' | 'card' | 'board' | 'silhouette'>('all');
  const [cvd, setCvd] = useState<CvdMode>('normal');
  const [picked, setPicked] = useState<SketchDirection | null>(null);

  const filterUrl = cvd === 'normal' ? undefined : `url(#cvd-${cvd})`;

  return (
    <div style={{ padding: 16, maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hidden SVG colour-blindness matrices */}
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {(Object.keys(CVD_MATRICES) as Array<Exclude<CvdMode, 'normal'>>).map((key) => (
            <filter id={`cvd-${key}`} key={key}>
              <feColorMatrix type="matrix" values={CVD_MATRICES[key]} />
            </filter>
          ))}
        </defs>
      </svg>

      <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 style={{ ...TYPE.title, margin: 0, color: COLOUR.onDark }}>
          Immunity Wars — Step 2 Cell Sketches
        </h1>
        <p style={{ ...TYPE.body, margin: 0, color: COLOUR.onDarkSoft }}>
          Compare 4 non-circular, function-driven directions across all 7 immune cells before any Blender model is changed.
        </p>
      </header>

      {/* Toolbar */}
      <div
        style={{
          ...CARD_BOX,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <strong style={{ fontSize: 12 }}>View:</strong>
        <Pill active={sizeMode === 'all'} onClick={() => setSizeMode('all')}>
          Card + Board + 28px Silhouette
        </Pill>
        <Pill active={sizeMode === 'card'} onClick={() => setSizeMode('card')}>
          Card (84px)
        </Pill>
        <Pill active={sizeMode === 'board'} onClick={() => setSizeMode('board')}>
          Board (44px)
        </Pill>
        <Pill active={sizeMode === 'silhouette'} onClick={() => setSizeMode('silhouette')}>
          28px Solid Black Silhouette
        </Pill>
        <span style={{ opacity: 0.4 }}>|</span>
        <strong style={{ fontSize: 12 }}>Colour-vision:</strong>
        <Pill active={cvd === 'normal'} onClick={() => setCvd('normal')}>
          Normal
        </Pill>
        <Pill active={cvd === 'protan'} onClick={() => setCvd('protan')}>
          Protanopia
        </Pill>
        <Pill active={cvd === 'deutan'} onClick={() => setCvd('deutan')}>
          Deuteranopia
        </Pill>
        <Pill active={cvd === 'tritan'} onClick={() => setCvd('tritan')}>
          Tritanopia
        </Pill>
      </div>

      {/* 4 visual directions matrix */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, filter: filterUrl }}>
        {DIRECTIONS.map((dir) => {
          const isPicked = picked === dir.id;
          return (
            <section
              key={dir.id}
              style={{
                ...CARD_BOX,
                border: isPicked ? `2.5px solid ${COLOUR.mint}` : CARD_BOX.border,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ ...TYPE.heading, margin: 0, color: COLOUR.onDark }}>{dir.label}</h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: COLOUR.onDarkSoft }}>
                    {dir.note}
                  </p>
                </div>
                <Pill active={isPicked} onClick={() => setPicked(isPicked ? null : dir.id)}>
                  {isPicked ? 'Preferred' : 'Mark preferred'}
                </Pill>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))',
                  gap: 10,
                }}
              >
                {CELL_SPECS.map((spec) => (
                  <div
                    key={spec.key}
                    style={{
                      background: COLOUR.well,
                      borderRadius: 12,
                      padding: 10,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      border: '1px solid rgba(244,232,210,0.12)',
                    }}
                  >
                    <strong style={{ fontSize: 12, color: COLOUR.onDark, textAlign: 'center' }}>
                      {spec.name}
                    </strong>

                    {sizeMode === 'card' || sizeMode === 'all' ? (
                      <CellGlyph spec={spec} direction={dir.id} size={84} />
                    ) : null}

                    {sizeMode === 'board' || sizeMode === 'all' ? (
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                          background: COLOUR.well,
                          border: `3px solid ${COLOUR.creamEdge}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        title="44px board token on base well"
                      >
                        <CellGlyph spec={spec} direction={dir.id} size={44} />
                      </div>
                    ) : null}

                    {sizeMode === 'silhouette' || sizeMode === 'all' ? (
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 8,
                          background: COLOUR.cream,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        title="28x28px solid black silhouette test"
                      >
                        <CellGlyph spec={spec} direction={dir.id} size={28} silhouette />
                      </div>
                    ) : null}

                    <span style={{ fontSize: 10, color: COLOUR.onDarkSoft, textAlign: 'center', lineHeight: 1.25 }}>
                      {spec.cue}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Live WCAG contrast audit table */}
      <section style={CARD_BOX}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
          Live WCAG Contrast vs Base Well ({BASE_WELL_HEX}) & Board ({BOARD_HEX})
        </h2>
        <p style={{ margin: '0 0 10px', fontSize: 12.5, color: COLOUR.onDarkSoft }}>
          Non-text control / token target is 3.0:1. Brighter violet NK passes cleanly; deep cobalt fails and stays rejected.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(159,192,194,0.3)' }}>
                <th style={{ padding: '6px 8px' }}>Cell</th>
                <th style={{ padding: '6px 8px' }}>Swatch</th>
                <th style={{ padding: '6px 8px' }}>Hex</th>
                <th style={{ padding: '6px 8px' }}>vs Well ({BASE_WELL_HEX})</th>
                <th style={{ padding: '6px 8px' }}>vs Board ({BOARD_HEX})</th>
                <th style={{ padding: '6px 8px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...CELL_SPECS.map((c) => ({ label: c.name, hex: c.fill, rejected: false })),
                {
                  label: 'NK Cell (REJECTED deep cobalt)',
                  hex: REJECTED_DEEP_COBALT_NK,
                  rejected: true,
                },
              ].map((row) => {
                const wellRatio = contrastRatio(row.hex, BASE_WELL_HEX);
                const boardRatio = contrastRatio(row.hex, BOARD_HEX);
                const pass = wellRatio >= 3;
                return (
                  <tr
                    key={row.label}
                    style={{
                      borderBottom: '1px solid rgba(159,192,194,0.14)',
                      background: row.rejected ? 'rgba(232,103,74,0.14)' : undefined,
                    }}
                  >
                    <td style={{ padding: '6px 8px', fontWeight: 800 }}>{row.label}</td>
                    <td style={{ padding: '6px 8px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 28,
                          height: 16,
                          borderRadius: 4,
                          background: row.hex,
                          border: `1px solid ${COLOUR.cream}`,
                        }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{row.hex}</td>
                    <td style={{ padding: '6px 8px', fontWeight: 800 }}>{wellRatio.toFixed(2)}:1</td>
                    <td style={{ padding: '6px 8px' }}>{boardRatio.toFixed(2)}:1</td>
                    <td
                      style={{
                        padding: '6px 8px',
                        fontWeight: 900,
                        color: pass ? COLOUR.mint : COLOUR.coralLit,
                      }}
                    >
                      {pass ? 'PASS (>=3:1)' : 'FAIL (<3:1)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
