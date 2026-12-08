'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Box, Maximize2, Minimize2, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { DiagramStep, DiagramType } from '@api-universe/curriculum';
import type { ExecutedResponse } from '@/lib/api';
import { useLearner } from './LearnerProvider';
import { IsometricScene, type IsoSceneEdge, type IsoSceneNode, type IsoTransferAnimation } from './isometric/IsometricScene';
import type { IsometricNodeKind } from './isometric/IsometricIcons';
import { resolveStaggeredLayout } from './isometric/DiagramLayoutEngine';
import type { WorldPoint } from './isometric/projection';

interface VisualizationEngineProps {
  title: string;
  moduleSlug?: string;
  diagramType: DiagramType;
  steps: DiagramStep[];
  defaultMethod?: string;
  presetPath?: string;
  liveResult?: ExecutedResponse | null;
  liveLoading?: boolean;
  onRunLiveRequest?: () => Promise<void> | void;
}

const SURFACE_BG: Record<DiagramStep['stateSurface'], string> = {
  positive: 'var(--color-surface-positive)',
  warning: 'var(--color-surface-warning)',
  database: 'var(--color-surface-database)',
  processing: 'var(--color-surface-processing)',
  neutral: 'var(--color-surface-neutral)',
  success: 'var(--color-surface-success)',
};

const METHOD_BEHAVIOR: Record<string, { idempotent: string; safe: string; dbAction: string; typicalStatus: string; hasBody: boolean }> = {
  GET: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'Read / Cache Lookup (No mutation)', typicalStatus: '200 OK', hasBody: false },
  POST: { idempotent: 'No (use Idempotency-Key)', safe: 'No (Mutates)', dbAction: 'Create resource / Process action', typicalStatus: '201 Created', hasBody: true },
  PUT: { idempotent: 'Yes', safe: 'No (Replaces)', dbAction: 'Full replacement at target URI', typicalStatus: '200 OK', hasBody: true },
  PATCH: { idempotent: 'With If-Match ETag', safe: 'No (Partial Update)', dbAction: 'Partial field update + ETag bump', typicalStatus: '200 OK', hasBody: true },
  DELETE: { idempotent: 'Yes', safe: 'No (Deletes)', dbAction: 'Delete / Soft-delete resource', typicalStatus: '204 No Content', hasBody: false },
  HEAD: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'Headers/ETag check (Empty body)', typicalStatus: '200 OK (0 B body)', hasBody: false },
  OPTIONS: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'CORS Preflight / Allow inquiry', typicalStatus: '204 No Content', hasBody: false },
};

const HTTP_METHOD_DIAGRAM_TYPES = new Set<DiagramType>([
  'client-server',
  'http-lifecycle',
  'sequence-diagram',
  'api-gateway',
  'cache-behavior',
  'microservices',
]);

function inferNodeKind(name: string): IsometricNodeKind {
  const n = name.toLowerCase();
  if (n.includes('browser') || n.includes('client') || n.includes('laptop') || n.includes('app')) return 'laptop';
  if (n.includes('dns') || n.includes('root') || n.includes('authoritative') || n.includes('resolver')) return 'dns';
  if (n.includes('database') || n.includes('sqlite') || n.includes('postgres') || n.includes('table') || n.includes('orders') || n.includes('outbox')) return 'database';
  if (n.includes('cache') || n.includes('redis')) return 'cache';
  if (n.includes('gateway') || n.includes('proxy') || n.includes('balancer') || n.includes('breaker') || n.includes('ingress')) return 'gateway';
  if (n.includes('queue') || n.includes('broker') || n.includes('kafka') || n.includes('channel') || n.includes('stream')) return 'queue';
  if (n.includes('auth') || n.includes('token') || n.includes('owner')) return 'auth';
  if (n.includes('router')) return 'router';
  if (n.includes('middleware') || n.includes('validator') || n.includes('parser') || n.includes('encoder') || n.includes('protobuf')) return 'middleware';
  return 'server';
}

function shortTimelineLabel(label: string, idx: number): string {
  const clean = label.replace(/^\d+\.\s*/, '');
  const low = clean.toLowerCase();
  if (low.startsWith('construct')) return 'Request';
  if (low.startsWith('route')) return 'Route';
  if (low.includes('health') || low.includes('read') || low.includes('execute') || low.includes('compute') || low.includes('handle')) return 'Handle';
  if (low.startsWith('deliver') || low.includes('response')) return 'Response';
  const words = clean.split(/\s+/);
  return words.slice(0, 2).join(' ');
}

export function VisualizationEngine({
  title,
  moduleSlug,
  diagramType,
  steps,
  defaultMethod = 'GET',
  presetPath = '/api/v1/products',
  liveResult,
  liveLoading = false,
  onRunLiveRequest,
}: VisualizationEngineProps) {
  const { state } = useLearner();
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replayPulse, setReplayPulse] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [simMethod, setSimMethod] = useState<string>(defaultMethod in METHOD_BEHAVIOR ? defaultMethod : 'GET');
  const [inspectedNode, setInspectedNode] = useState<string | null>(null);
  const [localReducedMotion, setLocalReducedMotion] = useState(false);

  const reduced = state.reducedMotion || localReducedMotion;
  const supportsMethodSwitch = HTTP_METHOD_DIAGRAM_TYPES.has(diagramType);
  const currentStep = steps[activeIndex] ?? steps[0];
  const nextStep = steps[activeIndex + 1];
  const methodInfo = METHOD_BEHAVIOR[simMethod] ?? METHOD_BEHAVIOR.GET;

  const isTwoEndpointHttp = useMemo(() => {
    const actors = new Set<string>();
    for (const s of steps) {
      actors.add(s.actor);
      actors.add(s.target);
    }
    return actors.size <= 2 && (actors.has('Client') || actors.has('API Server') || actors.has('Server'));
  }, [steps]);

  const isHealthEndpoint = presetPath === '/api/health';
  const isUnsupportedOnHealth = isHealthEndpoint && (simMethod === 'POST' || simMethod === 'PUT' || simMethod === 'PATCH' || simMethod === 'DELETE');

  useEffect(() => {
    setActiveIndex(0);
    setPlaying(false);
    setSimMethod(defaultMethod in METHOD_BEHAVIOR ? defaultMethod : 'GET');
    setReplayPulse((n) => n + 1);
  }, [diagramType, title, defaultMethod]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.sessionStorage.setItem(
      'api-universe-sync-state',
      JSON.stringify({ moduleSlug: moduleSlug ?? '', title, stepIndex: activeIndex, method: simMethod, diagramType })
    );
  }, [activeIndex, simMethod, moduleSlug, title, diagramType]);

  useEffect(() => {
    if (!playing) return;
    if (activeIndex >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const intervalMs = reduced ? 1600 : Math.round(1350 / speed);
    const id = setTimeout(() => {
      setActiveIndex((prev) => Math.min(steps.length - 1, prev + 1));
    }, intervalMs);
    return () => clearTimeout(id);
  }, [playing, activeIndex, speed, steps.length, reduced]);

  // Build scene nodes, edges, camera bounds, and optional server cutaway
  const { isoNodes, isoEdges, activeNodeIds, activeEdgeIds, completedEdgeIds, failedNodeIds, transfers, cameraPoints, cameraBoundsNodes, serverInset, inspectorData } = useMemo(() => {
    const reqHeaders: Record<string, string> = {
      Host: 'api.example.local',
      Accept: 'application/json',
      ...(methodInfo.hasBody ? { 'Content-Type': 'application/json' } : {}),
    };

    const simStatusLabel = isUnsupportedOnHealth
      ? '405 Method Not Allowed (Simulated)'
      : simMethod === 'HEAD'
        ? '200 OK (No response body)'
        : methodInfo.typicalStatus;

    const simResponseBody = isUnsupportedOnHealth
      ? JSON.stringify({ type: 'about:blank', title: 'Method Not Allowed', status: 405, detail: `${simMethod} is not supported on ${presetPath}` }, null, 2)
      : simMethod === 'HEAD' || simMethod === 'DELETE' || simMethod === 'OPTIONS'
        ? 'No response body'
        : isHealthEndpoint
          ? JSON.stringify({ status: 'healthy', service: 'api-universe' }, null, 2)
          : JSON.stringify({ status: 'ok', endpoint: presetPath, method: simMethod }, null, 2);

    const respHeaders: Record<string, string> = {
      'Content-Type': isUnsupportedOnHealth ? 'application/problem+json' : 'application/json',
      'X-Request-Id': `req-${simMethod.toLowerCase()}-01`,
      ...(simMethod === 'HEAD' ? { 'Content-Length': '48', ETag: '"health-v1"' } : {}),
    };

    if (isTwoEndpointHttp) {
      const laptopWx = -1.7;
      const laptopWy = 0.6;
      const serverWx = 0.6;
      const serverWy = -1.7;
      const elbow = { x: 0.65, y: 0.65, z: 0.06 };

      const isStep1 = activeIndex === 0;
      const isStep2 = activeIndex === 1;
      const isStep3 = activeIndex === 2;
      const isStep4 = activeIndex >= 3;

      const arrivalPill = isStep4
        ? isUnsupportedOnHealth
          ? '405 Not Allowed'
          : simMethod === 'HEAD'
            ? '200 OK (0 B)'
            : isHealthEndpoint
              ? '200 OK · healthy'
              : `${methodInfo.typicalStatus}`
        : `${simMethod} ${presetPath}`;

      const nodes: IsoSceneNode[] = [
        {
          id: 'Client',
          kind: 'laptop',
          wx: laptopWx,
          wy: laptopWy,
          label: 'Browser Laptop',
          topPill: arrivalPill,
          topPillTone: isStep4 ? (isUnsupportedOnHealth ? 'warning' : 'success') : 'neutral',
          personPill: 'Client',
        },
        {
          id: 'API Server',
          kind: 'server',
          wx: serverWx,
          wy: serverWy,
          label: 'API Server',
          sublabel: isStep2 ? `Match ${simMethod} ${presetPath}` : isStep3 ? (isHealthEndpoint && !isUnsupportedOnHealth ? 'status = "healthy"' : simStatusLabel) : presetPath,
        },
      ];

      const edges: IsoSceneEdge[] = [
        {
          id: 'http-wire',
          fromId: 'Client',
          toId: 'API Server',
          fromSide: 'frontRight',
          toSide: 'bottomLeft',
          elbowWorld: elbow,
          direction: isStep4 ? 'reverse' : 'forward',
          caption: isStep1
            ? `${simMethod} ${presetPath}`
            : isStep4
              ? arrivalPill
              : undefined,
          captionTone: isStep4 ? (isUnsupportedOnHealth ? 'warning' : 'success') : 'neutral',
        },
      ];

      const activeTransfers: IsoTransferAnimation[] = isStep1
        ? [{ edgeId: 'http-wire', direction: 'forward', markerKind: 'request', label: `${simMethod} ${presetPath}` }]
        : isStep4
          ? [{ edgeId: 'http-wire', direction: 'reverse', markerKind: isUnsupportedOnHealth ? 'error' : 'response', label: arrivalPill }]
          : [];

      const insetStages = [
        { id: 'route', label: '1. Route Match', active: isStep2, detail: `${simMethod} ${presetPath}` },
        { id: 'validate', label: '2. Validate', active: isStep2, detail: methodInfo.hasBody ? 'JSON Schema' : 'Headers/Params' },
        {
          id: 'handle',
          label: '3. Handler',
          active: isStep3,
          detail: isUnsupportedOnHealth ? '405 Guard' : isHealthEndpoint ? 'status = "healthy"' : simMethod === 'HEAD' ? 'Headers only' : 'Prepare data',
        },
        { id: 'serialize', label: '4. Serialize', active: isStep4, detail: simStatusLabel },
      ];

      return {
        isoNodes: nodes,
        isoEdges: edges,
        activeNodeIds: isStep1 || isStep4 ? ['Client', 'API Server'] : ['API Server'],
        activeEdgeIds: isStep1 || isStep4 ? ['http-wire'] : [],
        completedEdgeIds: isStep2 || isStep3 ? ['http-wire'] : [],
        failedNodeIds: isUnsupportedOnHealth && (isStep3 || isStep4) ? ['API Server'] : [],
        transfers: activeTransfers,
        cameraPoints: [
          { x: laptopWx, y: laptopWy, z: 0.5 },
          { x: serverWx, y: serverWy, z: 0.5 },
          elbow,
        ] as WorldPoint[],
        cameraBoundsNodes: nodes,
        serverInset: {
          title: 'Inside API Server',
          stages: insetStages,
        },
        inspectorData: {
          requestLine: `${simMethod} ${presetPath} HTTP/1.1`,
          reqHeaders,
          reqBody: methodInfo.hasBody ? '{ "sample": true }' : 'None (bodyless request)',
          statusLine: simStatusLabel,
          respHeaders,
          respBody: simResponseBody,
        },
      };
    }

    // Multi-actor / Protocol-specific scenes: pre-compute collision-free layout across all actors
    const allActors: string[] = [];
    const maxSublabelByActor = new Map<string, string>();
    for (const s of steps) {
      if (!allActors.includes(s.actor)) allActors.push(s.actor);
      if (!allActors.includes(s.target)) allActors.push(s.target);
      if (s.operation) {
        const prev = maxSublabelByActor.get(s.target) ?? '';
        if (s.operation.length > prev.length) maxSublabelByActor.set(s.target, s.operation);
      }
    }

    const laidOutAllNodes: IsoSceneNode[] = resolveStaggeredLayout(
      allActors.map((actor) => ({
        id: actor,
        kind: inferNodeKind(actor),
        wx: 0,
        wy: 0,
        label: actor,
        sublabel: maxSublabelByActor.get(actor),
      })),
      34
    );
    const layoutMap = new Map(laidOutAllNodes.map((n) => [n.id, n]));

    const actorOrder: string[] = [];
    const edgeList: IsoSceneEdge[] = [];
    const doneEdges: string[] = [];

    for (let i = 0; i <= activeIndex; i++) {
      const s = steps[i];
      if (!s) continue;
      if (!actorOrder.includes(s.actor)) actorOrder.push(s.actor);
      if (!actorOrder.includes(s.target)) actorOrder.push(s.target);
      const eid = `${s.actor}__${s.target}`;
      const stepIsResp = s.stateSurface === 'success' || s.operation?.includes('RESPONSE') || s.operation?.includes('RETURN');
      const existingIdx = edgeList.findIndex((e) => e.id === eid);
      if (existingIdx === -1) {
        edgeList.push({
          id: eid,
          fromId: s.actor,
          toId: s.target,
          fromSide: 'frontRight',
          toSide: 'bottomLeft',
          direction: stepIsResp ? 'reverse' : 'forward',
          protocol: s.operation,
          caption: i === activeIndex ? (s.inputPayload ?? s.operation ?? '').slice(0, 28) : undefined,
          captionTone: i === activeIndex ? (s.stateSurface === 'warning' ? 'warning' : stepIsResp ? 'success' : 'neutral') : 'neutral',
        });
      } else if (i === activeIndex) {
        edgeList[existingIdx] = {
          ...edgeList[existingIdx],
          direction: stepIsResp ? 'reverse' : 'forward',
          caption: (s.inputPayload ?? s.operation ?? '').slice(0, 28),
          captionTone: s.stateSurface === 'warning' ? 'warning' : stepIsResp ? 'success' : 'neutral',
        };
      }
      if (i < activeIndex) doneEdges.push(eid);
    }

    const nodes: IsoSceneNode[] = actorOrder.map((actor) => {
      const pos = layoutMap.get(actor);
      return {
        id: actor,
        kind: inferNodeKind(actor),
        wx: pos?.wx ?? 0,
        wy: pos?.wy ?? 0,
        label: actor,
        sublabel: actor === currentStep?.target ? currentStep.operation : undefined,
      };
    });

    const currEid = currentStep ? `${currentStep.actor}__${currentStep.target}` : '';
    const isResp = currentStep?.stateSurface === 'success' || currentStep?.operation?.includes('RESPONSE') || currentStep?.operation?.includes('RETURN');
    const tr: IsoTransferAnimation[] = currentStep
      ? [
          {
            edgeId: currEid,
            direction: isResp ? 'reverse' : 'forward',
            markerKind: currentStep.stateSurface === 'warning' ? 'error' : isResp ? 'response' : 'request',
            label: (currentStep.inputPayload ?? currentStep.operation ?? '').slice(0, 26),
          },
        ]
      : [];

    return {
      isoNodes: nodes,
      isoEdges: edgeList,
      activeNodeIds: currentStep ? [currentStep.actor, currentStep.target] : [],
      activeEdgeIds: currEid ? [currEid] : [],
      completedEdgeIds: doneEdges,
      failedNodeIds: currentStep?.stateSurface === 'warning' ? [currentStep.target] : [],
      transfers: tr,
      cameraPoints: laidOutAllNodes.map((n) => ({ x: n.wx, y: n.wy, z: 0.5 })),
      cameraBoundsNodes: laidOutAllNodes,
      serverInset: undefined,
      inspectorData: {
        requestLine: currentStep?.inputPayload ?? `${simMethod} ${presetPath}`,
        reqHeaders,
        reqBody: currentStep?.inputPayload ?? 'N/A',
        statusLine: currentStep?.outputPayload ?? 'In progress',
        respHeaders,
        respBody: currentStep?.outputPayload ?? 'Pending',
      },
    };
  }, [steps, activeIndex, currentStep, simMethod, presetPath, isTwoEndpointHttp, isHealthEndpoint, isUnsupportedOnHealth, methodInfo]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (document.getElementById('platform-directory')) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPlaying(false);
      setActiveIndex((i) => Math.min(steps.length - 1, i + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPlaying(false);
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
      e.preventDefault();
      setPlaying((p) => !p);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      setReplayPulse((n) => n + 1);
    }
  };

  const metricsEntries = Object.entries(currentStep?.metrics ?? { Step: `${activeIndex + 1}/${steps.length}` });
  const isFinalStep = activeIndex >= steps.length - 1;

  return (
    <section
      aria-label={`Interactive isometric diagram: ${title}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="paper-card"
      style={{
        padding: '16px',
        position: fullscreen ? 'fixed' : 'relative',
        inset: fullscreen ? '12px' : undefined,
        zIndex: fullscreen ? 80 : 1,
        overflow: 'auto',
      }}
    >
      {/* Top Bar: Scenario Context + Timing Badges + Secondary Tools */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>{diagramType}</span>
          {metricsEntries.map(([k, v]) => (
            <span key={k} className="badge" style={{ background: 'var(--color-surface-neutral)' }}>
              {k}: <strong style={{ marginLeft: '4px' }}>{k === 'Method' && supportsMethodSwitch ? simMethod : v}</strong>
            </span>
          ))}
          {liveResult && (
            <span className="badge" style={{ background: !liveResult.error && liveResult.status >= 200 && liveResult.status < 400 ? 'var(--color-surface-success)' : 'var(--color-surface-warning)' }}>
              Measured: <strong style={{ marginLeft: '4px' }}>{liveResult.status} · {liveResult.durationMs} ms · {liveResult.sizeBytes} B</strong>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          {supportsMethodSwitch && (
            <label style={{ fontSize: 'var(--text-caption)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              Method:
              <select
                aria-label="Simulated HTTP Method"
                value={simMethod}
                onChange={(e) => {
                  setPlaying(false);
                  setSimMethod(e.target.value);
                  setActiveIndex(0);
                  setReplayPulse((n) => n + 1);
                }}
                className="field-input"
                style={{ width: 'auto', minHeight: '34px', padding: '4px 8px' }}
              >
                {Object.keys(METHOD_BEHAVIOR).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          )}

          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setLocalReducedMotion((r) => !r)}>
            {reduced ? 'Motion: Off' : 'Motion: On'}
          </button>
          <button type="button" aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <Link href="/2.5d-world" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }}>
            <Box size={14} /> Architecture Layers
          </Link>
        </div>
      </div>

      {/* Main 2/3 Stage + 1/3 Guide Split */}
      <div className="viz-player-grid">
        <IsometricScene
          nodes={isoNodes}
          edges={isoEdges}
          activeNodeIds={activeNodeIds}
          activeEdgeIds={activeEdgeIds}
          completedEdgeIds={completedEdgeIds}
          failedNodeIds={failedNodeIds}
          transfers={transfers}
          cameraPoints={cameraPoints}
          cameraBoundsNodes={cameraBoundsNodes}
          serverInset={serverInset}
          reducedMotion={reduced}
          replayKey={replayPulse}
          durationMs={Math.round(1050 / speed)}
          onSelectNode={(n) => setInspectedNode(n.id)}
        />

        {/* Right Contextual Step Explanation Panel */}
        <div
          aria-live="polite"
          className="paper-panel"
          style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span className="badge" style={{ background: 'var(--color-surface-neutral)' }}>
              STEP {activeIndex + 1} / {steps.length}
            </span>
            <span className="badge" style={{ background: SURFACE_BG[currentStep.stateSurface] }}>
              {currentStep.operation ?? 'OPERATION'}
            </span>
          </div>

          <h3 className="editorial-heading" style={{ margin: 0, fontSize: '1.28rem' }}>
            {supportsMethodSwitch && activeIndex === 0 && currentStep.id === 'http-1' ? `Construct ${simMethod} ${presetPath}` : currentStep.label}
          </h3>
          <p style={{ margin: 0, fontSize: 'var(--text-label)', lineHeight: 1.55 }}>
            {supportsMethodSwitch && activeIndex === 0 && currentStep.id === 'http-1'
              ? `Client prepares ${simMethod} ${presetPath}${methodInfo.hasBody ? ' with Content-Type: application/json and a JSON body.' : ' with Accept: application/json and no request body.'}`
              : supportsMethodSwitch && currentStep.id?.startsWith('http-') && isUnsupportedOnHealth && activeIndex >= 2
                ? `${presetPath} only accepts GET/HEAD; ${simMethod} returns 405 Method Not Allowed (simulated).`
                : supportsMethodSwitch && currentStep.id?.startsWith('http-') && simMethod === 'HEAD' && activeIndex === 3
                  ? 'API Server returns 200 OK with Content-Length and ETag headers and no response body.'
                  : currentStep.detail}
          </p>

          {currentStep.whyItMatters && (
            <div style={{ padding: '8px 10px', background: 'var(--color-surface-supporting)', border: '1px solid var(--color-border-default)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-caption)' }}>
              <strong>WHY IT MATTERS:</strong> {currentStep.whyItMatters}
            </div>
          )}

          {currentStep.stateChanges && currentStep.stateChanges.length > 0 && (
            <div style={{ fontSize: 'var(--text-caption)' }}>
              <strong>WHAT CHANGED:</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                {currentStep.stateChanges.map((chg, idx) => <li key={idx}>{chg}</li>)}
              </ul>
            </div>
          )}

          {/* Primary Navigation in One Predictable Place */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={activeIndex === 0}
              onClick={() => { setPlaying(false); setActiveIndex((i) => Math.max(0, i - 1)); }}
            >
              <SkipBack size={15} /> Back
            </button>

            {!isFinalStep ? (
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => { setPlaying(false); setActiveIndex((i) => Math.min(steps.length - 1, i + 1)); }}
              >
                <span>Next: {nextStep?.label}</span>
                <SkipForward size={15} />
              </button>
            ) : onRunLiveRequest && !liveResult ? (
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                disabled={liveLoading}
                onClick={() => onRunLiveRequest()}
              >
                <Play size={15} />
                <span>{liveLoading ? 'Running live request...' : 'Run live request'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => { setPlaying(false); setActiveIndex(0); setReplayPulse((n) => n + 1); }}
              >
                <RotateCcw size={15} />
                <span>Replay exchange</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transport & Timeline Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--color-border-subtle)' }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={() => { setPlaying(false); setActiveIndex(0); setReplayPulse((n) => n + 1); }} aria-label="Restart">
            <RotateCcw size={14} /> Restart
          </button>
          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
            <span>{playing ? 'Pause' : 'Play All'}</span>
          </button>
          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={() => setReplayPulse((n) => n + 1)}>
            Replay Step
          </button>
          <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="field-input" style={{ width: 'auto', minHeight: '34px', padding: '4px 8px' }}>
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', flex: 1 }}>
          {steps.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              title={s.label}
              aria-label={`Step ${idx + 1}: ${s.label}`}
              aria-current={idx === activeIndex ? 'step' : undefined}
              onClick={() => { setPlaying(false); setActiveIndex(idx); }}
              className="btn-secondary"
              style={{
                minHeight: '32px',
                padding: '2px 10px',
                fontSize: 'var(--text-caption)',
                whiteSpace: 'nowrap',
                background: idx === activeIndex ? 'var(--color-surface-positive)' : idx < activeIndex ? 'var(--color-surface-success)' : undefined,
                fontWeight: idx === activeIndex ? 700 : 400,
              }}
            >
              {idx + 1}. {shortTimelineLabel(s.label, idx)}
            </button>
          ))}
        </div>
      </div>

      {/* Request / Response & Component Inspector */}
      <details open={Boolean(inspectedNode)} style={{ marginTop: '10px', fontSize: 'var(--text-caption)' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
          {inspectedNode ? `Inspector: ${inspectedNode} (${simMethod})` : 'Request & Response Headers / Body Inspector'}
        </summary>
        <div className="paper-panel" style={{ marginTop: '8px', padding: '10px 12px', background: 'var(--color-surface-code)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
          <div>
            <strong>Request ({inspectorData.requestLine})</strong>
            <pre style={{ margin: '4px 0 0', overflowX: 'auto' }}>{JSON.stringify(inspectorData.reqHeaders, null, 2)}</pre>
            <div style={{ marginTop: '4px', color: 'var(--color-text-secondary)' }}>Body: {inspectorData.reqBody}</div>
          </div>
          <div>
            <strong>Response ({inspectorData.statusLine})</strong>
            <pre style={{ margin: '4px 0 0', overflowX: 'auto' }}>{JSON.stringify(inspectorData.respHeaders, null, 2)}</pre>
            <pre style={{ margin: '4px 0 0', overflowX: 'auto' }}>{inspectorData.respBody}</pre>
          </div>
        </div>
      </details>

      <details style={{ marginTop: '8px', fontSize: 'var(--text-caption)' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Accessible Step-by-Step Text Alternative (Keyboard: ← / → step · R replay · Space play/pause)</summary>
        <ol style={{ marginTop: '6px', paddingLeft: '20px' }}>
          {steps.map((s) => (
            <li key={s.stepNumber}>
              <strong>{s.actor} → {s.target} ({s.label}):</strong> {s.detail}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
