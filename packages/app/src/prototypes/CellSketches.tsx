/**
 * STEP 2 CELL SKETCH REVIEW PAGE (`/cells.html`).
 * Updated for Shantanu's chosen hybrid set (26 December 2026) and Claude's review of PR #294:
 * - Monocyte, B-Cell, Eosinophil from A
 * - Neutrophil from A with a protruding NET outline
 * - Killer T-Cell, NK Cell from C
 * - Helper T-Cell from C, with A's Helper T-Cell shown right beside it
 * - B and D removed
 * - Real relative size differences at Card, Board, and 28px solid black silhouette views
 * - Unified line weight (4) & lighting/shading across all pieces
 * - Shown beside the real germs on the board's own ground (#1c484d)
 * - Toggle between Present clay colours (from `manifest.json`) vs Proposed non-colliding palette
 * - All 16 resident macrophages clearly distinguished from the roaming Monocyte and each other
 */
import { COLOUR, RADIUS, TYPE } from '@immunity-wars/ui/kit';
import { useState, type CSSProperties, type ReactElement } from 'react';

import { CellGlyph, ResidentGlyph } from './cellArt';
import {
  BASE_WELL_HEX,
  BOARD_HEX,
  CELL_SPECS,
  GERM_SAMPLES,
  REJECTED_DEEP_COBALT_NK,
  RESIDENTS,
  colorsFor,
  contrastRatio,
  type PaletteMode,
} from './cellMetrics';

type CvdMode = 'normal' | 'protan' | 'deutan' | 'tritan';

const CVD_MATRICES: Record<Exclude<CvdMode, 'normal'>, string> = {
  protan: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
  deutan: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
  tritan: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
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
  const [cvd, setCvd] = useState<CvdMode>('normal');

  const filterUrl = cvd === 'normal' ? undefined : `url(#cvd-${cvd})`;
  const mono = CELL_SPECS.find((c) => c.key === 'macrophage')!;
  const monoCols = colorsFor(mono, palette);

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
          {(Object.keys(CVD_MATRICES) as Array<Exclude<CvdMode, 'normal'>>).map((key) => (
            <filter id={`cvd-${key}`} key={key}>
              <feColorMatrix type="matrix" values={CVD_MATRICES[key]} />
            </filter>
          ))}
        </defs>
      </svg>

      <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 style={{ ...TYPE.title, margin: 0, color: COLOUR.onDark }}>
          Immunity Wars — Chosen Cell Set (A + C)
        </h1>
        <p style={{ ...TYPE.body, margin: 0, color: COLOUR.onDarkSoft }}>
          Unified stroke weight, shading, and real size differences. Helper T-Cell shows chosen C
          with A beside it. Sketches only — no Blender assets touched yet.
        </p>
      </header>

      {/* Toolbar */}
      <div
        style={{ ...CARD_BOX, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}
      >
        <strong style={{ fontSize: 12 }}>Palette:</strong>
        <Pill active={palette === 'proposed'} onClick={() => setPalette('proposed')}>
          Proposed (avoids germ classes)
        </Pill>
        <Pill active={palette === 'present'} onClick={() => setPalette('present')}>
          Present clay colours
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

      {/* Chosen unified set (all 7 + Helper T A beside C) */}
      <section style={{ ...CARD_BOX, filter: filterUrl }}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 8px', color: COLOUR.onDark }}>
          The Seven Cells (Card · Board · Real-Scale 28px Silhouette)
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 10,
          }}
        >
          {CELL_SPECS.map((spec) => {
            const cardPx = Math.round(88 * spec.relativeScale);
            const boardPx = Math.round(48 * spec.relativeScale);
            const silPx = Math.round(30 * spec.relativeScale);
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
                    From {spec.source} · {Math.round(spec.relativeScale * 100)}%
                  </div>
                </div>
                <div style={{ width: 92, height: 92, display: 'grid', placeItems: 'center' }}>
                  <CellGlyph spec={spec} palette={palette} size={cardPx} />
                </div>
                <div
                  style={{
                    width: 58,
                    height: 58,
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
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: COLOUR.cream,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                  title="Solid black silhouette at real relative scale"
                >
                  <CellGlyph spec={spec} palette={palette} size={silPx} silhouette />
                </div>
                <span style={{ fontSize: 10, color: COLOUR.onDarkSoft, textAlign: 'center' }}>
                  {spec.cue}
                </span>
              </div>
            );
          })}

          {/* Helper T-Cell A beside C for side-by-side decision */}
          {(() => {
            const helper = CELL_SPECS.find((c) => c.key === 'helper')!;
            const cardPx = Math.round(88 * helper.relativeScale);
            const boardPx = Math.round(48 * helper.relativeScale);
            const silPx = Math.round(30 * helper.relativeScale);
            return (
              <div
                style={{
                  background: COLOUR.well,
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 7,
                  border: `2px dashed ${COLOUR.gold}`,
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <strong style={{ fontSize: 12.5, color: COLOUR.onDark }}>
                    Helper T-Cell (Alt A)
                  </strong>
                  <div style={{ fontSize: 10, color: COLOUR.gold }}>Compare beside C</div>
                </div>
                <div style={{ width: 92, height: 92, display: 'grid', placeItems: 'center' }}>
                  <CellGlyph spec={helper} variant="altA" palette={palette} size={cardPx} />
                </div>
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: '50%',
                    background: COLOUR.well,
                    border: `3px solid ${COLOUR.creamEdge}`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CellGlyph spec={helper} variant="altA" palette={palette} size={boardPx} />
                </div>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: COLOUR.cream,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CellGlyph
                    spec={helper}
                    variant="altA"
                    palette={palette}
                    size={silPx}
                    silhouette
                  />
                </div>
                <span style={{ fontSize: 10, color: COLOUR.onDarkSoft, textAlign: 'center' }}>
                  Taller pill core + lighter twin wave crest
                </span>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Side-by-side beside the real germs on board ground (#1c484d) */}
      <section style={{ ...CARD_BOX, background: BOARD_HEX, filter: filterUrl }}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
          Cells Beside Real Germs on Board Ground ({BOARD_HEX})
        </h2>
        <p style={{ margin: '0 0 10px', fontSize: 12, color: COLOUR.onDarkSoft }}>
          Germ colour carries antibody class (ENV coral, NAK orange, EXB olive, ICB teal, TOX lime,
          EUK magenta). Earlier sketches put Eosinophil lime near TOX, Killer T orange near NAK, and
          B-Cell mint near ICB.
        </p>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <strong style={{ fontSize: 11, color: COLOUR.mint, width: 70 }}>YOURS:</strong>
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
                  size={Math.round(42 * spec.relativeScale)}
                />
              </div>
              <span style={{ fontSize: 9.5, color: COLOUR.onDark }}>{spec.name}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <strong style={{ fontSize: 11, color: COLOUR.coralLit, width: 70 }}>GERMS:</strong>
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
      </section>

      {/* The 16 Resident Macrophages */}
      <section style={{ ...CARD_BOX, background: BOARD_HEX, filter: filterUrl }}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
          The 16 Resident Macrophages (Distinct From Roaming Monocyte)
        </h2>
        <p style={{ margin: '0 0 10px', fontSize: 12, color: COLOUR.onDarkSoft }}>
          Anchored tissue-residents sit inside a smaller dashed square frame paired with their organ
          pictogram, so they never look like the roaming Monocyte or each other.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))',
            gap: 8,
          }}
        >
          {RESIDENTS.map((r) => (
            <div
              key={r.organ}
              style={{
                background: COLOUR.well,
                borderRadius: 10,
                padding: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                border: '1px solid rgba(244,232,210,0.12)',
              }}
            >
              <ResidentGlyph
                organ={r.organ}
                name={r.name}
                fill={monoCols.fill}
                dark={monoCols.dark}
                size={40}
              />
              <span
                style={{ fontSize: 10.5, fontWeight: 800, color: COLOUR.onDark, lineHeight: 1.2 }}
              >
                {r.name}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Live WCAG contrast & colour explanation table */}
      <section style={CARD_BOX}>
        <h2 style={{ ...TYPE.heading, margin: '0 0 6px', color: COLOUR.onDark }}>
          Contrast & Colour Comparison ({BASE_WELL_HEX} Well)
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(159,192,194,0.3)' }}>
                <th style={{ padding: '6px 8px' }}>Cell</th>
                <th style={{ padding: '6px 8px' }}>Present clay</th>
                <th style={{ padding: '6px 8px' }}>Proposed</th>
                <th style={{ padding: '6px 8px' }}>Active vs Well</th>
                <th style={{ padding: '6px 8px' }}>Why changed / kept</th>
              </tr>
            </thead>
            <tbody>
              {CELL_SPECS.map((c) => {
                const active = colorsFor(c, palette);
                const r = contrastRatio(active.fill, BASE_WELL_HEX);
                return (
                  <tr key={c.key} style={{ borderBottom: '1px solid rgba(159,192,194,0.14)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 800 }}>{c.name}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          background: c.presentFill,
                          marginRight: 6,
                          verticalAlign: 'middle',
                        }}
                      />
                      {c.presentFill}
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          background: c.proposedFill,
                          marginRight: 6,
                          verticalAlign: 'middle',
                        }}
                      />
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
                  <span
                    style={{
                      display: 'inline-block',
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: REJECTED_DEEP_COBALT_NK,
                      marginRight: 6,
                      verticalAlign: 'middle',
                    }}
                  />
                  {REJECTED_DEEP_COBALT_NK}
                </td>
                <td style={{ padding: '6px 8px', fontWeight: 900, color: COLOUR.coralLit }}>
                  {contrastRatio(REJECTED_DEEP_COBALT_NK, BASE_WELL_HEX).toFixed(2)}:1 FAIL
                </td>
                <td style={{ padding: '6px 8px', color: COLOUR.onDarkSoft }}>
                  Too dark against #193033 well; rejected.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
