'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Box, Maximize2, Minimize2, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { DiagramStep, DiagramType } from '@api-universe/curriculum';
import { useLearner } from './LearnerProvider';
import { IsometricScene, type IsoSceneEdge, type IsoSceneNode, type IsoTransferAnimation } from './isometric/IsometricScene';
import type { IsometricNodeKind } from './isometric/IsometricIcons';

interface VisualizationEngineProps {
  title: string;
  moduleSlug?: string;
  diagramType: DiagramType;
  steps: DiagramStep[];
  defaultMethod?: string;
}

const SURFACE_BG: Record<DiagramStep['stateSurface'], string> = {
  positive: 'var(--color-surface-positive)',
  warning: 'var(--color-surface-warning)',
  database: 'var(--color-surface-database)',
  processing: 'var(--color-surface-processing)',
  neutral: 'var(--color-surface-neutral)',
  success: 'var(--color-surface-success)',
};

const METHOD_BEHAVIOR: Record<string, { idempotent: string; safe: string; dbAction: string; typicalStatus: string }> = {
  GET: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'Read / Cache Lookup (No mutation)', typicalStatus: '200 OK / 304 Not Modified' },
  POST: { idempotent: 'No (use Idempotency-Key)', safe: 'No (Mutates)', dbAction: 'Create resource / Process action', typicalStatus: '201 Created / 202 Accepted' },
  PUT: { idempotent: 'Yes', safe: 'No (Replaces)', dbAction: 'Full replacement at target URI', typicalStatus: '200 OK / 201 Created' },
  PATCH: { idempotent: 'With If-Match ETag', safe: 'No (Partial Update)', dbAction: 'Partial field update + ETag bump', typicalStatus: '200 OK / 412 Precondition Failed' },
  DELETE: { idempotent: 'Yes', safe: 'No (Deletes)', dbAction: 'Delete / Soft-delete resource', typicalStatus: '204 No Content' },
  HEAD: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'Headers/ETag check (Empty body)', typicalStatus: '200 OK (0 B body)' },
  OPTIONS: { idempotent: 'Yes', safe: 'Yes (Read-Only)', dbAction: 'CORS Preflight / Allow inquiry', typicalStatus: '204 No Content' },
};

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

export function VisualizationEngine({ title, moduleSlug, diagramType, steps, defaultMethod = 'GET' }: VisualizationEngineProps) {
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
  const currentStep = steps[activeIndex] ?? steps[0];
  const nextStep = steps[activeIndex + 1];
  const methodInfo = METHOD_BEHAVIOR[simMethod] ?? METHOD_BEHAVIOR.GET;

  useEffect(() => {
    setActiveIndex(0);
    setPlaying(false);
    setReplayPulse((n) => n + 1);
  }, [diagramType, title]);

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

  // Progressive isometric nodes & edges up to activeIndex
  const { isoNodes, isoEdges, activeEdgeId, completedEdgeIds, transfers } = useMemo(() => {
    const actorOrder: string[] = [];
    const edgeList: IsoSceneEdge[] = [];
    const edgeSet = new Set<string>();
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
        edgeSet.add(eid);
        edgeList.push({
          id: eid,
          fromId: s.actor,
          toId: s.target,
          fromSide: 'frontRight',
          toSide: 'bottomLeft',
          direction: stepIsResp ? 'reverse' : 'forward',
          protocol: s.operation,
          caption: i === activeIndex ? (s.inputPayload ?? `${simMethod}`).slice(0, 28) : undefined,
          captionTone: i === activeIndex ? (s.stateSurface === 'warning' ? 'warning' : stepIsResp ? 'success' : 'neutral') : 'neutral',
        });
      } else if (i === activeIndex) {
        edgeList[existingIdx] = {
          ...edgeList[existingIdx],
          direction: stepIsResp ? 'reverse' : 'forward',
          caption: (s.inputPayload ?? `${simMethod}`).slice(0, 28),
          captionTone: s.stateSurface === 'warning' ? 'warning' : stepIsResp ? 'success' : 'neutral',
        };
      }
      if (i < activeIndex) doneEdges.push(eid);
    }

    const ANCHORS_4: Array<[number, number]> = [
      [-2.6, 1.2],
      [-0.4, -1.7],
      [1.0, 1.2],
      [3.3, -1.4],
      [4.4, 1.2],
    ];
    const nodes: IsoSceneNode[] = actorOrder.map((actor, idx) => {
      const [wx, wy] = ANCHORS_4[idx] ?? [Number((idx * 2.2 - 2.6).toFixed(2)), idx % 2 === 0 ? 1.2 : -1.5];
      return {
        id: actor,
        kind: inferNodeKind(actor),
        wx,
        wy,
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
            label: (currentStep.inputPayload ?? `${simMethod}`).slice(0, 26),
          },
        ]
      : [];

    return { isoNodes: nodes, isoEdges: edgeList, activeEdgeId: currEid, completedEdgeIds: doneEdges, transfers: tr };
  }, [steps, activeIndex, currentStep, simMethod]);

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

  const metricsEntries = Object.entries(currentStep?.metrics ?? { Step: `${activeIndex + 1}/${steps.length}`, Method: simMethod });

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
      {/* Top Toolbar & Metrics Strip */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>{diagramType}</span>
          {metricsEntries.map(([k, v]) => (
            <span key={k} className="badge" style={{ background: 'var(--color-surface-success)' }}>
              {k}: <strong style={{ marginLeft: '4px' }}>{v}</strong>
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <label style={{ fontSize: 'var(--text-caption)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            Method:
            <select
              aria-label="Simulated HTTP Method"
              value={simMethod}
              onChange={(e) => { setPlaying(false); setSimMethod(e.target.value); }}
              className="field-input"
              style={{ width: 'auto', minHeight: '34px', padding: '4px 8px' }}
            >
              {Object.keys(METHOD_BEHAVIOR).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>

          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setReplayPulse((n) => n + 1)}>
            Replay Step
          </button>
          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setLocalReducedMotion((r) => !r)}>
            {reduced ? 'Motion: Off' : 'Motion: On'}
          </button>
          <button type="button" aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <Link href="/2.5d-world" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }}>
            <Box size={14} /> Explore 2.5D Architecture
          </Link>
        </div>
      </div>

      {/* Main Split: Isometric 2.5D SVG Scene + Step Explanation Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '14px', alignItems: 'start' }}>
        <IsometricScene
          nodes={isoNodes}
          edges={isoEdges}
          activeNodeIds={currentStep ? [currentStep.actor, currentStep.target] : []}
          activeEdgeIds={activeEdgeId ? [activeEdgeId] : []}
          completedEdgeIds={completedEdgeIds}
          failedNodeIds={currentStep?.stateSurface === 'warning' ? [currentStep.target] : []}
          transfers={transfers}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge" style={{ background: 'var(--color-surface-neutral)' }}>
              STEP {activeIndex + 1} / {steps.length}
            </span>
            <span className="badge" style={{ background: SURFACE_BG[currentStep.stateSurface] }}>
              {currentStep.operation ?? 'OPERATION'}
            </span>
          </div>

          <h3 className="editorial-heading" style={{ margin: 0, fontSize: '1.3rem' }}>
            {currentStep.label}
          </h3>
          <p style={{ margin: 0, fontSize: 'var(--text-label)' }}>{currentStep.detail}</p>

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

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={activeIndex === 0}
              onClick={() => { setPlaying(false); setActiveIndex((i) => Math.max(0, i - 1)); }}
            >
              <SkipBack size={15} /> Back
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{ flex: 1 }}
              disabled={activeIndex >= steps.length - 1}
              onClick={() => { setPlaying(false); setActiveIndex((i) => Math.min(steps.length - 1, i + 1)); }}
            >
              <span>{nextStep ? `Next: ${nextStep.label}` : 'Final Step Reached'}</span>
              <SkipForward size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Timeline & Playback Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--color-border-subtle)' }}>
        <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={() => { setPlaying(false); setActiveIndex(0); }} aria-label="Restart">
          <RotateCcw size={14} /> Restart
        </button>
        <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={14} /> : <Play size={14} />}
          <span>{playing ? 'Pause' : 'Play All'}</span>
        </button>
        <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="field-input" style={{ width: 'auto', minHeight: '34px', padding: '4px 8px' }}>
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={1.5}>1.5x</option>
          <option value={2}>2x</option>
        </select>

        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', flex: 1 }}>
          {steps.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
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
              {idx + 1}. {s.label.replace(/^\d+\.\s*/, '')}
            </button>
          ))}
        </div>
      </div>

      {inspectedNode && (
        <div className="paper-panel" style={{ marginTop: '10px', padding: '10px 12px', background: 'var(--color-surface-database)', fontSize: 'var(--text-caption)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Component Inspector: {inspectedNode}</strong>
            <button type="button" className="btn-secondary" style={{ minHeight: '28px', padding: '2px 8px' }} onClick={() => setInspectedNode(null)}>Close</button>
          </div>
          <p style={{ margin: '6px 0 0' }}>
            Participates in {steps.filter((s) => s.actor === inspectedNode || s.target === inspectedNode).length} step(s) in this scenario.
            Current HTTP Method semantics: <strong>{simMethod}</strong> — Safe: {methodInfo.safe}, Idempotent: {methodInfo.idempotent}, DB Effect: {methodInfo.dbAction}.
          </p>
        </div>
      )}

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
