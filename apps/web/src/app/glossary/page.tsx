'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ENCYCLOPEDIA_ENTRIES, GLOSSARY_TERMS } from '@api-universe/curriculum';

export default function GlossaryPage() {
  const [query, setQuery] = useState('');
  const filtered = GLOSSARY_TERMS.filter(
    (g) => !query.trim() || g.term.toLowerCase().includes(query.toLowerCase()) || g.definition.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>API Engineering Glossary</h1>
        <input aria-label="Search glossary" type="search" className="field-input" placeholder="Search glossary terms..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
        {filtered.map((g) => {
          const encMatch = ENCYCLOPEDIA_ENTRIES.find(
            (e) => g.term.toLowerCase().includes(e.term.toLowerCase()) || e.term.toLowerCase().includes(g.term.toLowerCase())
          );
          return (
            <div key={g.term} className="paper-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.15rem' }}>{g.term}</h2>
              <p style={{ margin: 0, fontSize: 'var(--text-label)' }}>{g.definition}</p>
              {g.analogy && <p style={{ margin: 0, fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}><strong>Analogy:</strong> {g.analogy}</p>}
              {encMatch && (
                <Link href="/encyclopedia" style={{ fontSize: 'var(--text-caption)', textDecoration: 'underline' }}>
                  Reference: {encMatch.term} ({encMatch.specificationRef}) →
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
