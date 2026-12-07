'use client';

import React, { useMemo, useState } from 'react';

interface ArchNode {
  id: string;
  type: string;
  x: number;
  y: number;
}

interface ArchEdge {
  id: string;
  from: string;
  to: string;
}

const NODE_PALETTE = [
  'Web Client', 'DNS', 'CDN', 'Load Balancer', 'API Gateway', 'Auth Service',
  'REST Service', 'GraphQL Service', 'gRPC Service', 'WebSocket Server',
  'Redis', 'PostgreSQL', 'MongoDB', 'Message Queue', 'Kafka', 'Worker',
  'Object Storage', 'Monitoring Service',
];

const INITIAL_NODES: ArchNode[] = [
  { id: 'n1', type: 'Web Client', x: 40, y: 120 },
  { id: 'n2', type: 'API Gateway', x: 240, y: 120 },
  { id: 'n3', type: 'REST Service', x: 450, y: 120 },
  { id: 'n4', type: 'Redis', x: 660, y: 40 },
  { id: 'n5', type: 'PostgreSQL', x: 660, y: 200 },
];

const INITIAL_EDGES: ArchEdge[] = [
  { id: 'e1', from: 'n1', to: 'n2' },
  { id: 'e2', from: 'n2', to: 'n3' },
  { id: 'e3', from: 'n3', to: 'n4' },
  { id: 'e4', from: 'n3', to: 'n5' },
];

export default function ArchitectureBuilderPage() {
  const [nodes, setNodes] = useState<ArchNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<ArchEdge[]>(INITIAL_EDGES);
  const [connectFrom, setConnectFrom] = useState<string>('n1');
  const [connectTo, setConnectTo] = useState<string>('n2');
  const [addType, setAddType] = useState<string>('Load Balancer');
  const [rps, setRps] = useState(500);
  const [cacheHitRate, setCacheHitRate] = useState(70);
  const [replicas, setReplicas] = useState(3);
  const [savedNotice, setSavedNotice] = useState('');

  const addNode = () => {
    const id = `n${Date.now().toString().slice(-4)}`;
    const x = 60 + ((nodes.length * 140) % 620);
    const y = 40 + ((nodes.length * 70) % 210);
    setNodes((prev) => [...prev, { id, type: addType, x, y }]);
  };

  const removeNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
  };

  const addEdge = () => {
    if (connectFrom === connectTo) return;
    if (edges.some((e) => e.from === connectFrom && e.to === connectTo)) return;
    setEdges((prev) => [...prev, { id: `e${Date.now().toString().slice(-4)}`, from: connectFrom, to: connectTo }]);
  };

  const removeEdge = (id: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== id));
  };

  // Path-aware deterministic simulation
  const sim = useMemo(() => {
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const connectedTypes = new Set<string>();
    for (const e of edges) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (a && b) {
        connectedTypes.add(a.type);
        connectedTypes.add(b.type);
      }
    }
    const wiredCache = connectedTypes.has('Redis') || connectedTypes.has('CDN');
    const wiredLb = connectedTypes.has('Load Balancer') || connectedTypes.has('API Gateway');
    const wiredDb = connectedTypes.has('PostgreSQL') || connectedTypes.has('MongoDB');
    const effectiveHit = wiredCache ? cacheHitRate / 100 : 0;
    const dbRps = wiredDb ? Math.round(rps * (1 - effectiveHit)) : 0;
    const capacity = (wiredLb ? replicas : 1) * 250;
    const utilization = Math.min(100, Math.round((rps / Math.max(1, capacity)) * 100));
    const p95Ms = Math.round((10 + (1 - effectiveHit) * 28 + (utilization > 80 ? (utilization - 80) * 5 : 0)) * 1.35);
    const bottleneck = !wiredDb
      ? 'No Database wired into request graph'
      : utilization > 85
        ? 'Compute Saturation — wire Load Balancer + increase replicas'
        : dbRps > 400
          ? 'High DB Read Load — wire Redis/CDN edge'
          : 'Balanced Topology';
    return { wiredCache, wiredLb, dbRps, capacity, utilization, p95Ms, bottleneck };
  }, [nodes, edges, rps, cacheHitRate, replicas]);

  const saveLocal = () => {
    window.localStorage.setItem('api-universe-arch-design', JSON.stringify({ nodes, edges }));
    setSavedNotice('Architecture saved to localStorage.');
  };

  const restoreLocal = () => {
    const raw = window.localStorage.getItem('api-universe-arch-design');
    if (raw) {
      const parsed = JSON.parse(raw) as { nodes: ArchNode[]; edges: ArchEdge[] };
      setNodes(parsed.nodes);
      setEdges(parsed.edges);
      setSavedNotice('Restored saved architecture.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Build a topology <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>· Architecture Builder</span>
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Place infrastructure nodes, wire directed connections, and run a topology-aware deterministic traffic simulation.
        </p>
      </header>

      {/* Controls: Add Node, Wire Connection, Save/Restore */}
      <section className="paper-card" style={{ padding: '14px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <select aria-label="Component type" className="field-input" style={{ width: 'auto' }} value={addType} onChange={(e) => setAddType(e.target.value)}>
          {NODE_PALETTE.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button type="button" className="btn-primary" onClick={addNode}>+ Place Node</button>

        <span style={{ borderLeft: '1px solid var(--color-border-default)', height: '24px' }} />

        <select aria-label="From node" className="field-input" style={{ width: 'auto' }} value={connectFrom} onChange={(e) => setConnectFrom(e.target.value)}>
          {nodes.map((n) => <option key={n.id} value={n.id}>{n.id}: {n.type}</option>)}
        </select>
        <span>→</span>
        <select aria-label="To node" className="field-input" style={{ width: 'auto' }} value={connectTo} onChange={(e) => setConnectTo(e.target.value)}>
          {nodes.map((n) => <option key={n.id} value={n.id}>{n.id}: {n.type}</option>)}
        </select>
        <button type="button" className="btn-secondary" onClick={addEdge}>Wire Connection</button>

        <button type="button" className="btn-secondary" onClick={saveLocal}>Save</button>
        <button type="button" className="btn-secondary" onClick={restoreLocal}>Restore</button>
        {savedNotice && <span className="badge" style={{ background: 'var(--color-surface-positive)' }}>{savedNotice}</span>}
      </section>

      {/* Spatial SVG + Node Canvas */}
      <section className="paper-card" style={{ padding: '16px', overflowX: 'auto' }}>
        <svg viewBox="0 0 860 300" style={{ width: '100%', minWidth: '640px', height: '300px', background: 'var(--color-background-primary)', border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-md)' }}>
          {edges.map((e) => {
            const a = nodes.find((n) => n.id === e.from);
            const b = nodes.find((n) => n.id === e.to);
            if (!a || !b) return null;
            return (
              <line
                key={e.id}
                x1={a.x + 70}
                y1={a.y + 24}
                x2={b.x + 70}
                y2={b.y + 24}
                stroke="#2F8A43"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            );
          })}
          {nodes.map((n) => (
            <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
              <rect width="140" height="48" rx="6" fill="#F8F0E6" stroke="#1D1B18" strokeWidth="1.5" />
              <text x="10" y="20" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#6F6961">{n.id}</text>
              <text x="10" y="36" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#1D1B18">{n.type}</text>
            </g>
          ))}
        </svg>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
          {nodes.map((n) => (
            <button key={n.id} type="button" className="badge" style={{ cursor: 'pointer', background: 'var(--color-surface-neutral)' }} onClick={() => removeNode(n.id)}>
              {n.id}: {n.type} ×
            </button>
          ))}
          {edges.map((e) => (
            <button key={e.id} type="button" className="badge" style={{ cursor: 'pointer', background: 'var(--color-surface-positive)' }} onClick={() => removeEdge(e.id)}>
              {e.from}→{e.to} ×
            </button>
          ))}
        </div>
      </section>

      {/* Simulation Controls & Output */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <strong className="editorial-heading" style={{ fontSize: '1.2rem' }}>Traffic Parameters</strong>
          <label style={{ fontSize: 'var(--text-caption)' }}>Traffic (RPS): {rps}<input type="range" min={50} max={2000} step={50} value={rps} onChange={(e) => setRps(Number(e.target.value))} style={{ width: '100%' }} /></label>
          <label style={{ fontSize: 'var(--text-caption)' }}>Cache Hit Rate: {cacheHitRate}%<input type="range" min={0} max={95} step={5} value={cacheHitRate} onChange={(e) => setCacheHitRate(Number(e.target.value))} style={{ width: '100%' }} /></label>
          <label style={{ fontSize: 'var(--text-caption)' }}>Replicas: {replicas}<input type="range" min={1} max={10} value={replicas} onChange={(e) => setReplicas(Number(e.target.value))} style={{ width: '100%' }} /></label>
        </div>

        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-database)' }}>
          <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.2rem' }}>Simulated Results (Topology-Aware)</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--text-label)' }}>
            <li><strong>Wired Cache Path:</strong> {sim.wiredCache ? 'Active' : 'Not wired (0% cache relief)'}</li>
            <li><strong>DB Read Load:</strong> {sim.dbRps} RPS</li>
            <li><strong>Cluster Capacity:</strong> {sim.capacity} RPS ({sim.utilization}% utilized)</li>
            <li><strong>Simulated P95 Latency:</strong> {sim.p95Ms} ms</li>
            <li><strong>Bottleneck:</strong> {sim.bottleneck}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
