'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_MODULES } from '@api-universe/curriculum';

export default function InterviewPrepPage() {
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_MODULES.flatMap((m) =>
      m.interviewQuestions.map((iq, idx) => ({
        id: `${m.id}-${idx}`,
        moduleId: m.id,
        moduleSlug: m.slug,
        moduleTitle: m.title,
        level: m.level,
        ...iq,
      }))
    ).filter(
      (item) =>
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.moduleTitle.toLowerCase().includes(q)
    );
  }, [query]);

  const shown = items.slice(0, visibleCount);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
          <h1 className="editorial-heading" style={{ margin: 0, fontSize: '2rem' }}>
            API Engineering Interview Preparation ({items.length} Questions)
          </h1>
          <span className="badge" style={{ background: 'var(--color-surface-neutral)' }}>
            Showing {items.length === 0 ? 0 : `1–${shown.length}`} of {items.length}
          </span>
        </div>
        <input
          aria-label="Search interview questions"
          type="search"
          className="field-input"
          placeholder="Filter by topic (e.g. Idempotency, OAuth, Saga, Circuit Breaker)..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(40);
          }}
        />
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {shown.map((item) => (
          <details key={item.id} className="paper-card" style={{ padding: '14px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
              <span className="badge" style={{ marginRight: '8px', background: 'var(--color-surface-processing)' }}>M{item.moduleId}</span>
              {item.question}
            </summary>
            <p style={{ margin: '10px 0 6px', fontSize: 'var(--text-label)' }}>{item.answer}</p>
            <Link href={`/modules/${item.moduleSlug}`} style={{ fontSize: 'var(--text-caption)', textDecoration: 'underline' }}>
              Review Module: {item.moduleTitle} →
            </Link>
          </details>
        ))}
      </div>

      {shown.length < items.length && (
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setVisibleCount((c) => Math.min(items.length, c + 40))}
          >
            Load 40 More ({items.length - shown.length} remaining)
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setVisibleCount(items.length)}
          >
            Show All {items.length}
          </button>
        </div>
      )}
    </div>
  );
}
