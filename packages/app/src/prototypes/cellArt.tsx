/**
 * Unified inline SVG sketches for Shantanu's final chosen set (26 December 2026):
 * - Monocyte, B-Cell, Eosinophil: A
 * - Neutrophil: A, with protruding NET outline
 * - Killer T-Cell, NK Cell: C
 * - Helper T-Cell: Alt A (chosen by Shantanu; C removed)
 * - 16 Resident Macrophages: ONE shared rooted macrophage cell body + organ colour + 1 small feature each
 */
import type { ReactElement } from 'react';

import { colorsFor, type CellSpec, type PaletteMode, type ResidentSpec } from './cellMetrics';

const STROKE_W = 4;

export function CellGlyph({
  spec,
  palette = 'proposed',
  size,
  silhouette = false,
}: {
  spec: CellSpec;
  palette?: PaletteMode;
  size: number;
  silhouette?: boolean;
}): ReactElement {
  const c = colorsFor(spec, palette);
  const fill = silhouette ? '#000000' : c.fill;
  const dark = silhouette ? '#000000' : c.dark;
  const accent = silhouette ? '#000000' : c.accent;
  const stroke = silhouette ? 'none' : dark;

  const renderShape = (): ReactElement => {
    switch (spec.key) {
      case 'macrophage':
        return (
          <g>
            <path
              d="M14 52 C12 24 30 12 52 16 C70 10 88 22 86 38 C76 34 62 38 58 50 C62 62 76 66 86 62 C88 80 68 90 48 84 C26 88 12 74 14 52 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={STROKE_W}
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <>
                <ellipse cx={36} cy={29} rx={15} ry={6.5} fill={accent} opacity={0.52} />
                <circle cx={42} cy={54} r={10.5} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'neutrophil':
        return (
          <g>
            <path
              d="M20 22 Q8 8 28 14 Q50 2 72 14 Q92 8 80 26 Q96 48 82 70 Q92 90 70 82 Q50 96 30 82 Q8 90 18 70 Q4 48 20 22 Z"
              fill="none"
              stroke={silhouette ? '#000000' : accent}
              strokeWidth={silhouette ? 5.5 : 4}
              strokeLinejoin="round"
            />
            <path
              d="M20 22 L42 40 M80 26 L58 40 M82 70 L58 60 M18 70 L42 60"
              fill="none"
              stroke={silhouette ? '#000000' : accent}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle cx={50} cy={50} r={24} fill={fill} stroke={stroke} strokeWidth={STROKE_W} />
            {!silhouette ? (
              <>
                <ellipse cx={42} cy={38} rx={10} ry={4.5} fill={accent} opacity={0.52} />
                <circle cx={40} cy={47} r={6} fill={dark} opacity={0.58} />
                <circle cx={59} cy={46} r={5.5} fill={dark} opacity={0.58} />
                <circle cx={50} cy={61} r={6} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'bcell':
        return (
          <g>
            <path
              d="M50 30 V16 M50 18 L38 7 M50 18 L62 7 M70 42 L82 34 M80 35 L80 22 M80 35 L92 40 M30 42 L18 34 M20 35 L20 22 M20 35 L8 40 M36 72 L26 84 M27 82 L15 84 M27 82 L30 94 M64 72 L74 84 M73 82 L85 84 M73 82 L70 94"
              fill="none"
              stroke={silhouette ? '#000000' : stroke}
              strokeWidth={silhouette ? 9 : 11}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <path
                d="M50 30 V16 M50 18 L38 7 M50 18 L62 7 M70 42 L82 34 M80 35 L80 22 M80 35 L92 40 M30 42 L18 34 M20 35 L20 22 M20 35 L8 40 M36 72 L26 84 M27 82 L15 84 M27 82 L30 94 M64 72 L74 84 M73 82 L85 84 M73 82 L70 94"
                fill="none"
                stroke={fill}
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            <circle cx={50} cy={52} r={24} fill={fill} stroke={stroke} strokeWidth={STROKE_W} />
            {!silhouette ? (
              <>
                <ellipse cx={42} cy={40} rx={10} ry={4.5} fill={accent} opacity={0.52} />
                <circle cx={52} cy={56} r={10} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'tcell':
        return (
          <g>
            <path
              d="M50 8 C66 28 86 58 84 82 L50 68 L16 82 C14 58 34 28 50 8 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={STROKE_W}
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <>
                <path d="M50 22 L61 52 L50 47 L39 52 Z" fill={accent} opacity={0.52} />
                <path d="M50 56 L68 68 L50 64 L32 68 Z" fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'helper': // Alt A — chosen by Shantanu
        return (
          <g>
            <path
              d="M14 26 C28 6 72 6 86 26"
              fill="none"
              stroke={silhouette ? '#000000' : stroke}
              strokeWidth={silhouette ? 8 : 10}
              strokeLinecap="round"
            />
            {!silhouette ? (
              <path
                d="M14 26 C28 6 72 6 86 26"
                fill="none"
                stroke={fill}
                strokeWidth={4.5}
                strokeLinecap="round"
              />
            ) : null}
            <path
              d="M24 40 C34 24 66 24 76 40"
              fill="none"
              stroke={silhouette ? '#000000' : stroke}
              strokeWidth={silhouette ? 8 : 10}
              strokeLinecap="round"
            />
            {!silhouette ? (
              <path
                d="M24 40 C34 24 66 24 76 40"
                fill="none"
                stroke={fill}
                strokeWidth={4.5}
                strokeLinecap="round"
              />
            ) : null}
            <path
              d="M28 54 C28 38 72 38 72 54 C72 78 60 88 50 88 C40 88 28 78 28 54 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={STROKE_W}
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <>
                <ellipse cx={42} cy={52} rx={9} ry={4} fill={accent} opacity={0.52} />
                <circle cx={52} cy={68} r={9} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'nk':
        return (
          <g>
            <path
              d="M78 10 C32 6 8 34 14 68 C20 94 60 98 84 74 C52 74 36 52 46 30 C52 18 64 12 78 10 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={STROKE_W}
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <>
                <ellipse cx={30} cy={40} rx={7} ry={14} fill={accent} opacity={0.52} />
                <circle cx={40} cy={74} r={7.5} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
      case 'eosinophil':
        return (
          <g>
            <path
              d="M14 38 C14 16 40 12 50 28 C60 12 86 16 86 38 C90 66 72 88 50 88 C28 88 10 66 14 38 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={STROKE_W}
              strokeLinejoin="round"
            />
            {!silhouette ? (
              <>
                <ellipse cx={34} cy={30} rx={11} ry={5} fill={accent} opacity={0.52} />
                <circle cx={34} cy={44} r={6} fill={accent} opacity={0.85} />
                <circle cx={66} cy={44} r={6} fill={accent} opacity={0.85} />
                <circle cx={50} cy={62} r={7} fill={dark} opacity={0.58} />
                <circle cx={32} cy={65} r={5} fill={dark} opacity={0.58} />
                <circle cx={68} cy={65} r={5} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={spec.name}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {renderShape()}
    </svg>
  );
}

/**
 * Shared rooted macrophage body for all 16 resident macrophages:
 * clearly a cell of the Monocyte family with spread anchoring arms, differentiated by
 * organ colour AND one small distinctive tissue feature on its body.
 */
export function ResidentCellGlyph({
  resident,
  size = 44,
  silhouette = false,
}: {
  resident: ResidentSpec;
  size?: number;
  silhouette?: boolean;
}): ReactElement {
  const fill = silhouette ? '#000000' : resident.fill;
  const dark = silhouette ? '#000000' : resident.dark;
  const mark = silhouette ? '#F4E8D2' : '#193033';
  const stroke = silhouette ? 'none' : dark;

  const renderFeature = (): ReactElement => {
    switch (resident.organ) {
      case 'heart':
        return (
          <path
            d="M36 52 H44 L48 42 L53 60 L57 52 H64"
            fill="none"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'lungs':
        return (
          <>
            <ellipse cx={42} cy={52} rx={7} ry={11} fill={mark} opacity={0.85} />
            <ellipse cx={58} cy={52} rx={7} ry={11} fill={mark} opacity={0.85} />
          </>
        );
      case 'liver':
        return <path d="M36 44 H66 L36 62 Z" fill={mark} opacity={0.85} />;
      case 'brain':
        return (
          <path
            d="M38 48 C44 40 56 40 62 48 M38 58 C44 50 56 50 62 58"
            fill="none"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      case 'marrow':
        return <circle cx={50} cy={52} r={10} fill="none" stroke={mark} strokeWidth={4.5} />;
      case 'spleen':
        return (
          <path
            d="M38 44 V60 M50 40 V64 M62 44 V60"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      case 'kidneys':
        return (
          <path
            d="M44 38 C34 40 34 64 44 66 C50 66 50 58 46 52 C50 46 50 38 44 38 Z"
            fill={mark}
            transform="translate(6 0)"
          />
        );
      case 'skin':
        return (
          <path
            d="M34 46 Q42 38 50 46 T66 46 M34 58 H66"
            fill="none"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      case 'gut':
        return (
          <path
            d="M34 58 V46 Q38 40 42 46 V58 M46 58 V46 Q50 40 54 46 V58 M58 58 V46 Q62 40 66 46 V58"
            fill="none"
            stroke={mark}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        );
      case 'tract':
        return (
          <path
            d="M38 44 L50 60 L62 44"
            fill="none"
            stroke={mark}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'eyes':
        return (
          <>
            <ellipse cx={50} cy={52} rx={14} ry={9} fill="none" stroke={mark} strokeWidth={4} />
            <circle cx={50} cy={52} r={4.5} fill={mark} />
          </>
        );
      case 'bones':
        return (
          <path
            d="M40 42 L60 62 M60 42 L40 62"
            stroke={mark}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      case 'mouth':
        return (
          <path
            d="M36 48 Q50 64 64 48"
            fill="none"
            stroke={mark}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      case 'ears':
        return (
          <path
            d="M56 44 C44 38 38 54 50 60 C56 62 60 54 52 50"
            fill="none"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      case 'muscles':
        return (
          <path
            d="M36 44 H64 M36 52 H64 M36 60 H64"
            stroke={mark}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      default: // throat
        return (
          <>
            <circle cx={42} cy={52} r={5.5} fill={mark} />
            <circle cx={58} cy={52} r={5.5} fill={mark} />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={resident.name}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* Rooted/anchored macrophage body: four spreading tissue arms */}
      <path
        d="M50 18 C58 18 62 28 66 28 C78 24 88 18 90 26 C92 34 80 42 78 50 C80 58 92 66 88 74 C84 82 74 74 66 74 C58 76 58 88 50 88 C42 88 42 76 34 74 C26 74 16 82 12 74 C8 66 20 58 22 50 C20 42 8 34 10 26 C12 18 22 24 34 28 C38 28 42 18 50 18 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_W}
        strokeLinejoin="round"
      />
      {renderFeature()}
    </svg>
  );
}
