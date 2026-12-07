'use client';

import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { executeApiRequest } from '@/lib/api';

const APPROVED_PRESETS = [
  'curl -i GET /api/health',
  'curl -i GET /api/v1/products?limit=3',
  'curl -i HEAD /api/v1/products',
  'curl -i OPTIONS /api/v1/products',
  'curl -i GET /api/openapi.json',
];

export default function CommandLabPage() {
  const [cmd, setCmd] = useState(APPROVED_PRESETS[1]);
  const [result, setResult] = useState<{ stdout: string; stderr: string; exitCode: number; durationMs: number } | null>(null);

  const runCommand = async () => {
    const trimmed = cmd.trim();
    if (!trimmed.startsWith('curl ')) {
      setResult({
        stdout: '',
        stderr: 'Security Policy: Only approved educational `curl` commands targeting the sandbox are permitted (no unrestricted host shell).',
        exitCode: 126,
        durationMs: 0,
      });
      return;
    }
    const parts = trimmed.split(/\s+/);
    const methodIdx = parts.findIndex((p) => ['GET', 'HEAD', 'OPTIONS', 'DELETE'].includes(p.toUpperCase()));
    const method = methodIdx >= 0 ? parts[methodIdx].toUpperCase() : 'GET';
    const path = parts.find((p) => p.startsWith('/')) ?? '/api/health';

    const res = await executeApiRequest({ method, urlOrPath: path });
    if (res.error) {
      setResult({ stdout: '', stderr: res.error, exitCode: 1, durationMs: res.durationMs });
    } else {
      const hdrs = Object.entries(res.headers).map(([k, v]) => `${k}: ${v}`).join('\n');
      setResult({
        stdout: `HTTP/1.1 ${res.status} ${res.statusText}\n${hdrs}\n\n${res.body}`,
        stderr: '',
        exitCode: 0,
        durationMs: res.durationMs,
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Command Laboratory (Approved Educational HTTP CLI)
        </h1>
        <p style={{ margin: '0 0 10px', color: 'var(--color-text-secondary)' }}>
          Teaching shorthand presets (e.g. <code>curl -i GET /api/health</code>) execute real HTTP requests against the same-origin sandbox; arbitrary host shell execution is blocked.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {APPROVED_PRESETS.map((p) => (
            <button key={p} type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => setCmd(p)}>
              {p}
            </button>
          ))}
        </div>
      </header>

      <section className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input aria-label="Educational curl command" type="text" className="field-input" style={{ flex: 1 }} value={cmd} onChange={(e) => setCmd(e.target.value)} />
          <button type="button" className="btn-primary" onClick={runCommand}><Play size={15} /> Run Command</button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const parts = cmd.trim().split(/\s+/);
              const methodIdx = parts.findIndex((p) => ['GET', 'HEAD', 'OPTIONS', 'DELETE'].includes(p.toUpperCase()));
              const method = methodIdx >= 0 ? parts[methodIdx].toUpperCase() : 'GET';
              const path = parts.find((p) => p.startsWith('/')) ?? '/api/health';
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://api-universe-eight.vercel.app';
              navigator.clipboard?.writeText(`curl -i -X ${method} "${origin}${path}"`);
            }}
          >
            Copy Real cURL
          </button>
        </div>
        <div style={{ fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
          Copyable standard cURL:{' '}
          <code>
            {(() => {
              const parts = cmd.trim().split(/\s+/);
              const methodIdx = parts.findIndex((p) => ['GET', 'HEAD', 'OPTIONS', 'DELETE'].includes(p.toUpperCase()));
              const method = methodIdx >= 0 ? parts[methodIdx].toUpperCase() : 'GET';
              const path = parts.find((p) => p.startsWith('/')) ?? '/api/health';
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://api-universe-eight.vercel.app';
              return `curl -i -X ${method} "${origin}${path}"`;
            })()}
          </code>
        </div>
      </section>

      {result && (
        <section className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-code)' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <span className="badge">Command: {cmd}</span>
            <span className="badge">Exit: {result.exitCode}</span>
            <span className="badge">{result.durationMs} ms</span>
          </div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 'var(--text-caption)' }}>
            {result.stderr || result.stdout}
          </pre>
        </section>
      )}
    </div>
  );
}
