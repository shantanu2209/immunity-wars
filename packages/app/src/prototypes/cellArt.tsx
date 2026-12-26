/**
 * Unified inline SVG sketches for Shantanu's chosen hybrid set (26 December 2026):
 * - Monocyte, B-Cell, Eosinophil: A
 * - Neutrophil: A, with a protruding NET outline
 * - Killer T-Cell, NK Cell: C
 * - Helper T-Cell: C (with A's version shown beside it for decision)
 *
 * Brought to ONE visual hand:
 * - Single stroke weight (`4` in 100×100 viewBox)
 * - Single shading style (warm top-left highlight at 0.52 opacity + bottom-right core shadow at 0.58)
 * - Same rounded joins/caps throughout
 */
import type { ReactElement } from 'react';

import { colorsFor, type CellSpec, type PaletteMode } from './cellMetrics';

const STROKE_W = 4;

export function CellGlyph({
  spec,
  variant = 'picked',
  palette = 'proposed',
  size,
  silhouette = false,
}: {
  spec: CellSpec;
  /** `altA` renders the alternate Helper T-Cell from set A beside the chosen C version. */
  variant?: 'picked' | 'altA';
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
      case 'macrophage': // A — Monocyte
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

      case 'neutrophil': // A — Neutrophil WITH an outline that clearly shows the NET
        return (
          <g>
            {/* Outer looped NET filaments extending past the cell body so the 28px silhouette reads as a net! */}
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

      case 'bcell': // A — B-Cell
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

      case 'tcell': // C — Killer T-Cell (unified hand)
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

      case 'helper':
        if (variant === 'altA') {
          // Helper T-Cell A shown beside C so Shantanu can decide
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
        }
        // Helper T-Cell C (unified hand)
        return (
          <g>
            <path
              d="M12 22 C32 4 68 4 88 22"
              fill="none"
              stroke={silhouette ? '#000000' : stroke}
              strokeWidth={silhouette ? 10 : 12}
              strokeLinecap="round"
            />
            {!silhouette ? (
              <path
                d="M12 22 C32 4 68 4 88 22"
                fill="none"
                stroke={fill}
                strokeWidth={6}
                strokeLinecap="round"
              />
            ) : null}
            <path
              d="M22 40 C36 24 64 24 78 40"
              fill="none"
              stroke={silhouette ? '#000000' : stroke}
              strokeWidth={silhouette ? 11 : 13}
              strokeLinecap="round"
            />
            {!silhouette ? (
              <path
                d="M22 40 C36 24 64 24 78 40"
                fill="none"
                stroke={fill}
                strokeWidth={6.5}
                strokeLinecap="round"
              />
            ) : null}
            <circle cx={50} cy={65} r={22} fill={fill} stroke={stroke} strokeWidth={STROKE_W} />
            {!silhouette ? (
              <>
                <ellipse cx={43} cy={56} rx={9} ry={4.5} fill={accent} opacity={0.52} />
                <circle cx={53} cy={70} r={8.5} fill={dark} opacity={0.58} />
              </>
            ) : null}
          </g>
        );

      case 'nk': // C — NK Cell (unified hand)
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

      case 'eosinophil': // A — Eosinophil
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
      aria-label={`${spec.name} ${variant === 'altA' ? '(Set A option)' : ''}`}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {renderShape()}
    </svg>
  );
}

/**
 * Resident macrophage badge: smaller anchored tissue-ring silhouette clearly distinct
 * from the roaming Monocyte, paired with the organ's real clay coin pictogram so all 16
 * resident macrophages are individually recognizable.
 */
export function ResidentGlyph({
  organ,
  name,
  fill,
  dark,
  size = 44,
}: {
  organ: string;
  name: string;
  fill: string;
  dark: string;
  size?: number;
}): ReactElement {
  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: 10,
        background: '#193033',
        border: `2.5px dashed ${fill}`,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
      title={name}
    >
      <img
        alt={name}
        src={`/art/clay/board/organ-${organ}@3x.webp`}
        style={{
          width: Math.round(size * 0.68),
          height: Math.round(size * 0.68),
          display: 'block',
        }}
      />
      <span
        style={{
          position: 'absolute',
          right: -4,
          bottom: -4,
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: fill,
          border: `2px solid ${dark}`,
        }}
        title="Anchored tissue macrophage"
      />
    </div>
  );
}
