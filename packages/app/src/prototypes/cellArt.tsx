/**
 * Original inline SVG sketches for all 7 immune cells × 4 visual directions.
 * Every cell has a distinct non-circular outer silhouette so the 28×28 px solid black
 * silhouette test separates all 7 pieces without relying on colour alone.
 */
import type { ReactElement } from 'react';

import type { CellSpec, SketchDirection } from './cellMetrics';

export function CellGlyph({
  spec,
  direction,
  size,
  silhouette = false,
}: {
  spec: CellSpec;
  direction: SketchDirection;
  size: number;
  silhouette?: boolean;
}): ReactElement {
  const fill = silhouette ? '#000000' : spec.fill;
  const dark = silhouette ? '#000000' : spec.dark;
  const accent = silhouette ? '#000000' : spec.accent;
  const stroke = silhouette ? 'none' : dark;

  const renderShape = (): ReactElement => {
    if (direction === 'organic') {
      switch (spec.key) {
        case 'macrophage':
          return (
            <g>
              <path
                d="M14 52 C12 24 30 12 52 16 C70 10 88 22 86 38 C76 34 62 38 58 50 C62 62 76 66 86 62 C88 80 68 90 48 84 C26 88 12 74 14 52 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={3.5}
              />
              {!silhouette ? <circle cx={40} cy={49} r={10} fill={dark} opacity={0.75} /> : null}
              {!silhouette ? <ellipse cx={36} cy={30} rx={12} ry={5} fill={accent} opacity={0.5} /> : null}
            </g>
          );
        case 'neutrophil':
          return (
            <g>
              <path
                d="M50 10 C68 10 88 24 90 48 C84 56 90 66 80 78 C66 90 36 92 20 78 C8 64 12 46 18 34 C12 20 32 10 50 10 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={3.5}
              />
              {!silhouette ? (
                <path
                  d="M20 52 C32 42 44 62 56 48 C66 36 74 58 84 48"
                  fill="none"
                  stroke={accent}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              ) : null}
              <circle cx={34} cy={34} r={8} fill={dark} />
              <circle cx={62} cy={36} r={7.5} fill={dark} />
              <circle cx={49} cy={66} r={8} fill={dark} />
            </g>
          );
        case 'bcell':
          return (
            <g>
              <circle cx={50} cy={52} r={26} fill={fill} stroke={stroke} strokeWidth={3.5} />
              <path
                d="M50 28 V14 M50 16 L38 6 M50 16 L62 6 M72 40 L84 32 M82 33 L82 20 M82 33 L94 38 M28 40 L16 32 M18 33 L18 20 M18 33 L6 38 M34 72 L24 84 M25 82 L13 84 M25 82 L28 94 M66 72 L76 84 M75 82 L87 84 M75 82 L72 94"
                fill="none"
                stroke={fill}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {!silhouette ? <circle cx={50} cy={52} r={12} fill={dark} opacity={0.7} /> : null}
            </g>
          );
        case 'tcell':
          return (
            <g>
              <path
                d="M50 8 L82 54 L66 64 L70 88 L50 76 L30 88 L34 64 L18 54 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
              {!silhouette ? (
                <path d="M50 22 L63 48 L50 58 L37 48 Z" fill={accent} opacity={0.75} />
              ) : null}
            </g>
          );
        case 'helper':
          return (
            <g>
              <path
                d="M28 54 C28 36 72 36 72 54 C72 78 60 88 50 88 C40 88 28 78 28 54 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={3.5}
              />
              <path
                d="M24 38 C32 22 68 22 76 38"
                fill="none"
                stroke={fill}
                strokeWidth={7}
                strokeLinecap="round"
              />
              <path
                d="M14 26 C28 6 72 6 86 26"
                fill="none"
                stroke={fill}
                strokeWidth={6}
                strokeLinecap="round"
              />
              {!silhouette ? <circle cx={50} cy={62} r={9} fill={dark} opacity={0.65} /> : null}
            </g>
          );
        case 'nk':
          return (
            <g>
              <path
                d="M78 16 C40 8 10 34 16 68 C22 92 60 98 84 78 C58 76 42 58 48 38 C52 24 64 18 78 16 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
              {!silhouette ? (
                <>
                  <circle cx={68} cy={46} r={5.5} fill={accent} />
                  <circle cx={78} cy={60} r={4.5} fill={accent} />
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
                strokeWidth={3.5}
              />
              {!silhouette ? (
                <>
                  <circle cx={34} cy={42} r={6} fill={accent} />
                  <circle cx={66} cy={42} r={6} fill={accent} />
                  <circle cx={50} cy={60} r={7} fill={dark} />
                  <circle cx={32} cy={64} r={4.5} fill={dark} />
                  <circle cx={68} cy={64} r={4.5} fill={dark} />
                </>
              ) : null}
            </g>
          );
      }
    }

    if (direction === 'emblem') {
      const s = spec.relativeScale;
      return (
        <g transform={`translate(50 50) scale(${s}) translate(-50 -50)`}>
          {spec.key === 'macrophage' ? (
            <path
              d="M12 18 H88 L88 38 L60 50 L88 62 V82 H12 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : spec.key === 'neutrophil' ? (
            <path
              d="M24 12 H76 L88 50 L76 88 H24 L12 50 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : spec.key === 'bcell' ? (
            <path
              d="M12 12 H36 L50 38 L64 12 H88 L64 56 V88 H36 V56 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : spec.key === 'tcell' ? (
            <path
              d="M50 8 L90 50 L50 92 L10 50 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : spec.key === 'helper' ? (
            <path
              d="M50 10 L90 36 V64 L50 90 L10 64 V36 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : spec.key === 'nk' ? (
            <path
              d="M84 14 A42 42 0 1 0 84 86 L62 66 A18 18 0 1 1 62 34 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M12 24 C24 8 44 12 50 30 C56 12 76 8 88 24 L88 76 C76 92 56 88 50 70 C44 88 24 92 12 76 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          )}
          {!silhouette ? (
            <text
              x={50}
              y={57}
              textAnchor="middle"
              fill={dark}
              fontSize={22}
              fontWeight={900}
              fontFamily="Nunito, system-ui, sans-serif"
            >
              {spec.key === 'macrophage'
                ? 'M'
                : spec.key === 'neutrophil'
                  ? '#'
                  : spec.key === 'bcell'
                    ? 'Y'
                    : spec.key === 'tcell'
                      ? '↑'
                      : spec.key === 'helper'
                        ? '≈'
                        : spec.key === 'nk'
                          ? '☾'
                          : '⋮⋮'}
            </text>
          ) : null}
        </g>
      );
    }

    if (direction === 'clay') {
      switch (spec.key) {
        case 'macrophage':
          return (
            <g>
              <path
                d="M16 50 C14 18 42 8 68 18 L86 30 L64 50 L86 70 L68 82 C42 92 14 82 16 50 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={5}
                strokeLinejoin="round"
              />
              {!silhouette ? <ellipse cx={42} cy={32} rx={18} ry={8} fill={accent} opacity={0.55} /> : null}
              {!silhouette ? <circle cx={40} cy={54} r={10} fill={dark} opacity={0.55} /> : null}
            </g>
          );
        case 'neutrophil':
          return (
            <g>
              <rect
                x={14}
                y={18}
                width={72}
                height={64}
                rx={24}
                fill={fill}
                stroke={stroke}
                strokeWidth={5}
              />
              {!silhouette ? (
                <path
                  d="M28 32 L72 68 M72 32 L28 68 M50 24 V76"
                  stroke={accent}
                  strokeWidth={6}
                  strokeLinecap="round"
                  opacity={0.75}
                />
              ) : null}
            </g>
          );
        case 'bcell':
          return (
            <g>
              <path
                d="M18 14 H38 L50 34 L62 14 H82 L68 50 L84 82 H16 L32 50 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={5}
                strokeLinejoin="round"
              />
              {!silhouette ? <ellipse cx={50} cy={62} rx={16} ry={8} fill={accent} opacity={0.5} /> : null}
            </g>
          );
        case 'tcell':
          return (
            <g>
              <path
                d="M50 8 C66 28 86 58 84 82 L50 68 L16 82 C14 58 34 28 50 8 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={5}
                strokeLinejoin="round"
              />
              {!silhouette ? <path d="M50 22 L62 56 L50 50 L38 56 Z" fill={accent} opacity={0.65} /> : null}
            </g>
          );
        case 'helper':
          return (
            <g>
              <circle cx={50} cy={64} r={22} fill={fill} stroke={stroke} strokeWidth={5} />
              <path d="M22 40 C36 24 64 24 78 40" fill="none" stroke={fill} strokeWidth={11} strokeLinecap="round" />
              <path d="M12 22 C32 4 68 4 88 22" fill="none" stroke={fill} strokeWidth={9} strokeLinecap="round" />
              {!silhouette ? <circle cx={50} cy={60} r={8} fill={accent} opacity={0.65} /> : null}
            </g>
          );
        case 'nk':
          return (
            <g>
              <path
                d="M78 10 C32 6 8 34 14 68 C20 94 60 98 84 74 C52 74 36 52 46 30 C52 18 64 12 78 10 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth={5}
                strokeLinejoin="round"
              />
              {!silhouette ? <ellipse cx={30} cy={46} rx={7} ry={16} fill={accent} opacity={0.45} /> : null}
            </g>
          );
        case 'eosinophil':
          return (
            <g>
              <ellipse cx={32} cy={50} rx={22} ry={34} fill={fill} stroke={stroke} strokeWidth={5} />
              <ellipse cx={68} cy={50} rx={22} ry={34} fill={fill} stroke={stroke} strokeWidth={5} />
              {!silhouette ? (
                <>
                  <circle cx={30} cy={40} r={6} fill={accent} />
                  <circle cx={34} cy={62} r={5} fill={dark} />
                  <circle cx={70} cy={40} r={6} fill={accent} />
                  <circle cx={66} cy={62} r={5} fill={dark} />
                </>
              ) : null}
            </g>
          );
      }
    }

    // D: Faceted Tactical Meeples
    switch (spec.key) {
      case 'macrophage':
        return (
          <path
            d="M12 22 L42 10 L86 24 L68 50 L86 76 L42 90 L12 78 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'neutrophil':
        return (
          <path
            d="M32 10 H68 L90 32 V68 L68 90 H32 L10 68 V32 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'bcell':
        return (
          <path
            d="M8 16 H32 L50 40 L68 16 H92 L64 56 V88 H36 V56 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'tcell':
        return (
          <path
            d="M50 6 L90 78 L50 60 L10 78 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'helper':
        return (
          <path
            d="M10 34 L50 10 L90 34 L76 48 L50 32 L24 48 Z M34 52 H66 L76 88 H24 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'nk':
        return (
          <path
            d="M82 10 L32 22 L12 50 L32 78 L82 90 L52 62 L52 38 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
      case 'eosinophil':
        return (
          <path
            d="M12 20 L46 10 L50 36 L54 10 L88 20 L80 84 L50 74 L20 84 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            strokeLinejoin="miter"
          />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`${spec.name} (${direction})`}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {renderShape()}
    </svg>
  );
}
