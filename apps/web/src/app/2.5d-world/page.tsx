'use client';

import React from 'react';
import { Microscopic25DWorld } from '@/components/isometric/Microscopic25DWorld';

export default function TwoPointFiveDWorldPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Architecture layers <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>· Microscopic 2.5D API World</span>
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Explore all 7 architectural abstraction layers in pure isometric 2.5D SVG—zero WebGL required. Switch between Guided Mode and Explore Mode, or click Web Server / Database nodes for semantic zoom.
        </p>
      </header>
      <Microscopic25DWorld />
    </div>
  );
}
