'use client';

import React from 'react';
import Link from 'next/link';
import { ALL_MODULES } from '@api-universe/curriculum';

export default function RestMasteryPage() {
  const restMods = ALL_MODULES.filter((m) => m.level === 2 || m.level === 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="paper-card" style={{ padding: '20px', background: 'var(--color-surface-positive)' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          REST API Mastery Hub (Levels 2 & 5)
        </h1>
        <p style={{ margin: 0 }}>
          Master Roy Fielding’s 6 constraints, safe vs. idempotent vs. cacheable HTTP methods, content negotiation, pagination, ETags, RFC 9457 errors, and hypermedia trade-offs.
        </p>
      </header>

      <section className="paper-card" style={{ padding: '16px', overflowX: 'auto' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.35rem' }}>HTTP Method Semantics Matrix (RFC 9110)</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-caption)' }}>
          <thead>
            <tr style={{ background: 'var(--color-surface-neutral)' }}>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Method</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Safe?</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Idempotent?</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Cacheable?</th>
              <th style={{ padding: '8px', border: '1px solid var(--color-border-default)', textAlign: 'left' }}>Purpose</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['GET', 'Yes', 'Yes', 'Yes', 'Retrieve resource representation'],
              ['HEAD', 'Yes', 'Yes', 'Yes', 'Retrieve headers only (no body)'],
              ['OPTIONS', 'Yes', 'Yes', 'No', 'Query allowed methods / CORS preflight'],
              ['POST', 'No', 'No', 'Only w/ freshness', 'Create resource or trigger process'],
              ['PUT', 'No', 'Yes', 'No', 'Full resource replacement'],
              ['PATCH', 'No', 'No (inherently; If-Match guards lost updates)', 'Conditional (freshness + Content-Location)', 'Partial update (Merge Patch / JSON Patch)'],
              ['DELETE', 'No', 'Yes', 'No', 'Remove resource'],
            ].map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) => (
                  <td key={i} style={{ padding: '8px', border: '1px solid var(--color-border-default)', fontWeight: i === 0 ? 700 : 400 }}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ margin: '10px 0 0', fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
          <strong>RFC 5789 §2 Note:</strong> PATCH is neither safe nor inherently idempotent; a conditional request (e.g., <code>If-Match</code> with an ETag) can guard against lost updates. A PATCH response is not generally cacheable unless it includes explicit freshness information and a <code>Content-Location</code> matching the target URI.
        </p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
        {restMods.map((m) => (
          <Link key={m.id} href={`/modules/${m.slug}`} className="paper-card" style={{ padding: '14px' }}>
            <span className="badge" style={{ background: 'var(--color-surface-processing)', marginBottom: '6px' }}>Module {m.id}</span>
            <h3 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>{m.title}</h3>
            <p style={{ margin: 0, fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>{m.simpleExplanation}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
