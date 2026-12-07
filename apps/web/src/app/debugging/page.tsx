'use client';

import React, { useState } from 'react';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';

const SCENARIOS = [
  { id: 'invalid-json', title: '1. Invalid JSON Body', method: 'POST', path: '/api/v1/products', body: '{bad json', symptom: 'Client sends syntax-broken JSON.', cause: 'Express body-parser throws SyntaxError -> 400 Bad Request (RFC 9457).', fix: 'Validate JSON before sending and ensure Content-Type: application/json.' },
  { id: 'rate-limit', title: '2. Rate Limit Exceeded (429)', method: 'GET', path: '/api/v1/debug/scenarios/rate-limit', body: '', symptom: 'Burst loop exhausts token bucket.', cause: 'Gateway returns 429 with Retry-After header.', fix: 'Honor Retry-After and implement exponential backoff with jitter.' },
  { id: 'circuit-breaker', title: '3. Circuit Breaker OPEN (503)', method: 'GET', path: '/api/v1/debug/scenarios/circuit-breaker', body: '', symptom: 'Downstream payment dependency repeatedly timed out.', cause: 'Circuit breaker tripped OPEN to fail fast.', fix: 'Serve graceful fallback and probe Half-Open after cooldown.' },
  { id: 'stale-etag', title: '4. Optimistic Concurrency Conflict (412)', method: 'PATCH', path: '/api/v1/products/1', body: '{"price": 25}', headers: { 'If-Match': '"stale-etag"' }, symptom: 'Concurrent edit overwrote resource.', cause: 'If-Match ETag does not match current version.', fix: 'Re-fetch resource GET /api/v1/products/1 for fresh ETag and retry.' },
  { id: 'stock-conflict', title: '5. Insufficient Stock Rollback (409)', method: 'POST', path: '/api/v1/orders', body: '{"productId": 1, "quantity": 999999}', symptom: 'Order quantity exceeds available stock.', cause: 'ACID transaction rolled back and returned 409 Conflict.', fix: 'Check stock availability and display clear UI bounds.' },
  { id: 'unauth', title: '6. Missing Bearer JWT (401)', method: 'GET', path: '/api/v1/users/me', body: '', symptom: 'Protected endpoint rejected anonymous request.', cause: 'No Authorization: Bearer token provided.', fix: 'Authenticate via POST /api/v1/auth/login first.' },
];

export default function DebuggingPage() {
  const [selected, setSelected] = useState(SCENARIOS[0]);
  const [res, setRes] = useState<ExecutedResponse | null>(null);
  const [revealFix, setRevealFix] = useState(false);

  const runScenario = async () => {
    setRevealFix(false);
    const r = await executeApiRequest({
      method: selected.method,
      urlOrPath: selected.path,
      headers: selected.headers,
      body: selected.body || undefined,
    });
    setRes(r);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          API Failure & Debugging Laboratory
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Reproduce real API failures, inspect the HTTP timeline & RFC 9457 Problem Details, and investigate root causes before revealing the fix.
        </p>
      </header>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="btn-secondary"
            style={{ background: selected.id === s.id ? 'var(--color-surface-warning)' : undefined }}
            onClick={() => { setSelected(s); setRes(null); setRevealFix(false); }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <section className="paper-card" style={{ padding: '16px' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '1.3rem' }}>{selected.title}</h2>
        <p style={{ margin: '0 0 10px' }}><strong>Observed Symptom:</strong> {selected.symptom}</p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <button type="button" className="btn-primary" onClick={runScenario}>
            Reproduce Failure ({selected.method} {selected.path})
          </button>
          <button type="button" className="btn-secondary" onClick={() => setRevealFix((r) => !r)}>
            {revealFix ? 'Hide Root Cause & Fix' : 'Reveal Root Cause & Fix'}
          </button>
        </div>

        {res && (
          <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {`Status: ${res.status} ${res.statusText} (${res.durationMs} ms)\n\n${res.error ?? res.body}`}
          </pre>
        )}

        {revealFix && (
          <div className="paper-panel" style={{ marginTop: '12px', padding: '12px', background: 'var(--color-surface-positive)' }}>
            <div><strong>Root Cause:</strong> {selected.cause}</div>
            <div><strong>Recommended Fix:</strong> {selected.fix}</div>
          </div>
        )}
      </section>
    </div>
  );
}
