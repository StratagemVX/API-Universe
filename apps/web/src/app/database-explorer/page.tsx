'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

interface SandboxState {
  database: string;
  tables: Record<string, { count: number; rows: Array<Record<string, unknown>> }>;
}

export default function DatabaseExplorerPage() {
  const [data, setData] = useState<SandboxState | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTable, setActiveTable] = useState('products');
  const [statusMsg, setStatusMsg] = useState('');

  const loadState = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/sandbox/state`);
      if (!res.ok) {
        setErrorMsg(`Failed to load sandbox state (HTTP ${res.status}).`);
      } else {
        setData((await res.json()) as SandboxState);
      }
    } catch {
      setErrorMsg('Backend unreachable. Retry or check your API server connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleReset = async () => {
    setStatusMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/sandbox/reset`, { method: 'POST' });
      if (res.ok) {
        setStatusMsg('Sandbox database reset to initial seed state.');
        await loadState();
      } else {
        setErrorMsg(`Reset failed (HTTP ${res.status}).`);
      }
    } catch {
      setErrorMsg('Reset failed: backend unreachable.');
    }
  };

  const tableNames = Object.keys(data?.tables ?? {});
  const current = data?.tables?.[activeTable];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', alignItems: 'center' }}>
        <div>
          <h1 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '2rem' }}>
            Live Database Explorer ({data?.database ?? (loading ? 'Loading...' : 'Unavailable')})
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Inspect real rows mutated by your API Playground and Lesson requests.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={loadState} disabled={loading}>
            <RefreshCw size={15} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
          <span style={{ borderLeft: '1px solid var(--color-border-default)', height: '24px' }} />
          <button type="button" className="btn-danger" onClick={handleReset} disabled={loading}>
            <RotateCcw size={15} /> Reset Sandbox DB
          </button>
        </div>
      </header>

      {errorMsg && <div className="paper-panel" style={{ padding: '10px', background: 'var(--color-surface-warning)', color: 'var(--color-text-danger)' }}>{errorMsg}</div>}
      {statusMsg && <div className="paper-panel" style={{ padding: '10px', background: 'var(--color-surface-positive)' }}>{statusMsg}</div>}

      {loading && !data ? (
        <div className="paper-card" style={{ padding: '20px' }}>Loading tables and row counts from backend...</div>
      ) : tableNames.length === 0 ? (
        <div className="paper-card" style={{ padding: '20px' }}>No tables returned by the sandbox store.</div>
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {tableNames.map((t) => (
              <button
                key={t}
                type="button"
                className="btn-secondary"
                style={{
                  minHeight: '36px',
                  padding: '4px 10px',
                  background: activeTable === t ? 'var(--color-surface-database)' : undefined,
                }}
                onClick={() => setActiveTable(t)}
              >
                {t} ({data?.tables[t]?.count ?? 0})
              </button>
            ))}
          </div>

          <section className="paper-card" style={{ padding: '16px', overflowX: 'auto' }}>
            <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.3rem' }}>
              Table: {activeTable} ({current?.count ?? 0} rows)
            </h2>
            {!current || current.rows.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>This table currently has 0 rows.</p>
            ) : (
              <pre style={{ margin: 0, padding: '10px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-caption)', overflowX: 'auto' }}>
                {JSON.stringify(current.rows, null, 2)}
              </pre>
            )}
          </section>
        </>
      )}
    </div>
  );
}
