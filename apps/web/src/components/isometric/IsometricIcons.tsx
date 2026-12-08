'use client';

import React from 'react';
import { isoBoxFaces, isoGroundDiamond, isoProject } from './projection';

export type IsometricNodeKind =
  | 'laptop'
  | 'dns'
  | 'server'
  | 'database'
  | 'cache'
  | 'gateway'
  | 'queue'
  | 'auth'
  | 'mobile'
  | 'router'
  | 'middleware'
  | 'users';

export interface NodePortOffsets {
  left: [number, number, number];
  right: [number, number, number];
  topRight: [number, number, number];
  bottomLeft: [number, number, number];
}

export function getNodePortWorld(kind: IsometricNodeKind, wx: number, wy: number, side: 'frontRight' | 'bottomLeft' | 'topRight' | 'topLeft'): { x: number; y: number; z: number } {
  if (kind === 'laptop') {
    if (side === 'frontRight') return { x: wx + 0.68, y: wy + 0.22, z: 0.12 };
    if (side === 'topRight') return { x: wx + 0.45, y: wy - 0.42, z: 0.14 };
  }
  if (kind === 'dns' || kind === 'router') {
    if (side === 'bottomLeft') return { x: wx - 0.52, y: wy + 0.35, z: 0.14 };
  }
  if (kind === 'server' || kind === 'gateway' || kind === 'auth') {
    if (side === 'bottomLeft') return { x: wx - 0.55, y: wy + 0.25, z: 0.16 };
    if (side === 'topRight') return { x: wx + 0.55, y: wy - 0.25, z: 0.18 };
  }
  if (kind === 'database') {
    if (side === 'bottomLeft') return { x: wx - 0.52, y: wy + 0.25, z: 0.16 };
  }
  if (kind === 'users') {
    if (side === 'frontRight' || side === 'topRight') return { x: wx + 0.68, y: wy - 0.1, z: 0.14 };
  }
  if (side === 'frontRight' || side === 'topRight') return { x: wx + 0.5, y: wy - 0.2, z: 0.18 };
  return { x: wx - 0.5, y: wy + 0.2, z: 0.18 };
}

interface IsoIconProps {
  kind: IsometricNodeKind;
  wx: number;
  wy: number;
  label: string;
  sublabel?: string;
  topPill?: string;
  topPillTone?: 'neutral' | 'success' | 'warning';
  personPill?: string;
  active?: boolean;
  failed?: boolean;
  processing?: boolean;
  reducedMotion?: boolean;
  utilizationPct?: number;
  showPorts?: boolean;
  onClick?: () => void;
}

const INK = '#1D1B18';
const ACCENT_GREEN = '#2F8A43';
const ERR_RED = '#7D241D';

export const IsometricNode = React.memo(function IsometricNode({
  kind,
  wx,
  wy,
  label,
  sublabel,
  topPill,
  topPillTone = 'neutral',
  personPill,
  active = false,
  failed = false,
  processing = false,
  reducedMotion = false,
  utilizationPct,
  showPorts = true,
  onClick,
}: IsoIconProps) {
  const screenOrigin = isoProject(wx, wy, 0);
  const groundPts = isoGroundDiamond(0, 0, 1.08, 1.08);
  const topAnchor = isoProject(0, 0, 1.48);
  const bottomAnchor = isoProject(0, 0, -0.52);

  const renderLaptop = () => {
    // Broad cream plinth platform with thick front/side face and pale rim highlight
    const plinth = isoBoxFaces(0, 0, 0, 1.72, 1.32, 0.08);
    // Thin keyboard deck
    const deck = isoBoxFaces(0.06, 0.08, 0.09, 1.24, 0.88, 0.08);
    // Upright display with thickness
    const sBL = isoProject(-0.54, -0.38, 0.18);
    const sBR = isoProject(0.56, -0.38, 0.18);
    const sTR = isoProject(0.56, -0.54, 1.04);
    const sTL = isoProject(-0.54, -0.54, 1.04);
    const backOffset = -3.5;
    const bezelPts = `${sBL.x},${sBL.y} ${sBR.x},${sBR.y} ${sTR.x},${sTR.y} ${sTL.x},${sTL.y}`;
    const shellPts = `${sTL.x},${sTL.y} ${sTR.x},${sTR.y} ${sTR.x + backOffset},${sTR.y - 3} ${sTL.x + backOffset},${sTL.y - 3}`;

    // Inner screen inset
    const iBL = isoProject(-0.46, -0.39, 0.25);
    const iBR = isoProject(0.48, -0.39, 0.25);
    const iTR = isoProject(0.48, -0.52, 0.96);
    const iTL = isoProject(-0.46, -0.52, 0.96);
    const innerPts = `${iBL.x},${iBL.y} ${iBR.x},${iBR.y} ${iTR.x},${iTR.y} ${iTL.x},${iTL.y}`;

    // Lavender browser header strip
    const hBL = isoProject(-0.46, -0.49, 0.78);
    const hBR = isoProject(0.48, -0.49, 0.78);
    const headerPts = `${hBL.x},${hBL.y} ${hBR.x},${hBR.y} ${iTR.x},${iTR.y} ${iTL.x},${iTL.y}`;

    // Keyboard key rows + trackpad
    const keyRows = [-0.2, -0.02, 0.16].map((ky, idx) => {
      const a = isoProject(-0.42, ky, 0.175);
      const b = isoProject(0.52, ky, 0.175);
      return <line key={idx} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#A89E90" strokeWidth="2.4" strokeDasharray="4 3" />;
    });
    const tp = isoBoxFaces(0.06, 0.36, 0.17, 0.42, 0.22, 0.01);
    const portFR = isoProject(0.68, 0.22, 0.12);

    return (
      <g>
        {/* Soft contact shadow */}
        <ellipse cx="2" cy="14" rx="76" ry="30" fill="rgba(29,27,24,0.08)" />
        {/* Cream plinth */}
        <polygon points={plinth.top} fill="#F5EDE1" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        <polygon points={plinth.left} fill="#E6DCCD" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        <polygon points={plinth.right} fill="#D8CCB9" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        {/* Keyboard deck */}
        <polygon points={deck.top} fill="#FAF4EB" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={deck.left} fill="#E0D6C8" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={deck.right} fill="#CEC3B3" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        {keyRows}
        <polygon points={tp.top} fill="#EAE1D4" stroke="#8F877C" strokeWidth="0.9" />
        {/* Hinge */}
        <line x1={sBL.x + 4} y1={sBL.y} x2={sBR.x - 4} y2={sBR.y} stroke="#4D473F" strokeWidth="2.8" strokeLinecap="round" />
        {/* Upright display thickness + dark bezel + browser screen */}
        <polygon points={shellPts} fill="#CFC3B3" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points={bezelPts} fill="#2A2622" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points={innerPts} fill="#FFFDF9" stroke="#5F584F" strokeWidth="0.8" />
        <polygon points={headerPts} fill="#E5DCF0" />
        {/* Browser screen status tint when response arrives */}
        {topPillTone === 'success' && (
          <polygon points={innerPts} fill="#EFF8EE" stroke="#2F8A43" strokeWidth="1" opacity="0.85" />
        )}
        {topPillTone === 'warning' && (
          <polygon points={innerPts} fill="#FCEBE8" stroke="#7D241D" strokeWidth="1" opacity="0.85" />
        )}
        {/* Short browser content lines */}
        <line x1={(iTL.x + iBL.x) / 2 + 4} y1={(iTL.y + iBL.y) / 2 + 2} x2={(iTR.x + iBR.x) / 2 - 8} y2={(iTR.y + iBR.y) / 2 + 2} stroke={topPillTone === 'success' ? '#2F8A43' : '#8F877C'} strokeWidth="1.8" strokeLinecap="round" />
        <line x1={(iTL.x + iBL.x) / 2 + 4} y1={(iTL.y + iBL.y) / 2 + 10} x2={(iTR.x + iBR.x) / 2 - 18} y2={(iTR.y + iBR.y) / 2 + 10} stroke={topPillTone === 'success' ? '#5A9E68' : '#B8AFA3'} strokeWidth="1.5" strokeLinecap="round" />
        {/* Visible front-right port */}
        {showPorts && (
          <g>
            <circle cx={portFR.x} cy={portFR.y} r="3.8" fill="#F7EFE4" stroke={INK} strokeWidth="1.4" />
            <circle cx={portFR.x} cy={portFR.y} r="1.4" fill={active ? ACCENT_GREEN : INK} />
          </g>
        )}
      </g>
    );
  };

  const renderShape = () => {
    if (kind === 'laptop') return renderLaptop();

    if (kind === 'users') {
      const slab = isoBoxFaces(0, 0, 0, 1.55, 1.15, 0.1);
      const people = [
        isoProject(-0.32, -0.08, 0.12),
        isoProject(0, 0.08, 0.12),
        isoProject(0.32, -0.05, 0.12),
      ];
      return (
        <g>
          <ellipse cx="0" cy="12" rx="64" ry="24" fill="rgba(29,27,24,0.08)" />
          <polygon points={slab.top} fill="#F5EDE1" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={slab.left} fill="#E6DCCD" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={slab.right} fill="#D8CCB9" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          {people.map((p, idx) => (
            <g key={idx} transform={`translate(${p.x}, ${p.y})`}>
              <path d="M -7 0 C -7 -7, 7 -7, 7 0 Z" fill="#E88B63" stroke={INK} strokeWidth="1.2" />
              <circle cx="0" cy="-11" r="4.5" fill="#F6E6C9" stroke={INK} strokeWidth="1.2" />
            </g>
          ))}
        </g>
      );
    }

    if (kind === 'database') {
      const c = isoProject(0, 0, 0.62);
      const b = isoProject(0, 0, 0.08);
      const portBL = isoProject(-0.52, 0.25, 0.16);
      return (
        <g>
          <ellipse cx="0" cy={b.y + 8} rx="40" ry="18" fill="rgba(29,27,24,0.08)" />
          <ellipse cx={b.x} cy={b.y + 4} rx="31" ry="15" fill="#C9BCE0" stroke={INK} strokeWidth="1.45" />
          <rect x={b.x - 31} y={c.y} width="62" height={b.y - c.y + 4} fill="#E2D6F3" />
          <line x1={b.x - 31} y1={c.y} x2={b.x - 31} y2={b.y + 4} stroke={INK} strokeWidth="1.45" />
          <line x1={b.x + 31} y1={c.y} x2={b.x + 31} y2={b.y + 4} stroke={INK} strokeWidth="1.45" />
          <path d={`M ${b.x - 31} ${(c.y + b.y) / 2} A 31 13 0 0 0 ${b.x + 31} ${(c.y + b.y) / 2}`} fill="none" stroke="#8F877C" strokeWidth="1.2" />
          <ellipse cx={c.x} cy={c.y} rx="31" ry="14" fill="#F3EDFC" stroke={INK} strokeWidth="1.45" />
          {/* Database glyph on lid */}
          <ellipse cx={c.x} cy={c.y} rx="12" ry="5.5" fill="none" stroke={INK} strokeWidth="1" opacity="0.65" />
          {showPorts && <circle cx={portBL.x} cy={portBL.y} r="3" fill="#F7EFE4" stroke={INK} strokeWidth="1.3" />}
        </g>
      );
    }

    if (kind === 'dns' || kind === 'router') {
      const box = isoBoxFaces(0, 0, 0.05, 1.05, 1.05, 0.72);
      const topC = box.topCenter;
      const portBL = isoProject(-0.52, 0.35, 0.14);
      return (
        <g>
          <ellipse cx="0" cy="10" rx="48" ry="20" fill="rgba(29,27,24,0.08)" />
          <polygon points={box.top} fill="#F9E8C8" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          <polygon points={box.left} fill="#ECD5AA" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          <polygon points={box.right} fill="#DCBF8E" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          {/* Globe glyph */}
          <circle cx={topC.x} cy={topC.y} r="9" fill="none" stroke={INK} strokeWidth="1.2" />
          <ellipse cx={topC.x} cy={topC.y} rx="4" ry="9" fill="none" stroke={INK} strokeWidth="1" />
          <line x1={topC.x - 9} y1={topC.y} x2={topC.x + 9} y2={topC.y} stroke={INK} strokeWidth="0.9" />
          {showPorts && <circle cx={portBL.x} cy={portBL.y} r="3" fill="#F7EFE4" stroke={INK} strokeWidth="1.3" />}
        </g>
      );
    }

    if (kind === 'server' || kind === 'gateway' || kind === 'auth') {
      const height = kind === 'gateway' ? 1.08 : 0.98;
      // Distinct blue web/app server palette (never green cube!), warm amber for gateway, lilac for auth
      const topFill = kind === 'auth' ? '#EBE3F1' : kind === 'gateway' ? '#F6E6C9' : '#D9E8F8';
      const leftFill = kind === 'auth' ? '#DCD1E6' : kind === 'gateway' ? '#E8D4B0' : '#B9D1EC';
      const rightFill = kind === 'auth' ? '#CCC0D8' : kind === 'gateway' ? '#D9C298' : '#99B8DE';
      const box = isoBoxFaces(0, 0, 0.05, 1.08, 0.96, height);
      const bay1 = isoProject(-0.18, 0.48, 0.65);
      const bay2 = isoProject(-0.18, 0.48, 0.36);
      const led = isoProject(0.3, 0.48, 0.72);
      const portBL = isoProject(-0.55, 0.25, 0.16);
      const portTR = isoProject(0.55, -0.25, 0.18);
      return (
        <g>
          <ellipse cx="0" cy="10" rx="50" ry="21" fill="rgba(29,27,24,0.08)" />
          <polygon points={box.top} fill={topFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          <polygon points={box.left} fill={leftFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          <polygon points={box.right} fill={rightFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          {/* Two-bay server glyph */}
          <line x1={bay1.x - 10} y1={bay1.y - 4} x2={bay1.x + 12} y2={bay1.y + 6} stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
          <line x1={bay2.x - 10} y1={bay2.y - 4} x2={bay2.x + 12} y2={bay2.y + 6} stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
          <circle cx={led.x} cy={led.y} r="3.2" fill={failed ? ERR_RED : ACCENT_GREEN} stroke={INK} strokeWidth="0.8" />
          {showPorts && (
            <>
              <circle cx={portBL.x} cy={portBL.y} r="3.8" fill="#F7EFE4" stroke={INK} strokeWidth="1.4" />
              <circle cx={portBL.x} cy={portBL.y} r="1.4" fill={active ? ACCENT_GREEN : INK} />
              <circle cx={portTR.x} cy={portTR.y} r="3.2" fill="#F7EFE4" stroke={INK} strokeWidth="1.3" />
            </>
          )}
        </g>
      );
    }

    const topFill = kind === 'cache' ? '#DFF0DE' : kind === 'queue' ? '#F6E6C9' : '#F4EBE0';
    const box = isoBoxFaces(0, 0, 0.05, 1.0, 0.9, 0.58);
    return (
      <g>
        <polygon points={box.top} fill={topFill} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.left} fill="#E5DCD0" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.right} fill="#D5CBBF" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      </g>
    );
  };

  const pillBg =
    topPillTone === 'success' ? '#DFF0DE' : topPillTone === 'warning' ? '#F8D5CF' : '#F9F2E8';
  const pillBorder =
    topPillTone === 'success' ? ACCENT_GREEN : topPillTone === 'warning' ? ERR_RED : '#5F584F';

  return (
    <g
      onClick={onClick}
      style={{
        transform: `translate(${screenOrigin.x}px, ${screenOrigin.y}px)`,
        transition: reducedMotion ? 'none' : 'transform 520ms cubic-bezier(0.2, 0.7, 0.2, 1)',
        cursor: onClick ? 'pointer' : 'default',
      }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label={`${label}${sublabel ? ` (${sublabel})` : ''}`}
    >
      {/* Thin active floor outline only when focus/failure is active */}
      {(active || failed) && (
        <polygon
          points={groundPts}
          fill={failed ? 'rgba(125,36,29,0.06)' : 'rgba(47,138,67,0.06)'}
          stroke={failed ? ERR_RED : ACCENT_GREEN}
          strokeWidth="1.2"
          opacity="0.65"
        />
      )}

      {renderShape()}

      {/* Top URL / Result Pill (Laptop) */}
      {topPill && (
        <g transform={`translate(0, ${topAnchor.y - 14})`}>
          <rect
            x={-Math.max(64, topPill.length * 3.8 + 16)}
            y="-12"
            width={Math.max(128, topPill.length * 7.6 + 32)}
            height="22"
            rx="11"
            fill={pillBg}
            stroke={pillBorder}
            strokeWidth="1.25"
          />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="10.5"
            fontWeight="700"
            fill={topPillTone === 'success' ? '#1E5B2C' : topPillTone === 'warning' ? '#7D241D' : INK}
          >
            {topPill}
          </text>
        </g>
      )}

      {processing && (
        <g transform={`translate(${topAnchor.x}, ${topAnchor.y - 24})`}>
          <rect x="-38" y="-10" width="76" height="16" rx="4" fill="#F8D5CF" stroke={ERR_RED} strokeWidth="1.1" />
          <text x="0" y="1" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill={ERR_RED}>
            PROCESSING
          </text>
        </g>
      )}

      {typeof utilizationPct === 'number' && (
        <g transform={`translate(${topAnchor.x}, ${topAnchor.y - 6})`}>
          <rect x="-28" y="-9" width="56" height="9" rx="4" fill="#EFE4D6" stroke={INK} strokeWidth="1" />
          <rect
            x="-27"
            y="-8"
            width={Math.max(3, Math.round((Math.min(100, utilizationPct) / 100) * 54))}
            height="7"
            rx="3"
            fill={utilizationPct >= 80 ? ERR_RED : utilizationPct >= 55 ? '#D9822B' : ACCENT_GREEN}
          />
          <text x="34" y="-1.5" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill={INK}>
            {utilizationPct}%
          </text>
        </g>
      )}

      {/* Database: Name to the right, query beneath */}
      {kind === 'database' ? (
        <g>
          <g transform="translate(42, -14)">
            <rect x="0" y="-11" width={Math.max(74, label.length * 7.4 + 16)} height="22" rx="5" fill="#F9F2E8" stroke="#5F584F" strokeWidth="1.15" />
            <text x="8" y="3.5" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill={INK}>
              {label}
            </text>
          </g>
          {sublabel && (
            <g transform={`translate(0, ${bottomAnchor.y + 8})`}>
              <rect
                x={-Math.max(68, sublabel.length * 3.7 + 14)}
                y="0"
                width={Math.max(136, sublabel.length * 7.4 + 28)}
                height="22"
                rx="4"
                fill={failed ? '#F8D5CF' : '#F2ECFA'}
                stroke={failed ? ERR_RED : '#5F584F'}
                strokeWidth="1.1"
              />
              <text x="0" y="14.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill={failed ? ERR_RED : '#2D2736'}>
                {sublabel}
              </text>
            </g>
          )}
        </g>
      ) : (
        <g transform={`translate(0, ${bottomAnchor.y + 2})`}>
          {personPill ? (
            <g>
              <rect
                x={-Math.max(30, personPill.length * 4 + 14)}
                y="0"
                width={Math.max(60, personPill.length * 8 + 28)}
                height="22"
                rx="11"
                fill="#F9F2E8"
                stroke="#5F584F"
                strokeWidth="1.15"
              />
              <text x="0" y="14.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill={INK}>
                {personPill}
              </text>
            </g>
          ) : (
            <g>
              <rect
                x={-Math.max(62, Math.max(label.length, (sublabel ?? '').length) * 3.8 + 14)}
                y="0"
                width={Math.max(124, Math.max(label.length, (sublabel ?? '').length) * 7.6 + 28)}
                height={sublabel ? 34 : 22}
                rx="5"
                fill="#F9F2E8"
                stroke={failed ? ERR_RED : active ? ACCENT_GREEN : '#5F584F'}
                strokeWidth={active ? '1.35' : '1.1'}
              />
              <text x="0" y="14.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill={INK}>
                {label}
              </text>
              {sublabel && (
                <text x="0" y="28" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9.8" fill={failed ? ERR_RED : '#5F584F'}>
                  {sublabel}
                </text>
              )}
            </g>
          )}
        </g>
      )}
    </g>
  );
});
