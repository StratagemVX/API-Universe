'use client';

import React from 'react';
import { ApiPlaygroundClient } from '@/components/ApiPlaygroundClient';

export default function PlaygroundPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Real Interactive API Playground
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Execute real HTTP requests against the educational backend. Measure real latency, inspect headers, save collections, test assertions, and export cURL.
        </p>
      </header>

      <ApiPlaygroundClient />
    </div>
  );
}
