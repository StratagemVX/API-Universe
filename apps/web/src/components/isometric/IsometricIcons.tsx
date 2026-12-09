'use client';

import React from 'react';
import { isoBoxFaces, isoGroundDiamond, isoProject } from './projection';

export type IsometricNodeKind =
  | 'laptop'
  | 'mobile'
  | 'dns'
  | 'server'
  | 'database'
  | 'cache'
  | 'gateway'
  | 'queue'
  | 'auth'
  | 'router'
  | 'backbone-router'
  | 'transport'
  | 'middleware'
  | 'users';

export interface TransportSlot {
  id: string;
  label: string;
  state: 'filled' | 'missing' | 'held' | 'sending';
}

export function getNodePortWorld(
  kind: IsometricNodeKind,
  wx: number,
  wy: number,
  side: 'frontRight' | 'bottomLeft' | 'topRight' | 'topLeft'
): { x: number; y: number; z: number } {
  if (kind === 'laptop') {
    if (side === 'frontRight') return { x: wx + 0.68, y: wy + 0.22, z: 0.12 };
    if (side === 'topRight') return { x: wx + 0.45, y: wy - 0.42, z: 0.14 };
    if (side === 'bottomLeft') return { x: wx - 0.56, y: wy + 0.28, z: 0.12 };
  }
  if (kind === 'mobile') {
    if (side === 'frontRight' || side === 'topRight') return { x: wx + 0.36, y: wy - 0.1, z: 0.12 };
    return { x: wx - 0.36, y: wy + 0.16, z: 0.12 };
  }
  if (kind === 'dns') {
    if (side === 'bottomLeft') return { x: wx - 0.52, y: wy + 0.32, z: 0.14 };
    if (side === 'topRight' || side === 'frontRight') return { x: wx + 0.52, y: wy - 0.24, z: 0.14 };
  }
  if (kind === 'router' || kind === 'backbone-router') {
    const ext = kind === 'backbone-router' ? 0.68 : 0.54;
    if (side === 'bottomLeft') return { x: wx - ext, y: wy + 0.26, z: 0.14 };
    if (side === 'topLeft') return { x: wx - 0.32, y: wy - 0.44, z: 0.14 };
    if (side === 'topRight' || side === 'frontRight') return { x: wx + ext, y: wy - 0.22, z: 0.14 };
  }
  if (kind === 'transport') {
    if (side === 'bottomLeft') return { x: wx - 0.58, y: wy + 0.22, z: 0.14 };
    if (side === 'topLeft') return { x: wx - 0.32, y: wy - 0.42, z: 0.14 };
    if (side === 'topRight' || side === 'frontRight') return { x: wx + 0.58, y: wy - 0.18, z: 0.14 };
  }
  if (kind === 'server' || kind === 'gateway' || kind === 'auth' || kind === 'middleware') {
    if (side === 'bottomLeft') return { x: wx - 0.55, y: wy + 0.25, z: 0.16 };
    if (side === 'topRight' || side === 'frontRight') return { x: wx + 0.55, y: wy - 0.25, z: 0.18 };
    if (side === 'topLeft') return { x: wx - 0.35, y: wy - 0.45, z: 0.16 };
  }
  if (kind === 'database') {
    if (side === 'bottomLeft') return { x: wx - 0.52, y: wy + 0.25, z: 0.16 };
    if (side === 'topRight' || side === 'frontRight') return { x: wx + 0.52, y: wy - 0.22, z: 0.16 };
  }
  if (kind === 'users') {
    if (side === 'frontRight' || side === 'topRight') return { x: wx + 0.68, y: wy - 0.1, z: 0.14 };
  }
  if (side === 'frontRight' || side === 'topRight') return { x: wx + 0.5, y: wy - 0.2, z: 0.18 };
  return { x: wx - 0.5, y: wy + 0.2, z: 0.18 };
}

export interface IsoIconProps {
  kind: IsometricNodeKind;
  wx: number;
  wy: number;
  label: string;
  sublabel?: string;
  topPill?: string;
  topPillTone?: 'neutral' | 'success' | 'warning';
  personPill?: string;
  labelPlacement?: 'bottom' | 'top' | 'right';
  transportSlots?: TransportSlot[];
  active?: boolean;
  failed?: boolean;
  processing?: boolean;
  reducedMotion?: boolean;
  utilizationPct?: number;
  utilizationLabel?: string;
  showPorts?: boolean;
  onClick?: () => void;
}

const INK = 'var(--wks-color-1, #182C2A)';
const INK_2 = 'var(--wks-color-2, #334544)';
const RACK_MID = 'var(--wks-color-6, #526260)';
const ACCENT_GREEN = 'var(--wks-color-4, #176658)';
const ERR_RED = 'var(--wks-color-8, #C0392B)';
const BORDER_MUTED = 'var(--wks-color-10, #8F877C)';
const PAPER_LIGHT = 'var(--wks-color-23, #FFFEF9)';
const PAPER_WARM = 'var(--wks-color-21, #FFF1D8)';
const SUCCESS_BG = 'var(--wks-color-19, #DFF0DE)';
const LILAC_BG = 'var(--wks-color-17, #E7DDF5)';
const AMBER_BG = 'var(--wks-color-18, #F6E6C9)';
const AMBER_WARM = 'var(--wks-color-14, #FFCD8F)';

export const IsometricNode = React.memo(function IsometricNode({
  kind,
  wx,
  wy,
  label,
  sublabel,
  topPill,
  topPillTone = 'neutral',
  personPill,
  labelPlacement = 'bottom',
  transportSlots,
  active = false,
  failed = false,
  processing = false,
  reducedMotion = false,
  utilizationPct,
  utilizationLabel = 'Load',
  showPorts = true,
  onClick,
}: IsoIconProps) {
  const screenOrigin = isoProject(wx, wy, 0);
  const groundPts = isoGroundDiamond(0, 0, 1.08, 1.08);
  const topAnchor = isoProject(0, 0, 1.48);
  const bottomAnchor = isoProject(0, 0, -0.52);

  const renderPort = (pt: { x: number; y: number }, lit = false, key?: string) => (
    <g key={key}>
      <circle cx={pt.x} cy={pt.y} r="3.6" fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.35" />
      <circle cx={pt.x} cy={pt.y} r="1.5" fill={failed ? ERR_RED : lit ? ACCENT_GREEN : INK_2} />
    </g>
  );

  const renderLaptop = () => {
    const plinth = isoBoxFaces(0, 0, 0, 1.72, 1.32, 0.08);
    const deck = isoBoxFaces(0.06, 0.08, 0.09, 1.24, 0.88, 0.08);
    const sBL = isoProject(-0.54, -0.38, 0.18);
    const sBR = isoProject(0.56, -0.38, 0.18);
    const sTR = isoProject(0.56, -0.54, 1.04);
    const sTL = isoProject(-0.54, -0.54, 1.04);
    const backOffset = -3.5;
    const bezelPts = `${sBL.x},${sBL.y} ${sBR.x},${sBR.y} ${sTR.x},${sTR.y} ${sTL.x},${sTL.y}`;
    const shellPts = `${sTL.x},${sTL.y} ${sTR.x},${sTR.y} ${sTR.x + backOffset},${sTR.y - 3} ${sTL.x + backOffset},${sTL.y - 3}`;

    const iBL = isoProject(-0.46, -0.39, 0.25);
    const iBR = isoProject(0.48, -0.39, 0.25);
    const iTR = isoProject(0.48, -0.52, 0.96);
    const iTL = isoProject(-0.46, -0.52, 0.96);
    const innerPts = `${iBL.x},${iBL.y} ${iBR.x},${iBR.y} ${iTR.x},${iTR.y} ${iTL.x},${iTL.y}`;

    const hBL = isoProject(-0.46, -0.49, 0.78);
    const hBR = isoProject(0.48, -0.49, 0.78);
    const headerPts = `${hBL.x},${hBL.y} ${hBR.x},${hBR.y} ${iTR.x},${iTR.y} ${iTL.x},${iTL.y}`;

    const keyRows = [-0.2, -0.02, 0.16].map((ky, idx) => {
      const a = isoProject(-0.42, ky, 0.175);
      const b = isoProject(0.52, ky, 0.175);
      return <line key={idx} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={BORDER_MUTED} strokeWidth="2.2" strokeDasharray="4 3" />;
    });
    const tp = isoBoxFaces(0.06, 0.36, 0.17, 0.42, 0.22, 0.01);
    const portFR = isoProject(0.68, 0.22, 0.12);

    return (
      <g>
        <ellipse cx="2" cy="14" rx="74" ry="28" fill="rgba(24,44,42,0.06)" />
        <polygon points={plinth.top} fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        <polygon points={plinth.left} fill="#EAE1D3" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        <polygon points={plinth.right} fill="#DAD0C0" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        <polygon points={deck.top} fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={deck.left} fill="#E0D6C8" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={deck.right} fill="#CEC3B3" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        {keyRows}
        <polygon points={tp.top} fill="#EAE1D4" stroke={BORDER_MUTED} strokeWidth="0.9" />
        <line x1={sBL.x + 4} y1={sBL.y} x2={sBR.x - 4} y2={sBR.y} stroke={INK_2} strokeWidth="2.8" strokeLinecap="round" />
        <polygon points={shellPts} fill="#CFC3B3" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points={bezelPts} fill={INK} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points={innerPts} fill={PAPER_LIGHT} stroke={RACK_MID} strokeWidth="0.8" />
        <polygon points={headerPts} fill={LILAC_BG} />
        {topPillTone === 'success' && <polygon points={innerPts} fill={SUCCESS_BG} stroke={ACCENT_GREEN} strokeWidth="1" opacity="0.9" />}
        {topPillTone === 'warning' && <polygon points={innerPts} fill="#F8D5CF" stroke={ERR_RED} strokeWidth="1" opacity="0.9" />}
        {processing ? (
          <circle
            cx={(iTL.x + iBR.x) / 2}
            cy={(iTL.y + iBR.y) / 2 + 4}
            r="5"
            fill="none"
            stroke={ACCENT_GREEN}
            strokeWidth="1.8"
            strokeDasharray="10 6"
          />
        ) : (
          <>
            <line
              x1={(iTL.x + iBL.x) / 2 + 4}
              y1={(iTL.y + iBL.y) / 2 + 2}
              x2={(iTR.x + iBR.x) / 2 - 8}
              y2={(iTR.y + iBR.y) / 2 + 2}
              stroke={topPillTone === 'success' ? ACCENT_GREEN : BORDER_MUTED}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <line
              x1={(iTL.x + iBL.x) / 2 + 4}
              y1={(iTL.y + iBL.y) / 2 + 10}
              x2={(iTR.x + iBR.x) / 2 - 18}
              y2={(iTR.y + iBR.y) / 2 + 10}
              stroke={topPillTone === 'success' ? ACCENT_GREEN : '#B8AFA3'}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        )}
        {showPorts && renderPort(portFR, active, 'laptop-port')}
      </g>
    );
  };

  const renderMobile = () => {
    const plinth = isoBoxFaces(0, 0, 0, 0.95, 0.72, 0.06);
    const body = isoBoxFaces(0, 0, 0.08, 0.56, 0.34, 0.92);
    const sBL = isoProject(-0.22, 0.17, 0.18);
    const sBR = isoProject(0.22, 0.17, 0.18);
    const sTR = isoProject(0.22, 0.17, 0.88);
    const sTL = isoProject(-0.22, 0.17, 0.88);
    const screenPts = `${sBL.x},${sBL.y} ${sBR.x},${sBR.y} ${sTR.x},${sTR.y} ${sTL.x},${sTL.y}`;
    const ear = isoProject(0, 0.17, 0.94);
    const portFR = isoProject(0.36, -0.1, 0.12);

    return (
      <g>
        <ellipse cx="0" cy="10" rx="38" ry="16" fill="rgba(24,44,42,0.06)" />
        <polygon points={plinth.top} fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.2" />
        <polygon points={plinth.left} fill="#E6DCCD" stroke={INK} strokeWidth="1.2" />
        <polygon points={plinth.right} fill="#D8CCB9" stroke={INK} strokeWidth="1.2" />
        <polygon points={body.top} fill="#3F4F4D" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={body.left} fill={INK_2} stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={body.right} fill={INK} stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points={screenPts} fill={topPillTone === 'success' ? SUCCESS_BG : PAPER_LIGHT} stroke={INK} strokeWidth="0.9" />
        <circle cx={ear.x} cy={ear.y} r="1.4" fill={PAPER_WARM} />
        {active && (
          <circle cx={(sBL.x + sTR.x) / 2} cy={(sBL.y + sTR.y) / 2} r="6" fill="none" stroke={ACCENT_GREEN} strokeWidth="1.3" opacity="0.8" />
        )}
        {showPorts && renderPort(portFR, active, 'mobile-port')}
      </g>
    );
  };

  const renderDatabase = () => {
    const c = isoProject(0, 0, 0.72);
    const mid = isoProject(0, 0, 0.4);
    const b = isoProject(0, 0, 0.08);
    const portBL = isoProject(-0.52, 0.25, 0.16);
    const portTR = isoProject(0.52, -0.22, 0.16);
    return (
      <g>
        <ellipse cx="0" cy={b.y + 8} rx="40" ry="18" fill="rgba(24,44,42,0.06)" />
        <ellipse cx={b.x} cy={b.y + 4} rx="32" ry="15" fill="#C9BCE0" stroke={INK} strokeWidth="1.45" />
        <rect x={b.x - 32} y={c.y} width="64" height={b.y - c.y + 4} fill={LILAC_BG} />
        <line x1={b.x - 32} y1={c.y} x2={b.x - 32} y2={b.y + 4} stroke={INK} strokeWidth="1.45" />
        <line x1={b.x + 32} y1={c.y} x2={b.x + 32} y2={b.y + 4} stroke={INK} strokeWidth="1.45" />
        <path d={`M ${b.x - 32} ${mid.y - 6} A 32 13 0 0 0 ${b.x + 32} ${mid.y - 6}`} fill="none" stroke={INK_2} strokeWidth="1.2" />
        <path d={`M ${b.x - 32} ${mid.y + 10} A 32 13 0 0 0 ${b.x + 32} ${mid.y + 10}`} fill="none" stroke={INK_2} strokeWidth="1.2" />
        <ellipse cx={c.x} cy={c.y} rx="32" ry="14" fill="#F3EDFC" stroke={INK} strokeWidth="1.45" />
        <ellipse cx={c.x} cy={c.y} rx="13" ry="6" fill="none" stroke={INK_2} strokeWidth="1" opacity="0.7" />
        <circle cx={c.x + 18} cy={c.y + 14} r="2.6" fill={active ? ACCENT_GREEN : BORDER_MUTED} stroke={INK} strokeWidth="0.7" />
        {showPorts && (
          <>
            {renderPort(portBL, active, 'db-bl')}
            {renderPort(portTR, active, 'db-tr')}
          </>
        )}
      </g>
    );
  };

  const renderDns = () => {
    // Name/address directory cabinet with A-record rows
    const box = isoBoxFaces(0, 0, 0.05, 1.06, 0.96, 0.78);
    const topC = box.topCenter;
    const row1A = isoProject(-0.26, 0.48, 0.56);
    const row1B = isoProject(0.26, 0.48, 0.56);
    const row2A = isoProject(-0.26, 0.48, 0.36);
    const row2B = isoProject(0.26, 0.48, 0.36);
    const portBL = isoProject(-0.52, 0.32, 0.14);
    const portTR = isoProject(0.52, -0.24, 0.14);

    return (
      <g>
        <ellipse cx="0" cy="10" rx="48" ry="20" fill="rgba(24,44,42,0.06)" />
        <polygon points={box.top} fill={PAPER_WARM} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.left} fill={AMBER_BG} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.right} fill="#E5CFAA" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx={topC.x} cy={topC.y} r="8.5" fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.15" />
        <ellipse cx={topC.x} cy={topC.y} rx="3.8" ry="8.5" fill="none" stroke={INK} strokeWidth="0.95" />
        <line x1={topC.x - 8.5} y1={topC.y} x2={topC.x + 8.5} y2={topC.y} stroke={INK} strokeWidth="0.9" />
        <line x1={row1A.x} y1={row1A.y} x2={row1B.x} y2={row1B.y} stroke={INK_2} strokeWidth="2.2" strokeLinecap="round" />
        <line x1={row2A.x} y1={row2A.y} x2={row2B.x} y2={row2B.y} stroke={INK_2} strokeWidth="2.2" strokeLinecap="round" />
        {showPorts && (
          <>
            {renderPort(portBL, active, 'dns-bl')}
            {renderPort(portTR, active, 'dns-tr')}
          </>
        )}
      </g>
    );
  };

  const renderRouter = (isBackbone: boolean) => {
    const w = isBackbone ? 1.38 : 1.08;
    const d = isBackbone ? 1.04 : 0.86;
    const h = isBackbone ? 0.54 : 0.34;
    const box = isoBoxFaces(0, 0, 0.05, w, d, h);
    const portBL = isoProject(isBackbone ? -0.68 : -0.54, 0.26, 0.14);
    const portTR = isoProject(isBackbone ? 0.68 : 0.54, -0.22, 0.14);

    // Row of ethernet ports on front-left face
    const portCount = isBackbone ? 5 : 4;
    const frontPorts = Array.from({ length: portCount }).map((_, idx) => {
      const t = -0.35 + (idx / Math.max(1, portCount - 1)) * 0.7;
      const p = isoProject(t * w * 0.75, d / 2 + 0.01, 0.16);
      return (
        <rect
          key={idx}
          x={p.x - 2.6}
          y={p.y - 2}
          width="5.2"
          height="4"
          rx="1"
          fill={idx === portCount - 1 && active ? ACCENT_GREEN : INK}
        />
      );
    });

    // Line-card slots on backbone chassis
    const lineCards = isBackbone
      ? [0.36, 0.46].map((zOff, i) => {
          const a = isoProject(-0.5, d / 2 + 0.01, zOff);
          const b = isoProject(0.5, d / 2 + 0.01, zOff);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK_2} strokeWidth="1.8" strokeLinecap="round" />;
        })
      : null;

    // Routing arrows on top face
    const tc = box.topCenter;
    return (
      <g>
        <ellipse cx="0" cy="10" rx={isBackbone ? 58 : 46} ry={isBackbone ? 23 : 19} fill="rgba(24,44,42,0.06)" />
        <polygon points={box.top} fill={isBackbone ? AMBER_WARM : PAPER_WARM} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.left} fill={isBackbone ? '#E8B878' : AMBER_BG} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.right} fill={isBackbone ? '#D5A260' : '#E0CCA8'} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        {lineCards}
        {frontPorts}
        <path
          d={`M ${tc.x - 10} ${tc.y} L ${tc.x + 10} ${tc.y} M ${tc.x + 5} ${tc.y - 4} L ${tc.x + 10} ${tc.y} L ${tc.x + 5} ${tc.y + 4}`}
          fill="none"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={tc.x - 14} cy={tc.y - 3} r="2.4" fill={active ? ACCENT_GREEN : BORDER_MUTED} />
        {showPorts && (
          <>
            {renderPort(portBL, active, 'rtr-bl')}
            {renderPort(portTR, active, 'rtr-tr')}
          </>
        )}
      </g>
    );
  };

  const renderTransport = () => {
    // Low endpoint processing tray with visible segment slots
    const tray = isoBoxFaces(0, 0, 0.04, 1.24, 0.96, 0.22);
    const portBL = isoProject(-0.58, 0.22, 0.14);
    const portTR = isoProject(0.58, -0.18, 0.14);
    const slots: TransportSlot[] = transportSlots ?? [
      { id: 's1', label: '#1', state: 'filled' },
      { id: 's2', label: '#2', state: 'filled' },
      { id: 's3', label: '#3', state: 'filled' },
    ];

    return (
      <g>
        <ellipse cx="0" cy="10" rx="52" ry="20" fill="rgba(24,44,42,0.06)" />
        <polygon points={tray.top} fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={tray.left} fill="#E4ECE9" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={tray.right} fill="#D1DDD9" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        {slots.slice(0, 3).map((slot, idx) => {
          const sx = -0.34 + idx * 0.34;
          const slotBox = isoBoxFaces(sx, 0, 0.26, 0.26, 0.52, slot.state === 'missing' ? 0.04 : 0.18);
          const fill =
            slot.state === 'missing'
              ? '#FCEBE8'
              : slot.state === 'held'
                ? AMBER_BG
                : slot.state === 'sending'
                  ? '#D9E8F8'
                  : SUCCESS_BG;
          const stroke = slot.state === 'missing' ? ERR_RED : active ? ACCENT_GREEN : INK_2;
          const center = slotBox.topCenter;
          return (
            <g key={slot.id}>
              <polygon
                points={slotBox.top}
                fill={fill}
                stroke={stroke}
                strokeWidth="1.2"
                strokeDasharray={slot.state === 'missing' ? '3 2' : undefined}
              />
              {slot.state !== 'missing' && (
                <>
                  <polygon points={slotBox.left} fill={fill} stroke={stroke} strokeWidth="1.1" />
                  <polygon points={slotBox.right} fill={fill} stroke={stroke} strokeWidth="1.1" />
                </>
              )}
              <text
                x={center.x}
                y={center.y + 3}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fontWeight="700"
                fill={slot.state === 'missing' ? ERR_RED : INK}
              >
                {slot.state === 'missing' ? '?' : slot.label}
              </text>
            </g>
          );
        })}
        {showPorts && (
          <>
            {renderPort(portBL, active, 'tr-bl')}
            {renderPort(portTR, active, 'tr-tr')}
          </>
        )}
      </g>
    );
  };

  const renderServerOrRack = () => {
    const height = kind === 'gateway' ? 1.06 : 1.02;
    const topFill = kind === 'auth' ? LILAC_BG : kind === 'gateway' ? AMBER_BG : '#4A5C5A';
    const leftFill = kind === 'auth' ? '#DCD1E6' : kind === 'gateway' ? '#E5D1AC' : RACK_MID;
    const rightFill = kind === 'auth' ? '#CCC0D8' : kind === 'gateway' ? '#D6BE95' : INK_2;
    const box = isoBoxFaces(0, 0, 0.05, 1.08, 0.96, height);

    // 3 drive bays + vent strip on front-left face
    const bays = [0.76, 0.56, 0.36].map((zPos, i) => {
      const a = isoProject(-0.34, 0.48, zPos);
      const b = isoProject(0.18, 0.48, zPos);
      return (
        <g key={i}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={kind === 'server' ? PAPER_LIGHT : INK} strokeWidth="2.1" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    });
    const led = isoProject(0.32, 0.48, 0.78);
    const power = isoProject(0.32, 0.48, 0.62);
    const portBL = isoProject(-0.55, 0.25, 0.16);
    const portTR = isoProject(0.55, -0.25, 0.18);

    return (
      <g>
        <ellipse cx="0" cy="10" rx="50" ry="21" fill="rgba(24,44,42,0.06)" />
        <polygon points={box.top} fill={topFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
        <polygon points={box.left} fill={leftFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
        <polygon points={box.right} fill={rightFill} stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
        {bays}
        <circle cx={led.x} cy={led.y} r="3.2" fill={failed ? ERR_RED : active ? '#5FE39B' : ACCENT_GREEN} stroke={INK} strokeWidth="0.8" />
        <circle cx={power.x} cy={power.y} r="2.1" fill={AMBER_WARM} stroke={INK} strokeWidth="0.7" />
        {showPorts && (
          <>
            {renderPort(portBL, active, 'srv-bl')}
            {renderPort(portTR, active, 'srv-tr')}
          </>
        )}
      </g>
    );
  };

  const renderShape = () => {
    if (kind === 'laptop') return renderLaptop();
    if (kind === 'mobile') return renderMobile();
    if (kind === 'database') return renderDatabase();
    if (kind === 'dns') return renderDns();
    if (kind === 'router') return renderRouter(false);
    if (kind === 'backbone-router') return renderRouter(true);
    if (kind === 'transport') return renderTransport();
    if (kind === 'server' || kind === 'gateway' || kind === 'auth') return renderServerOrRack();

    if (kind === 'users') {
      const slab = isoBoxFaces(0, 0, 0, 1.55, 1.15, 0.1);
      const people = [
        isoProject(-0.32, -0.08, 0.12),
        isoProject(0, 0.08, 0.12),
        isoProject(0.32, -0.05, 0.12),
      ];
      return (
        <g>
          <ellipse cx="0" cy="12" rx="64" ry="24" fill="rgba(24,44,42,0.06)" />
          <polygon points={slab.top} fill={PAPER_LIGHT} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={slab.left} fill="#E6DCCD" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={slab.right} fill="#D8CCB9" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          {people.map((p, idx) => (
            <g key={idx} transform={`translate(${p.x}, ${p.y})`}>
              <path d="M -7 0 C -7 -7, 7 -7, 7 0 Z" fill="#176658" stroke={INK} strokeWidth="1.2" />
              <circle cx="0" cy="-11" r="4.5" fill={AMBER_BG} stroke={INK} strokeWidth="1.2" />
            </g>
          ))}
        </g>
      );
    }

    // Cache (memory slots), Queue (ordered tray), Middleware (filter rack)
    const topFill = kind === 'cache' ? SUCCESS_BG : kind === 'queue' ? AMBER_BG : '#EAE1D4';
    const box = isoBoxFaces(0, 0, 0.05, 1.04, 0.9, 0.56);
    const portBL = isoProject(-0.5, 0.2, 0.18);
    const portTR = isoProject(0.5, -0.2, 0.18);
    const s1 = isoProject(-0.22, 0, 0.62);
    const s2 = isoProject(0.04, 0, 0.62);
    const s3 = isoProject(0.28, 0, 0.62);

    return (
      <g>
        <ellipse cx="0" cy="10" rx="46" ry="18" fill="rgba(24,44,42,0.06)" />
        <polygon points={box.top} fill={topFill} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.left} fill="#E5DCD0" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points={box.right} fill="#D5CBBF" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        {[s1, s2, s3].map((s, idx) => (
          <rect key={idx} x={s.x - 5} y={s.y - 3} width="10" height="6" rx="1.5" fill={PAPER_LIGHT} stroke={INK} strokeWidth="1" />
        ))}
        {showPorts && (
          <>
            {renderPort(portBL, active, 'aux-bl')}
            {renderPort(portTR, active, 'aux-tr')}
          </>
        )}
      </g>
    );
  };

  const pillBg = topPillTone === 'success' ? SUCCESS_BG : topPillTone === 'warning' ? '#F8D5CF' : PAPER_LIGHT;
  const pillBorder = topPillTone === 'success' ? ACCENT_GREEN : topPillTone === 'warning' ? ERR_RED : INK_2;

  const labelPlateWidth = Math.max(128, Math.max(label.length, (sublabel ?? '').length) * 7.8 + 28);
  const labelPlateHeight = sublabel ? 36 : 24;

  const renderLabelPlate = () => {
    if (kind === 'database' && labelPlacement !== 'top') {
      return (
        <g>
          <g transform="translate(44, -14)">
            <rect
              x="0"
              y="-12"
              width={Math.max(82, label.length * 7.8 + 18)}
              height="24"
              rx="8"
              fill={PAPER_LIGHT}
              stroke={active ? ACCENT_GREEN : INK_2}
              strokeWidth="1.2"
            />
            <text x="9" y="4" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700" fill={INK}>
              {label}
            </text>
          </g>
          {sublabel && (
            <g transform={`translate(0, ${bottomAnchor.y + 8})`}>
              <rect
                x={-Math.max(70, sublabel.length * 3.8 + 14)}
                y="0"
                width={Math.max(140, sublabel.length * 7.6 + 28)}
                height="22"
                rx="8"
                fill={failed ? '#F8D5CF' : LILAC_BG}
                stroke={failed ? ERR_RED : INK_2}
                strokeWidth="1.1"
              />
              <text x="0" y="14.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill={failed ? ERR_RED : INK}>
                {sublabel}
              </text>
            </g>
          )}
        </g>
      );
    }

    if (personPill) {
      return (
        <g transform={`translate(0, ${bottomAnchor.y + 4})`}>
          <rect
            x={-Math.max(32, personPill.length * 4.2 + 14)}
            y="0"
            width={Math.max(64, personPill.length * 8.4 + 28)}
            height="24"
            rx="12"
            fill={PAPER_LIGHT}
            stroke={INK_2}
            strokeWidth="1.2"
          />
          <text x="0" y="16" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill={INK}>
            {personPill}
          </text>
        </g>
      );
    }

    const offsetTransform =
      labelPlacement === 'top'
        ? `translate(0, ${topAnchor.y - (sublabel ? 44 : 32)})`
        : labelPlacement === 'right'
          ? `translate(${labelPlateWidth / 2 + 46}, -12)`
          : `translate(0, ${bottomAnchor.y + 4})`;

    return (
      <g transform={offsetTransform}>
        <rect
          x={-labelPlateWidth / 2}
          y="0"
          width={labelPlateWidth}
          height={labelPlateHeight}
          rx="8"
          fill={PAPER_LIGHT}
          stroke={failed ? ERR_RED : active ? ACCENT_GREEN : INK_2}
          strokeWidth={active ? '1.4' : '1.15'}
        />
        <text x="0" y="15.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700" fill={INK}>
          {label}
        </text>
        {sublabel && (
          <text x="0" y="30" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill={failed ? ERR_RED : RACK_MID}>
            {sublabel}
          </text>
        )}
      </g>
    );
  };

  return (
    <g
      onClick={onClick}
      style={{
        transform: `translate(${screenOrigin.x}px, ${screenOrigin.y}px)`,
        transition: reducedMotion ? 'none' : 'transform 500ms cubic-bezier(0.2, 0.7, 0.2, 1)',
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
      {(active || failed) && (
        <polygon
          points={groundPts}
          fill={failed ? 'rgba(192,57,43,0.07)' : 'rgba(23,102,88,0.07)'}
          stroke={failed ? ERR_RED : ACCENT_GREEN}
          strokeWidth="1.25"
          opacity="0.7"
        />
      )}

      {renderShape()}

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
            fill={topPillTone === 'success' ? ACCENT_GREEN : topPillTone === 'warning' ? ERR_RED : INK}
          >
            {topPill}
          </text>
        </g>
      )}

      {processing && (
        <g transform={`translate(${topAnchor.x}, ${topAnchor.y - 26})`}>
          <rect x="-42" y="-10" width="84" height="17" rx="6" fill="#F8D5CF" stroke={ERR_RED} strokeWidth="1.1" />
          <text x="0" y="1.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700" fill={ERR_RED}>
            PROCESSING
          </text>
        </g>
      )}

      {typeof utilizationPct === 'number' && (
        <g transform={`translate(${topAnchor.x}, ${topAnchor.y - 6})`}>
          <rect x="-34" y="-10" width="96" height="14" rx="6" fill={PAPER_LIGHT} stroke={INK_2} strokeWidth="0.9" />
          <rect x="-31" y="-6.5" width="44" height="7" rx="3.5" fill="#EAE1D3" />
          <rect
            x="-31"
            y="-6.5"
            width={Math.max(3, Math.round((Math.min(100, utilizationPct) / 100) * 44))}
            height="7"
            rx="3.5"
            fill={utilizationPct >= 80 ? ERR_RED : utilizationPct >= 55 ? '#8C4C23' : ACCENT_GREEN}
          />
          <text x="17" y="-0.5" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700" fill={INK}>
            {utilizationLabel} {utilizationPct}%
          </text>
        </g>
      )}

      {renderLabelPlate()}
    </g>
  );
});
