'use client';

import React, { useState } from 'react';
import type { DiagramType } from '@api-universe/curriculum';
import { VisualizationEngine } from '@/components/VisualizationEngine';
import { ShowcaseWebsiteRequest } from '@/components/isometric/ShowcaseWebsiteRequest';
import { DIAGRAM_FAMILY_SCENARIOS } from '@/components/isometric/diagramFamilyScenarios';

const FAMILY_GROUPS: Array<{ group: string; items: Array<{ type: DiagramType; label: string }> }> = [
  {
    group: 'Foundations',
    items: [
      { type: 'network-topology', label: 'Network Topology & Packets' },
      { type: 'client-server', label: 'Client-Server Architecture' },
      { type: 'http-lifecycle', label: 'HTTP Request Lifecycle' },
      { type: 'sequence-diagram', label: 'Sequence Diagram' },
    ],
  },
  {
    group: 'Backend & Data',
    items: [
      { type: 'database-transaction', label: 'ACID Database Transaction' },
      { type: 'cache-behavior', label: 'Cache-Aside & ETag' },
      { type: 'api-gateway', label: 'API Gateway & Rate Limiting' },
      { type: 'load-balancing', label: 'Load Balancing' },
    ],
  },
  {
    group: 'Security',
    items: [
      { type: 'auth-flow', label: 'OAuth 2.0 / JWT Auth Flow' },
      { type: 'retry-timeout', label: 'Retry, Timeout & Circuit Breaker' },
    ],
  },
  {
    group: 'Communication',
    items: [
      { type: 'graphql-resolver', label: 'GraphQL Resolver Tree' },
      { type: 'grpc-streaming', label: 'gRPC HTTP/2 Streaming' },
      { type: 'websocket-connection', label: 'WebSocket Lifecycle' },
      { type: 'message-queue', label: 'Message Queue & Outbox' },
    ],
  },
  {
    group: 'Distributed Systems',
    items: [
      { type: 'distributed-tracing', label: 'Distributed Tracing' },
      { type: 'microservices', label: 'Microservices Mesh' },
      { type: 'deployment-pipeline', label: 'CI/CD & Canary Rollout' },
    ],
  },
];

export default function VisualLabPage() {
  const [mode, setMode] = useState<'showcase' | DiagramType>('showcase');
  const [search, setSearch] = useState('');

  const activeLabel =
    mode === 'showcase'
      ? 'How an API Request Travels'
      : FAMILY_GROUPS.flatMap((g) => g.items).find((i) => i.type === mode)?.label ?? mode;

  const filteredGroups = FAMILY_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => !search.trim() || i.label.toLowerCase().includes(search.toLowerCase()) || g.group.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter((g) => g.items.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <header className="paper-card" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <div>
          <h1 className="mono" style={{ margin: '0 0 2px', fontFamily: 'var(--font-mono)', fontSize: '1.45rem', fontWeight: 700 }}>
            Diagram lessons <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>· Visual Laboratory</span>
          </h1>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Active Diagram: <strong>{activeLabel}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <select
            aria-label="Select Visualization Family"
            className="field-input"
            style={{ width: 'auto', minHeight: '36px' }}
            value={mode}
            onChange={(e) => setMode(e.target.value as 'showcase' | DiagramType)}
          >
            <option value="showcase">Featured: How an API Request Travels</option>
            {FAMILY_GROUPS.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.items.map((item) => (
                  <option key={item.type} value={item.type}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </header>

      {/* Searchable & Grouped Family Browser */}
      <details className="paper-panel" style={{ padding: '8px 12px' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '12px' }}>
          Browse All 17 Visualization Families by Category ({activeLabel})
        </summary>
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            type="search"
            aria-label="Search diagram families"
            className="field-input"
            style={{ maxWidth: '320px', minHeight: '34px' }}
            placeholder="Filter 17 diagram types..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
            {filteredGroups.map((g) => (
              <div key={g.group}>
                <div style={{ fontWeight: 700, fontSize: '11px', marginBottom: '4px', color: 'var(--color-text-secondary)' }}>
                  {g.group}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {g.items.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      className="btn-secondary"
                      style={{
                        minHeight: '32px',
                        padding: '4px 8px',
                        justifyContent: 'flex-start',
                        fontSize: '11px',
                        background: mode === item.type ? 'var(--color-surface-positive)' : undefined,
                      }}
                      onClick={() => setMode(item.type)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* Single Active Player */}
      {mode === 'showcase' ? (
        <ShowcaseWebsiteRequest />
      ) : (
        <VisualizationEngine
          key={mode}
          title={activeLabel}
          diagramType={mode}
          steps={DIAGRAM_FAMILY_SCENARIOS[mode]}
        />
      )}
    </div>
  );
}
