'use client';

import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';

interface CompareData {
  operation: string;
  styles: Array<{ style: string; responseBytes: number; caching: string; browserSupport: string }>;
}

export default function ArchitectureExplorerPage() {
  const [data, setData] = useState<CompareData | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/v1/architecture/compare?productId=1`)
      .then((r) => r.json())
      .then((d: CompareData) => setData(d))
      .catch(() => null);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Compare API styles <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>· Architecture Explorer</span>
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Compare request-response protocols (REST, GraphQL, gRPC, SOAP) measured live on <code>GetProduct(1)</code> across wire size, caching, and browser compatibility. (Persistent bidirectional WebSockets are demonstrated separately in the WebSocket Lab.)
        </p>
      </header>

      <section className="paper-card" style={{ padding: '16px', overflowX: 'auto' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.35rem' }}>
          Live Measured Comparison ({data?.operation ?? 'GetProduct(1)'})
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-label)' }}>
          <thead>
            <tr style={{ background: 'var(--color-surface-neutral)' }}>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Architectural Style</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Measured Wire Size</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Caching</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Browser Support</th>
            </tr>
          </thead>
          <tbody>
            {(data?.styles ?? []).map((s) => (
              <tr key={s.style}>
                <td style={{ padding: '8px', border: '1px solid var(--color-border-default)', fontWeight: 700 }}>{s.style}</td>
                <td style={{ padding: '8px', border: '1px solid var(--color-border-default)' }}>{s.responseBytes} bytes</td>
                <td style={{ padding: '8px', border: '1px solid var(--color-border-default)' }}>{s.caching}</td>
                <td style={{ padding: '8px', border: '1px solid var(--color-border-default)' }}>{s.browserSupport}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
