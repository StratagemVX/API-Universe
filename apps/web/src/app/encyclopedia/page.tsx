'use client';

import React, { useMemo, useState } from 'react';
import { ENCYCLOPEDIA_ENTRIES } from '@api-universe/curriculum';

export default function EncyclopediaPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(ENCYCLOPEDIA_ENTRIES.map((e) => e.category)))],
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENCYCLOPEDIA_ENTRIES.filter((e) => {
      const catOk = category === 'All' || e.category === category;
      const qOk = !q || e.term.toLowerCase().includes(q) || e.summary.toLowerCase().includes(q) || e.specificationRef.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [query, category]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          API Reference Encyclopedia
        </h1>
        <p style={{ margin: '0 0 12px', color: 'var(--color-text-secondary)' }}>
          Authoritative technical reference grounded in RFC 9110, RFC 9111, RFC 9457, OpenAPI 3.1, GraphQL, gRPC, OAuth 2.0, and OWASP.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          <input aria-label="Search encyclopedia" type="search" className="field-input" placeholder="Search HTTP methods, status codes, headers..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Filter category" className="field-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
        {filtered.map((entry) => (
          <div key={entry.id} className="paper-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
              <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>{entry.category}</span>
              <span className="badge">{entry.specificationRef}</span>
            </div>
            <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.2rem' }}>{entry.term}</h2>
            <p style={{ margin: 0, fontSize: 'var(--text-label)' }}>{entry.summary}</p>
            {entry.syntax && (
              <pre style={{ margin: 0, padding: '6px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-caption)', overflowX: 'auto' }}>
                {entry.syntax}
              </pre>
            )}
            {entry.limitations && (
              <p style={{ margin: 0, fontSize: 'var(--text-caption)', color: 'var(--color-text-danger)' }}>
                <strong>Note:</strong> {entry.limitations}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
