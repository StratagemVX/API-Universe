'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildIsoConnectionPath, isoProject, type WorldPoint } from './projection';
import { getNodePortWorld, IsometricNode, type IsometricNodeKind, type TransportSlot } from './IsometricIcons';
import {
  computeBoundsViewBox,
  computeNodeScreenBounds,
  resolveEdgeCaptionPositions,
  resolveStaggeredLayout,
} from './DiagramLayoutEngine';

export interface IsoSceneNode {
  id: string;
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
  utilizationPct?: number;
  utilizationLabel?: string;
}

export interface IsoSceneEdge {
  id: string;
  fromId: string;
  toId: string;
  fromSide?: 'frontRight' | 'bottomLeft' | 'topRight' | 'topLeft';
  toSide?: 'frontRight' | 'bottomLeft' | 'topRight' | 'topLeft';
  elbowWorld?: WorldPoint;
  direction?: 'forward' | 'reverse' | 'bidirectional';
  protocol?: string;
  caption?: string;
  captionTone?: 'neutral' | 'success' | 'warning';
  laneOffset?: number;
}

export interface IsoTransferAnimation {
  edgeId: string;
  direction: 'forward' | 'reverse';
  markerKind: 'request' | 'response' | 'handshake' | 'error' | 'ack';
  label: string;
  /** Short token label that travels with the packet (e.g. #1, #2, #3, ACK) */
  tokenLabel?: string;
  /** Normalized phase window [0..1] within the step cycle */
  startAt?: number;
  endAt?: number;
  /** Number of individually spaced dots (e.g. HTTP/2 multiplexing) */
  dotCount?: number;
}

interface IsometricSceneProps {
  nodes: IsoSceneNode[];
  edges: IsoSceneEdge[];
  activeNodeIds: string[];
  activeEdgeIds: string[];
  completedEdgeIds?: string[];
  failedNodeIds?: string[];
  processingNodeIds?: string[];
  transfers: IsoTransferAnimation[];
  reducedMotion?: boolean;
  paused?: boolean;
  replayKey?: number;
  durationMs?: number;
  loop?: boolean;
  disableBuiltinZoom?: boolean;
  stageTitle?: string;
  stageDescription?: string;
  stageHeight?: string;
  cameraPoints?: WorldPoint[];
  cameraBoundsNodes?: IsoSceneNode[];
  serverInset?: {
    title: string;
    stages: Array<{ id: string; label: string; active?: boolean; detail?: string }>;
  };
  hudOverlay?: React.ReactNode;
  bottomRightOverlay?: React.ReactNode;
  legendItems?: Array<{ kind: 'request' | 'response' | 'handshake' | 'slow' | 'queue'; label: string }>;
  onSelectNode?: (node: IsoSceneNode) => void;
  onZoomChange?: (zoomed: 'server' | 'database' | null) => void;
}

export function IsometricScene({
  nodes,
  edges,
  activeNodeIds,
  activeEdgeIds,
  completedEdgeIds = [],
  failedNodeIds = [],
  processingNodeIds = [],
  transfers,
  reducedMotion = false,
  paused = false,
  replayKey = 0,
  durationMs = 2600,
  loop = true,
  disableBuiltinZoom = false,
  stageTitle = 'Isometric API Architecture Diagram',
  stageDescription = 'Interactive 2.5D architectural diagram showing devices, ports, routes, and animated request/response traffic.',
  stageHeight = 'clamp(430px, 58vh, 660px)',
  cameraPoints,
  cameraBoundsNodes,
  serverInset,
  hudOverlay,
  bottomRightOverlay,
  legendItems,
  onSelectNode,
  onZoomChange,
}: IsometricSceneProps) {
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const progressRef = useRef(0);
  const [markerDots, setMarkerDots] = useState<Array<{ key: string; x: number; y: number; markerKind: IsoTransferAnimation['markerKind']; tokenLabel?: string }>>([]);
  const [zoomedSubsystem, setZoomedSubsystem] = useState<'server' | 'database' | null>(null);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const sortedNodes = useMemo(
    () => [...nodes].sort((a, b) => a.wx + a.wy - (b.wx + b.wy)),
    [nodes]
  );

  const { nodeBoundsList, placedCaptions, viewBox } = useMemo(() => {
    const activeBounds = nodes.map((n) => computeNodeScreenBounds(n));
    const cameraBounds = (cameraBoundsNodes ?? []).map((n) => computeNodeScreenBounds(n));
    const allBoundsForCamera = [...activeBounds, ...cameraBounds];

    const rawCaptions: Array<{ edgeId: string; mid: { x: number; y: number }; text: string }> = [];
    for (const edge of edges) {
      if (!edge.caption) continue;
      const from = nodeMap.get(edge.fromId);
      const to = nodeMap.get(edge.toId);
      if (!from || !to) continue;
      const fromPort = edge.fromSide
        ? getNodePortWorld(from.kind, from.wx, from.wy, edge.fromSide)
        : { x: from.wx, y: from.wy, z: 0.16 };
      const toPort = edge.toSide
        ? getNodePortWorld(to.kind, to.wx, to.wy, edge.toSide)
        : { x: to.wx, y: to.wy, z: 0.16 };
      const { mid } = buildIsoConnectionPath(fromPort, toPort, edge.laneOffset ?? 0, edge.elbowWorld);
      rawCaptions.push({ edgeId: edge.id, mid, text: edge.caption });
    }

    const placed = resolveEdgeCaptionPositions(rawCaptions, activeBounds, 16);
    const extraPts: WorldPoint[] = [...(cameraPoints ?? [])];
    for (const e of edges) {
      if (e.elbowWorld) extraPts.push(e.elbowWorld);
    }

    const vb = computeBoundsViewBox(allBoundsForCamera, extraPts, Array.from(placed.values()), 30);
    return { nodeBoundsList: activeBounds, placedCaptions: placed, viewBox: vb };
  }, [nodes, edges, nodeMap, cameraPoints, cameraBoundsNodes]);

  // Reset progress when step/replay/transfers change
  useEffect(() => {
    progressRef.current = 0;
  }, [replayKey, transfers]);

  // Subtle isometric grid lines
  const gridLines = useMemo(() => {
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
    for (let i = -8; i <= 12; i++) {
      const a = isoProject(i, -6, 0);
      const b = isoProject(i, 8, 0);
      lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, key: `gx-${i}` });
      const c = isoProject(-6, i, 0);
      const d = isoProject(10, i, 0);
      lines.push({ x1: c.x, y1: c.y, x2: d.x, y2: d.y, key: `gy-${i}` });
    }
    return lines;
  }, []);

  // Animate transfer markers along actual rendered SVG path geometry via getPointAtLength
  useEffect(() => {
    if (transfers.length === 0) {
      setMarkerDots([]);
      return;
    }

    const computeDotsAt = (cycleT: number) => {
      const next: Array<{ key: string; x: number; y: number; markerKind: IsoTransferAnimation['markerKind']; tokenLabel?: string }> = [];
      for (let ti = 0; ti < transfers.length; ti++) {
        const tr = transfers[ti];
        const el = pathRefs.current[tr.edgeId];
        if (!el) continue;
        const len = el.getTotalLength();
        if (len <= 0) continue;

        const startAt = tr.startAt ?? 0;
        const endAt = tr.endAt ?? 1;
        if (cycleT < startAt || cycleT > endAt) continue;

        const localT = (cycleT - startAt) / Math.max(0.001, endAt - startAt);
        const count = tr.dotCount ?? 1;
        for (let di = 0; di < count; di++) {
          const staggered = count === 1 ? localT : (localT * 1.45 - di * 0.16);
          if (staggered < 0 || staggered > 1) continue;
          // Constant travel speed along the path (no mid-flight easing)
          const dist = tr.direction === 'forward' ? staggered * len : (1 - staggered) * len;
          const pt = el.getPointAtLength(dist);
          next.push({
            key: `${tr.edgeId}-${ti}-${di}`,
            x: pt.x,
            y: pt.y,
            markerKind: tr.markerKind,
            tokenLabel: tr.tokenLabel,
          });
        }
      }
      return next;
    };

    if (reducedMotion) {
      setMarkerDots(computeDotsAt(0.55));
      return;
    }

    if (paused) {
      setMarkerDots(computeDotsAt(progressRef.current || 0.55));
      return;
    }

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(80, now - lastNow);
      lastNow = now;
      let nextP = progressRef.current + dt / durationMs;
      if (nextP >= 1) {
        nextP = loop ? nextP % 1 : 1;
      }
      progressRef.current = nextP;
      setMarkerDots(computeDotsAt(nextP));
      if (loop || nextP < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [transfers, reducedMotion, paused, replayKey, durationMs, loop]);

  if (zoomedSubsystem) {
    const rawSubNodes: IsoSceneNode[] =
      zoomedSubsystem === 'server'
        ? [
            { id: 'listener', kind: 'gateway', wx: -2.2, wy: 0, label: 'Listener :443', sublabel: 'TLS + HTTP Parse' },
            { id: 'router', kind: 'middleware', wx: -0.6, wy: 0, label: 'Router & Middleware', sublabel: 'Auth + Zod Schema' },
            { id: 'controller', kind: 'server', wx: 1.0, wy: 0, label: 'Controller & Service', sublabel: 'Business Rules' },
            { id: 'repo', kind: 'database', wx: 2.6, wy: 0, label: 'Repository', sublabel: 'Parameterized SQL' },
          ]
        : [
            { id: 'pool', kind: 'gateway', wx: -1.8, wy: 0, label: 'Connection Pool', sublabel: 'Warm Sockets' },
            { id: 'index', kind: 'cache', wx: 0, wy: 0, label: 'B-Tree Index Scan', sublabel: 'O(log N) Seek' },
            { id: 'tx', kind: 'database', wx: 1.8, wy: 0, label: 'ACID Commit', sublabel: 'Row Lock + WAL' },
          ];
    const subNodes = resolveStaggeredLayout(rawSubNodes, 28);
    const subBounds = subNodes.map((n) => computeNodeScreenBounds(n));
    const subVb = computeBoundsViewBox(subBounds, [], [], 28);
    const subEdges: IsoSceneEdge[] = subNodes.slice(0, -1).map((n, i) => ({
      id: `sub-${i}`,
      fromId: n.id,
      toId: subNodes[i + 1].id,
      direction: 'forward',
    }));

    return (
      <div style={{ background: '#F7EFE4', border: '1px solid #5F584F', borderRadius: '8px', padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span className="badge" style={{ background: '#EBE3F1' }}>
            Semantic Zoom: Internal {zoomedSubsystem === 'server' ? 'Application Server Pipeline' : 'Database Engine'}
          </span>
          <button type="button" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px' }} onClick={() => { setZoomedSubsystem(null); onZoomChange?.(null); }}>
            ← Back to Architecture
          </button>
        </div>
        <svg viewBox={subVb} style={{ width: '100%', height: '340px', display: 'block' }}>
          {subEdges.map((e) => {
            const from = subNodes.find((n) => n.id === e.fromId)!;
            const to = subNodes.find((n) => n.id === e.toId)!;
            const { d } = buildIsoConnectionPath({ x: from.wx, y: from.wy }, { x: to.wx, y: to.wy });
            return <path key={e.id} d={d} fill="none" stroke="#2F8A43" strokeWidth="1.9" />;
          })}
          {subNodes.map((n) => (
            <IsometricNode key={n.id} kind={n.kind} wx={n.wx} wy={n.wy} label={n.label} sublabel={n.sublabel} active />
          ))}
        </svg>
      </div>
    );
  }

  const hasHandshake =
    transfers.some((t) => t.markerKind === 'handshake') ||
    edges.some((e) => e.direction === 'bidirectional');
  const hasError =
    transfers.some((t) => t.markerKind === 'error') ||
    failedNodeIds.length > 0;

  const effectiveLegend = legendItems ?? [
    { kind: 'request' as const, label: 'Request' },
    { kind: 'response' as const, label: 'Response' },
    ...(hasHandshake ? [{ kind: 'handshake' as const, label: 'Handshake' }] : []),
    ...(hasError ? [{ kind: 'slow' as const, label: 'Error / Fault' }] : []),
  ];

  const zoomTargets = nodes.filter((n) => n.kind === 'server' || n.kind === 'database');
  const interactiveTargets = onSelectNode ? nodes : zoomTargets;
  const footerHint =
    zoomTargets.length > 0
      ? `Click ${zoomTargets.map((n) => n.label).slice(0, 2).join(' or ')} to inspect internal pipeline`
      : interactiveTargets.length > 0
        ? `Click ${interactiveTargets.map((n) => n.label).slice(0, 2).join(' or ')} to inspect`
        : 'Follow the animated route and step controls';

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: 'var(--wks-color-22, #FAF5EE)',
        backgroundImage: 'radial-gradient(rgba(24, 44, 42, 0.11) 0.9px, transparent 0.9px)',
        backgroundSize: '18px 18px',
        border: '1px solid var(--wks-color-10, #8F877C)',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    >
      <div
        aria-live="polite"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: 0,
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {stageTitle}: {stageDescription}
      </div>
      {/* Upper Stage HUD Overlay */}
      {hudOverlay && (
        <div style={{ position: 'relative', zIndex: 3, padding: '8px 10px 0' }}>
          {hudOverlay}
        </div>
      )}

      <svg
        viewBox={viewBox}
        style={{ width: '100%', height: stageHeight, display: 'block', transition: reducedMotion ? 'none' : 'all 380ms ease-out' }}
        role="img"
        aria-label={stageTitle}
      >
        <desc>{stageDescription}</desc>

        <defs>
          <marker id="arrow-end-active" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
            <path d="M 0 1 L 6 3.5 L 0 6 z" fill="#1D1B18" />
          </marker>
          <marker id="arrow-start-active" markerWidth="7" markerHeight="7" refX="1.5" refY="3.5" orient="auto">
            <path d="M 6 1 L 0 3.5 L 6 6 z" fill="#1D1B18" />
          </marker>
          <marker id="arrow-end-muted" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M 0 1 L 5 3 L 0 5 z" fill="#8F877C" />
          </marker>
          <marker id="arrow-start-muted" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto">
            <path d="M 5 1 L 0 3 L 5 5 z" fill="#8F877C" />
          </marker>
          <radialGradient id="iso-grid-fade" cx="50%" cy="50%" r="54%">
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <mask id="iso-grid-mask">
            <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#iso-grid-fade)" />
          </mask>
        </defs>

        {/* Fine, low-contrast isometric grid fading toward perimeter */}
        <g opacity="0.32" mask="url(#iso-grid-mask)">
          {gridLines.map((l) => (
            <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#D4C9B9" strokeWidth="0.9" />
          ))}
        </g>

        {/* Routes rendered BELOW machine artwork, ending at visible ports */}
        <g className="iso-edges">
          {edges.map((edge) => {
            const from = nodeMap.get(edge.fromId);
            const to = nodeMap.get(edge.toId);
            if (!from || !to) return null;
            const isActive = activeEdgeIds.includes(edge.id);
            const isDone = completedEdgeIds.includes(edge.id);

            const fromPort = edge.fromSide
              ? getNodePortWorld(from.kind, from.wx, from.wy, edge.fromSide)
              : { x: from.wx, y: from.wy, z: 0.16 };
            const toPort = edge.toSide
              ? getNodePortWorld(to.kind, to.wx, to.wy, edge.toSide)
              : { x: to.wx, y: to.wy, z: 0.16 };

            const { d, mid } = buildIsoConnectionPath(fromPort, toPort, edge.laneOffset ?? 0, edge.elbowWorld);

            // Arrowheads strictly agree with traffic direction!
            const dir = edge.direction ?? 'forward';
            const endMarker =
              dir === 'forward' || dir === 'bidirectional'
                ? isActive
                  ? 'url(#arrow-end-active)'
                  : 'url(#arrow-end-muted)'
                : undefined;
            const startMarker =
              dir === 'reverse' || dir === 'bidirectional'
                ? isActive
                  ? 'url(#arrow-start-active)'
                  : 'url(#arrow-start-muted)'
                : undefined;

            const captionColor =
              edge.captionTone === 'warning'
                ? '#7D241D'
                : edge.captionTone === 'success'
                  ? '#1E5B2C'
                  : '#1D1B18';
            const captionBg =
              edge.captionTone === 'warning'
                ? '#F8D5CF'
                : edge.captionTone === 'success'
                  ? '#DFF0DE'
                  : '#F9F2E8';

            return (
              <g key={edge.id}>
                <path
                  ref={(el) => {
                    pathRefs.current[edge.id] = el;
                  }}
                  d={d}
                  fill="none"
                  stroke={isActive ? '#1D1B18' : isDone ? '#8F877C' : '#B6AC9F'}
                  strokeWidth={isActive ? '2.1' : '1.6'}
                  strokeDasharray={isActive ? undefined : '5 4'}
                  strokeLinecap="round"
                  markerStart={startMarker}
                  markerEnd={endMarker}
                />
              </g>
            );
          })}
        </g>

        {/* Moving Transfer Markers (upright envelopes/tokens, optional packet number) */}
        <g className="iso-transfers" pointerEvents="none">
          {markerDots.map((dot) => {
            if (dot.markerKind === 'handshake') {
              return (
                <g key={dot.key} transform={`translate(${dot.x}, ${dot.y})`}>
                  <circle cx="0" cy="0" r="5" fill="var(--wks-color-23, #FFFEF9)" stroke="var(--wks-color-4, #176658)" strokeWidth="2" />
                </g>
              );
            }
            if (dot.markerKind === 'ack') {
              return (
                <g key={dot.key} transform={`translate(${dot.x}, ${dot.y})`}>
                  <rect x="-15" y="-9" width="30" height="18" rx="6" fill="var(--wks-color-19, #DFF0DE)" stroke="var(--wks-color-4, #176658)" strokeWidth="1.4" />
                  <text x="0" y="3.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill="var(--wks-color-4, #176658)">
                    {dot.tokenLabel ?? 'ACK'}
                  </text>
                </g>
              );
            }
            const fill =
              dot.markerKind === 'error'
                ? 'var(--wks-color-8, #C0392B)'
                : dot.markerKind === 'response'
                  ? 'var(--wks-color-4, #176658)'
                  : 'var(--wks-color-14, #FFCD8F)';
            if (dot.tokenLabel) {
              return (
                <g key={dot.key} transform={`translate(${dot.x}, ${dot.y})`}>
                  <rect x="-12" y="-9" width="24" height="18" rx="4" fill={fill} stroke="var(--wks-color-1, #182C2A)" strokeWidth="1.35" />
                  <text x="0" y="3.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700" fill={dot.markerKind === 'response' || dot.markerKind === 'error' ? '#FFFEF9' : '#182C2A'}>
                    {dot.tokenLabel}
                  </text>
                </g>
              );
            }
            return (
              <g key={dot.key} transform={`translate(${dot.x}, ${dot.y})`}>
                <rect x="-6.5" y="-5" width="13" height="10" rx="2.5" fill={fill} stroke="var(--wks-color-1, #182C2A)" strokeWidth="1.3" />
                <path d="M -5.5 -4 L 0 0.5 L 5.5 -4" fill="none" stroke={dot.markerKind === 'response' || dot.markerKind === 'error' ? '#FFFEF9' : '#182C2A'} strokeWidth="1" />
              </g>
            );
          })}
        </g>

        {/* Isometric Nodes (Painter-Sorted) */}
        <g className="iso-nodes">
          {sortedNodes.map((n) => (
            <IsometricNode
              key={n.id}
              kind={n.kind}
              wx={n.wx}
              wy={n.wy}
              label={n.label}
              sublabel={n.sublabel}
              topPill={n.topPill}
              topPillTone={n.topPillTone}
              personPill={n.personPill}
              labelPlacement={n.labelPlacement}
              transportSlots={n.transportSlots}
              active={activeNodeIds.includes(n.id)}
              failed={failedNodeIds.includes(n.id)}
              processing={processingNodeIds.includes(n.id)}
              reducedMotion={reducedMotion}
              utilizationPct={n.utilizationPct}
              utilizationLabel={n.utilizationLabel}
              onClick={() => {
                if (!disableBuiltinZoom) {
                  if (n.kind === 'server') { setZoomedSubsystem('server'); onZoomChange?.('server'); }
                  else if (n.kind === 'database') { setZoomedSubsystem('database'); onZoomChange?.('database'); }
                }
                onSelectNode?.(n);
              }}
            />
          ))}
        </g>

        {/* Unobstructed Edge Captions Layer (collision-resolved with leader lines) */}
        <g className="iso-captions" pointerEvents="none">
          {edges.map((edge) => {
            if (!edge.caption) return null;
            const placed = placedCaptions.get(edge.id);
            if (!placed) return null;
            const captionColor =
              edge.captionTone === 'warning'
                ? '#7D241D'
                : edge.captionTone === 'success'
                  ? '#1E5B2C'
                  : '#1D1B18';
            const captionBg =
              edge.captionTone === 'warning'
                ? '#F8D5CF'
                : edge.captionTone === 'success'
                  ? '#DFF0DE'
                  : '#F9F2E8';
            return (
              <g key={`cap-${edge.id}`}>
                {placed.needsLeader && (
                  <line
                    x1={placed.midX}
                    y1={placed.midY}
                    x2={placed.x}
                    y2={placed.y + (placed.y < placed.midY ? placed.height : 0)}
                    stroke="#5F584F"
                    strokeWidth="1.1"
                    strokeDasharray="2.5 2.5"
                  />
                )}
                <g transform={`translate(${placed.x}, ${placed.y})`}>
                  <rect
                    x={-placed.width / 2}
                    y="0"
                    width={placed.width}
                    height={placed.height}
                    rx="5"
                    fill={captionBg}
                    stroke={edge.captionTone === 'warning' ? '#7D241D' : '#5F584F'}
                    strokeWidth="1.15"
                  />
                  <text
                    x="0"
                    y="14"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10.5"
                    fontWeight="700"
                    fill={captionColor}
                  >
                    {edge.caption}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Server Internal Stages Cutaway / Inset */}
      {serverInset && (
        <div
          aria-label={serverInset.title}
          style={{
            padding: '8px 12px',
            borderTop: '1px solid #D4C9B9',
            background: '#FBF6EE',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontFamily: 'JetBrains Mono, monospace',
          }}
        >
          <span style={{ fontWeight: 700, color: '#1D1B18', marginRight: '4px' }}>{serverInset.title}:</span>
          {serverInset.stages.map((st, idx) => (
            <React.Fragment key={st.id}>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: st.active ? '1.5px solid #2F8A43' : '1px solid #B6AC9F',
                  background: st.active ? '#DFF0DE' : '#F4EBE0',
                  color: st.active ? '#1E5B2C' : '#5F584F',
                  fontWeight: st.active ? 700 : 500,
                }}
              >
                {st.label}
                {st.active && st.detail ? ` · ${st.detail}` : ''}
              </span>
              {idx < serverInset.stages.length - 1 && <span style={{ color: '#8F877C' }}>→</span>}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Bottom-right optional stage overlay (e.g. Recap phase breakdown) */}
      {bottomRightOverlay && (
        <div style={{ position: 'absolute', right: '12px', bottom: '38px', zIndex: 3, maxWidth: '240px' }}>
          {bottomRightOverlay}
        </div>
      )}

      {/* Bottom-left Traffic Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderTop: '1px solid #B6AC9F',
          background: '#F8F0E6',
          fontSize: '11px',
          fontFamily: 'JetBrains Mono, monospace',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {effectiveLegend.map((item) => {
            if (item.kind === 'request') {
              return (
                <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#F4A27E', border: '1.2px solid #1D1B18', display: 'inline-block' }} />
                  {item.label}
                </span>
              );
            }
            if (item.kind === 'response') {
              return (
                <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#1E5B2C', fontWeight: 700 }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#2F8A43', border: '1.2px solid #1D1B18', display: 'inline-block' }} />
                  {item.label}
                </span>
              );
            }
            if (item.kind === 'handshake') {
              return (
                <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#F7EFE4', border: '2px solid #2F8A43', display: 'inline-block' }} />
                  {item.label}
                </span>
              );
            }
            if (item.kind === 'slow') {
              return (
                <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#7D241D' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#7D241D', border: '1.2px solid #1D1B18', display: 'inline-block' }} />
                  {item.label}
                </span>
              );
            }
            return (
              <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#F6E6C9', border: '1.2px solid #1D1B18', display: 'inline-block' }} />
                {item.label}
              </span>
            );
          })}
        </div>
        <span style={{ color: '#5F584F' }}>
          {footerHint}
        </span>
      </div>
    </div>
  );
}
