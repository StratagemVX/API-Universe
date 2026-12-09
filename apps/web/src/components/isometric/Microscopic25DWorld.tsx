'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, SkipBack, SkipForward } from 'lucide-react';
import { IsometricScene, type IsoSceneEdge, type IsoSceneNode, type IsoTransferAnimation } from './IsometricScene';
import { resolveExistingCollisions } from './DiagramLayoutEngine';

interface LayerDefinition {
  layer: number;
  parentLayer: number | null;
  name: string;
  description: string;
  purpose: string;
  code: string;
  failures: string;
  docsHref: string;
  exerciseHref: string;
  nodes: IsoSceneNode[];
  edges: IsoSceneEdge[];
  activeNodeIds: string[];
  activeEdgeIds: string[];
  transfers: IsoTransferAnimation[];
}

const LAYERS: LayerDefinition[] = [
  {
    layer: 1, parentLayer: null,
    name: 'Internet Infrastructure & DNS',
    description: 'User devices resolve hostnames via DNS and route packets across autonomous routers to the edge.',
    purpose: 'Turns human URLs into reachable IP:Port endpoints.',
    code: 'DNS A? api.shop.example -> 203.0.113.7:443',
    failures: 'DNS NXDOMAIN, Packet loss, BGP flap',
    docsHref: '/modules/how-the-internet-works', exerciseHref: '/modules/ip-addresses-ports-dns-urls',
    nodes: [
      { id: 'l1-laptop', kind: 'laptop', wx: -2.8, wy: 1.2, label: 'User Laptop', sublabel: 'https://shop.example' },
      { id: 'l1-dns', kind: 'dns', wx: -0.3, wy: -1.8, label: 'DNS Resolver', sublabel: '203.0.113.7' },
      { id: 'l1-router', kind: 'router', wx: 1.5, wy: 1.2, label: 'Edge Router', sublabel: 'TCP/QUIC' },
    ],
    edges: [
      { id: 'l1-e1', fromId: 'l1-laptop', toId: 'l1-dns' },
      { id: 'l1-e2', fromId: 'l1-laptop', toId: 'l1-router' },
    ],
    activeNodeIds: ['l1-laptop', 'l1-dns'],
    activeEdgeIds: ['l1-e1'],
    transfers: [{ edgeId: 'l1-e1', direction: 'reverse', markerKind: 'response', label: '203.0.113.7 (TTL 300s)' }],
  },
  {
    layer: 2, parentLayer: 1,
    name: 'Complete API Architecture',
    description: 'Requests cross the API Gateway and Load Balancer into backend services, Redis cache, and the database.',
    purpose: 'Balances load, enforces rate limits, and separates stateless compute from durable storage.',
    code: 'Client -> API Gateway -> App Server -> Cache / DB',
    failures: '429 Too Many Requests, 502 Bad Gateway, 503 Unavailable',
    docsHref: '/modules/api-gateways-request-routing', exerciseHref: '/modules/rate-limiting-quotas-throttling',
    nodes: [
      { id: 'l2-client', kind: 'laptop', wx: -3.0, wy: 1.3, label: 'Client', sublabel: 'HTTPS/2' },
      { id: 'l2-gw', kind: 'gateway', wx: -0.8, wy: -1.4, label: 'API Gateway', sublabel: 'Auth + Quota' },
      { id: 'l2-srv', kind: 'server', wx: 1.0, wy: 1.3, label: 'Backend Service', sublabel: ':4000', utilizationPct: 42, utilizationLabel: 'CPU' },
      { id: 'l2-db', kind: 'database', wx: 3.3, wy: -1.3, label: 'Database', sublabel: 'SQLite/PG' },
    ],
    edges: [
      { id: 'l2-e1', fromId: 'l2-client', toId: 'l2-gw' },
      { id: 'l2-e2', fromId: 'l2-gw', toId: 'l2-srv' },
      { id: 'l2-e3', fromId: 'l2-srv', toId: 'l2-db' },
    ],
    activeNodeIds: ['l2-gw', 'l2-srv'],
    activeEdgeIds: ['l2-e2'],
    transfers: [{ edgeId: 'l2-e2', direction: 'forward', markerKind: 'request', label: 'GET /api/v1/products' }],
  },
  {
    layer: 3, parentLayer: 2,
    name: 'Service Architecture',
    description: 'Domain services (Auth, Products, Orders) coordinate via internal RPCs and an asynchronous event broker.',
    purpose: 'Isolates bounded contexts and prevents monolith coupling.',
    code: 'OrderService -> ProductService (gRPC) + Outbox -> Broker',
    failures: 'Downstream timeout, Circuit Breaker OPEN (503)',
    docsHref: '/modules/monolith-vs-microservices', exerciseHref: '/modules/microservices',
    nodes: [
      { id: 'l3-auth', kind: 'auth', wx: -2.6, wy: -1.4, label: 'Auth Service', sublabel: 'JWT / OIDC' },
      { id: 'l3-prod', kind: 'server', wx: -0.4, wy: 1.2, label: 'Product Service', sublabel: 'REST / GraphQL' },
      { id: 'l3-ord', kind: 'server', wx: 1.8, wy: -1.4, label: 'Order Service', sublabel: 'ACID + Saga' },
      { id: 'l3-mq', kind: 'queue', wx: 3.2, wy: 1.2, label: 'Event Broker', sublabel: 'Outbox Relay' },
    ],
    edges: [
      { id: 'l3-e1', fromId: 'l3-auth', toId: 'l3-prod' },
      { id: 'l3-e2', fromId: 'l3-prod', toId: 'l3-ord' },
      { id: 'l3-e3', fromId: 'l3-ord', toId: 'l3-mq' },
    ],
    activeNodeIds: ['l3-ord', 'l3-mq'],
    activeEdgeIds: ['l3-e3'],
    transfers: [{ edgeId: 'l3-e3', direction: 'forward', markerKind: 'request', label: 'OrderCreated' }],
  },
  {
    layer: 4, parentLayer: 2,
    name: 'Backend Execution Pipeline',
    description: 'Inside a service: Listener parses HTTP, Router matches path, Middleware validates schema, Controller calls Service & Repository.',
    purpose: 'Separates HTTP transport concerns from testable domain logic.',
    code: 'Listener -> Router -> Middleware(Zod) -> Controller -> Service -> Repo',
    failures: '400 Validation Failed, 415 Unsupported Media Type',
    docsHref: '/modules/controllers-services-repositories', exerciseHref: '/modules/middleware-request-pipeline',
    nodes: [
      { id: 'l4-rt', kind: 'router', wx: -2.8, wy: 0.8, label: 'Router', sublabel: '/products/:id' },
      { id: 'l4-mw', kind: 'middleware', wx: -0.8, wy: -1.2, label: 'Middleware', sublabel: 'Auth + Zod' },
      { id: 'l4-svc', kind: 'server', wx: 1.1, wy: 0.8, label: 'Controller & Service', sublabel: 'Business Rules' },
      { id: 'l4-repo', kind: 'database', wx: 3.1, wy: -1.2, label: 'Repository', sublabel: 'SQL Params' },
    ],
    edges: [
      { id: 'l4-e1', fromId: 'l4-rt', toId: 'l4-mw' },
      { id: 'l4-e2', fromId: 'l4-mw', toId: 'l4-svc' },
      { id: 'l4-e3', fromId: 'l4-svc', toId: 'l4-repo' },
    ],
    activeNodeIds: ['l4-mw', 'l4-svc'],
    activeEdgeIds: ['l4-e2'],
    transfers: [{ edgeId: 'l4-e2', direction: 'forward', markerKind: 'request', label: 'Validated DTO' }],
  },
  {
    layer: 5, parentLayer: 4,
    name: 'HTTP Message Anatomy',
    description: 'Exploded conceptual view of Method, URI, Headers (Accept, ETag, Idempotency-Key), Body, and Status Code.',
    purpose: 'Self-descriptive envelopes let caches, proxies, and clients interoperate.',
    code: 'PATCH /api/v1/products/1 | If-Match: "v1-1" -> 200 OK',
    failures: '400 Malformed JSON, 412 Precondition Failed',
    docsHref: '/modules/anatomy-of-http-requests-responses', exerciseHref: '/modules/headers-media-types-content-negotiation',
    nodes: [
      { id: 'l5-req', kind: 'laptop', wx: -2.4, wy: 0.8, label: 'Request Line + Headers', sublabel: 'Method + URI + ETag' },
      { id: 'l5-body', kind: 'middleware', wx: 0, wy: -1.2, label: 'Message Body', sublabel: 'JSON / XML / Patch' },
      { id: 'l5-res', kind: 'server', wx: 2.4, wy: 0.8, label: 'Status + Response', sublabel: '200 / 201 / 412' },
    ],
    edges: [
      { id: 'l5-e1', fromId: 'l5-req', toId: 'l5-body' },
      { id: 'l5-e2', fromId: 'l5-body', toId: 'l5-res' },
    ],
    activeNodeIds: ['l5-body', 'l5-res'],
    activeEdgeIds: ['l5-e2'],
    transfers: [{ edgeId: 'l5-e2', direction: 'forward', markerKind: 'response', label: '200 OK · ETag "v2-1"' }],
  },
  {
    layer: 6, parentLayer: 4,
    name: 'Database & Cache Operations',
    description: 'Conceptual view of Cache-Aside lookup, Connection Pool, B-Tree Index scan, and ACID Commit/Rollback.',
    purpose: 'Ensures fast reads via Redis and race-free writes via ACID transactions.',
    code: 'BEGIN IMMEDIATE; UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1; COMMIT;',
    failures: '409 Insufficient Stock (ROLLBACK), Cache Miss fallback',
    docsHref: '/modules/transactions-concurrency-integrity', exerciseHref: '/modules/http-caching-etags-conditional',
    nodes: [
      { id: 'l6-cache', kind: 'cache', wx: -2.4, wy: -1.2, label: 'Redis Cache', sublabel: 'MISS -> Fallback' },
      { id: 'l6-pool', kind: 'gateway', wx: -0.2, wy: 1.0, label: 'Connection Pool', sublabel: 'Warm Handles' },
      { id: 'l6-db', kind: 'database', wx: 2.4, wy: -1.0, label: 'ACID Engine', sublabel: 'Index + Commit' },
    ],
    edges: [
      { id: 'l6-e1', fromId: 'l6-cache', toId: 'l6-pool' },
      { id: 'l6-e2', fromId: 'l6-pool', toId: 'l6-db' },
    ],
    activeNodeIds: ['l6-pool', 'l6-db'],
    activeEdgeIds: ['l6-e2'],
    transfers: [{ edgeId: 'l6-e2', direction: 'forward', markerKind: 'request', label: 'ACID COMMIT' }],
  },
  {
    layer: 7, parentLayer: 4,
    name: 'Internal Technical Concepts',
    description: 'Conceptual runtime execution: JSON parsing, Zod validation, constant-time JWT HMAC verification, and serialization.',
    purpose: 'Protects APIs from malformed types, mass assignment, and forged tokens.',
    code: 'timingSafeEqual(Buffer.from(expected), Buffer.from(actual))',
    failures: '401 Tampered/Expired JWT, 403 Forbidden',
    docsHref: '/modules/jwt-claims-signatures-expiration', exerciseHref: '/modules/authentication-vs-authorization',
    nodes: [
      { id: 'l7-parse', kind: 'middleware', wx: -2.5, wy: 0.8, label: 'JSON Parser', sublabel: 'UTF-8 -> AST' },
      { id: 'l7-hmac', kind: 'auth', wx: 0, wy: -1.2, label: 'JWT HMAC Verify', sublabel: 'timingSafeEqual' },
      { id: 'l7-ser', kind: 'server', wx: 2.5, wy: 0.8, label: 'Response Serializer', sublabel: 'RFC 9457 / JSON' },
    ],
    edges: [
      { id: 'l7-e1', fromId: 'l7-parse', toId: 'l7-hmac' },
      { id: 'l7-e2', fromId: 'l7-hmac', toId: 'l7-ser' },
    ],
    activeNodeIds: ['l7-hmac'],
    activeEdgeIds: ['l7-e1'],
    transfers: [{ edgeId: 'l7-e1', direction: 'forward', markerKind: 'handshake', label: 'Verified Claims' }],
  },
];

export function Microscopic25DWorld() {
  const [mode, setMode] = useState<'guided' | 'explore'>('guided');
  const [activeLayer, setActiveLayer] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [replayKey, setReplayKey] = useState(0);
  const [zoomedSubsystem, setZoomedSubsystem] = useState<'server' | 'database' | null>(null);
  const [syncTitle, setSyncTitle] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.sessionStorage.getItem('api-universe-sync-state');
      if (raw) {
        const parsed = JSON.parse(raw) as { title?: string; stepIndex?: number };
        if (parsed.title) setSyncTitle(parsed.title);
      }
    } catch {
      // ignore
    }
  }, []);

  const current = LAYERS.find((l) => l.layer === activeLayer) ?? LAYERS[0];
  const filteredLayers = LAYERS.filter(
    (l) => !searchTerm.trim() || l.name.toLowerCase().includes(searchTerm.toLowerCase()) || l.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Mode & Sync Header */}
      <div className="paper-card" style={{ padding: '14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ background: mode === 'guided' ? 'var(--color-surface-positive)' : undefined, fontWeight: mode === 'guided' ? 700 : 500 }}
            onClick={() => setMode('guided')}
          >
            Guided Mode
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ background: mode === 'explore' ? 'var(--color-surface-processing)' : undefined, fontWeight: mode === 'explore' ? 700 : 500 }}
            onClick={() => setMode('explore')}
          >
            Explore Mode (Semantic Zoom)
          </button>
          <button type="button" className="btn-secondary" onClick={() => setReplayKey((k) => k + 1)}>
            Replay Layer
          </button>
        </div>

        {syncTitle && (
          <span className="badge" style={{ background: 'var(--color-surface-database)' }}>
            Lesson Context: {syncTitle.slice(0, 34)}
          </span>
        )}
      </div>

      {/* Layer Selector & Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        <input
          aria-label="Search 2.5D architectural layers"
          type="search"
          className="field-input"
          style={{ maxWidth: '220px', minHeight: '36px' }}
          placeholder="Search layer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {filteredLayers.map((l) => (
          <button
            key={l.layer}
            type="button"
            className="btn-secondary"
            style={{
              minHeight: '36px',
              padding: '4px 10px',
              background: activeLayer === l.layer ? 'var(--color-surface-positive)' : undefined,
              fontWeight: activeLayer === l.layer ? 700 : 500,
            }}
            onClick={() => setActiveLayer(l.layer)}
          >
            L{l.layer}: {l.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Spacious 2.5D Isometric Canvas + Contextual Inspector */}
      <div className="viz-player-grid">
        <IsometricScene
          nodes={resolveExistingCollisions(current.nodes, 36)}
          edges={current.edges.map((e) => ({ fromSide: 'frontRight' as const, toSide: 'bottomLeft' as const, ...e }))}
          activeNodeIds={current.activeNodeIds}
          activeEdgeIds={current.activeEdgeIds}
          transfers={current.transfers}
          replayKey={replayKey}
          onZoomChange={setZoomedSubsystem}
        />

        <aside className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {zoomedSubsystem && (
            <div className="paper-panel" style={{ padding: '10px', background: '#EDE6F5', borderColor: '#B5A8C9', fontSize: 'var(--text-caption)' }}>
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                Layer {current.layer} &gt; {zoomedSubsystem === 'server' ? 'Internal Application Server Pipeline' : 'Internal Database Engine'}
              </div>
              <p style={{ margin: 0 }}>
                {zoomedSubsystem === 'server'
                  ? 'Inspecting TLS Listener :443 → Router & Middleware (Auth + Zod) → Controller & Service → Parameterized SQL Repository.'
                  : 'Inspecting Connection Pool (warm sockets) → B-Tree Index Scan O(log N) → ACID Commit (Row Lock + Write-Ahead Log).'}
              </p>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>
              Layer {current.layer} of 7
            </span>
            {current.parentLayer && (
              <button type="button" className="btn-secondary" style={{ minHeight: '30px', padding: '2px 8px' }} onClick={() => setActiveLayer(current.parentLayer!)}>
                ↑ Parent Layer (L{current.parentLayer})
              </button>
            )}
          </div>

          <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.35rem' }}>{current.name}</h2>
          <p style={{ margin: 0, fontSize: 'var(--text-label)' }}>{current.description}</p>

          <div className="paper-panel" style={{ padding: '8px', fontSize: 'var(--text-caption)' }}>
            <strong>Purpose:</strong> {current.purpose}
          </div>

          <pre style={{ margin: 0, padding: '8px', background: 'var(--color-surface-code)', border: '1px solid var(--color-border-subtle)', borderRadius: 'var(--radius-sm)', fontSize: '11px', overflowX: 'auto' }}>
            {current.code}
          </pre>

          <div className="paper-panel" style={{ padding: '8px', background: 'var(--color-surface-warning)', fontSize: 'var(--text-caption)' }}>
            <strong>Failure Modes:</strong> {current.failures}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" disabled={activeLayer <= 1} onClick={() => setActiveLayer((l) => Math.max(1, l - 1))}>
              <SkipBack size={15} /> Previous
            </button>
            <button type="button" className="btn-primary" style={{ flex: 1 }} disabled={activeLayer >= 7} onClick={() => setActiveLayer((l) => Math.min(7, l + 1))}>
              <span>Next Layer (L{Math.min(7, activeLayer + 1)})</span>
              <SkipForward size={15} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid var(--color-border-subtle)' }}>
            <Link href={current.docsHref} className="btn-secondary" style={{ minHeight: '34px' }}>
              Related Lesson <ChevronRight size={14} />
            </Link>
            <Link href={current.exerciseHref} className="btn-secondary" style={{ minHeight: '34px' }}>
              Exercise
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
