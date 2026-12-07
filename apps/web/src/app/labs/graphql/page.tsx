'use client';

import React, { useState } from 'react';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';

export default function GraphQLLabPage() {
  const [query, setQuery] = useState(`query GetProd($id: Int!) {\n  product(id: $id) {\n    id\n    name\n    price\n    stock\n  }\n}`);
  const [variables, setVariables] = useState('{\n  "id": 1\n}');
  const [res, setRes] = useState<ExecutedResponse | null>(null);

  const runGraphql = async () => {
    let vars = {};
    try { vars = JSON.parse(variables || '{}'); } catch { vars = {}; }
    const out = await executeApiRequest({
      method: 'POST',
      urlOrPath: '/graphql',
      body: JSON.stringify({ query, variables: vars }),
    });
    setRes(out);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>GraphQL Laboratory</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Execute real GraphQL queries, mutations, and parameterized variables against the SQLite-backed <code>/graphql</code> endpoint.
        </p>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <strong>Query / Mutation</strong>
          <textarea className="field-input" rows={8} value={query} onChange={(e) => setQuery(e.target.value)} />
          <strong>Variables (JSON)</strong>
          <textarea className="field-input" rows={3} value={variables} onChange={(e) => setVariables(e.target.value)} />
          <button type="button" className="btn-primary" onClick={runGraphql}>Execute GraphQL</button>
        </div>
        <div className="paper-card" style={{ padding: '16px' }}>
          <strong>Response</strong>
          <pre style={{ marginTop: '10px', padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {res ? JSON.stringify(res.parsedJson ?? res.body, null, 2) : 'Click Execute GraphQL to inspect output.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
