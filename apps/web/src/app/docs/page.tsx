'use client';

import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';

export default function DocsPage() {
  const [openapi, setOpenapi] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSpec = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const r = await fetch(`${API_BASE_URL}/api/openapi.json`);
      if (!r.ok) {
        setErrorMsg(`Failed to load OpenAPI specification (HTTP ${r.status}).`);
      } else {
        setOpenapi(await r.json());
      }
    } catch {
      setErrorMsg('Unable to reach /api/openapi.json. Click Retry to try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSpec();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Platform &amp; API Documentation</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Live OpenAPI 3.1.0 specification served directly by the educational backend.
        </p>
      </header>

      <section className="paper-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <strong>Live OpenAPI 3.1.0 Specification (/api/openapi.json)</strong>
          {errorMsg && (
            <button type="button" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px' }} onClick={loadSpec}>
              Retry
            </button>
          )}
        </div>
        {loading ? (
          <p style={{ marginTop: '10px', color: 'var(--color-text-secondary)' }}>Loading OpenAPI 3.1.0 specification...</p>
        ) : errorMsg ? (
          <div className="paper-panel" style={{ marginTop: '10px', padding: '10px', background: 'var(--color-surface-warning)', color: 'var(--color-text-danger)' }}>
            {errorMsg}
          </div>
        ) : (
          <pre style={{ marginTop: '8px', padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {JSON.stringify(openapi, null, 2)}
          </pre>
        )}
      </section>

      <details className="paper-panel" style={{ padding: '12px 16px' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Local Developer Setup (Optional Standalone API)</summary>
        <p style={{ margin: '8px 0 0', fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
          In local monorepo development, the standalone Express + SQLite + WebSocket server runs on port <code>4000</code> (<code>npm --workspace=@api-universe/api run dev</code>), while hosted deployments serve REST/GraphQL/SSE from same-origin <code>/api</code>.
        </p>
      </details>
    </div>
  );
}
