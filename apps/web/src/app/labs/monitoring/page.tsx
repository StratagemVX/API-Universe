'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

interface Metrics {
  source: string;
  totalRequests: number;
  serverErrorCount: number;
  availabilityPercent: number;
  latencyMs: { p50: number; p95: number; p99: number };
  uptimeSeconds: number;
}

export default function MonitoringLabPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('Pending');

  const load = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const r = await fetch(`${API_BASE_URL}/api/v1/monitoring/metrics`);
      if (r.ok) {
        setMetrics((await r.json()) as Metrics);
        setLastUpdated(new Date().toLocaleTimeString());
      } else {
        setErrorMsg(`Telemetry unavailable (HTTP ${r.status}).`);
      }
    } catch {
      setErrorMsg('Telemetry request failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const hasSamples = (metrics?.totalRequests ?? 0) > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div>
          <h1 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '2rem' }}>Production Monitoring &amp; SRE Laboratory</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Live measured runtime telemetry from your educational backend. Sample window: {metrics ? `${metrics.uptimeSeconds}s process uptime` : 'Pending'} · Last updated: {lastUpdated}
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={load} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh Telemetry'}
        </button>
      </header>

      {errorMsg && <div className="paper-panel" style={{ padding: '10px', background: 'var(--color-surface-warning)', color: 'var(--color-text-danger)' }}>{errorMsg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Total Requests', val: metrics ? String(metrics.totalRequests) : 'Pending...' },
          { label: '5xx Server Errors', val: metrics ? String(metrics.serverErrorCount) : 'Pending...' },
          { label: 'Availability SLI', val: !metrics ? 'Pending...' : hasSamples ? `${metrics.availabilityPercent}%` : 'Insufficient data' },
          { label: 'P50 Latency', val: !metrics ? 'Pending...' : hasSamples ? `${metrics.latencyMs.p50} ms` : 'Insufficient data' },
          { label: 'P95 Latency', val: !metrics ? 'Pending...' : hasSamples ? `${metrics.latencyMs.p95} ms` : 'Insufficient data' },
          { label: 'P99 Latency', val: !metrics ? 'Pending...' : hasSamples ? `${metrics.latencyMs.p99} ms` : 'Insufficient data' },
        ].map((m) => (
          <div key={m.label} className="paper-card" style={{ padding: '16px' }}>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>{m.label}</div>
            <div className="editorial-heading" style={{ fontSize: '1.5rem', fontWeight: 700 }}>{m.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
