'use client';

import React from 'react';
import Link from 'next/link';
import { ALL_LEVELS, ALL_MODULES } from '@api-universe/curriculum';
import { useLearner } from '@/components/LearnerProvider';

export default function RoadmapPage() {
  const { state } = useLearner();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Zero-to-Mastery Learning Roadmap
        </h1>
        <p style={{ margin: '0 0 12px', color: 'var(--color-text-secondary)' }}>
          Follow the 12 progressive levels from networking basics to enterprise distributed API architecture.
        </p>
        <nav aria-label="Jump to level" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {ALL_LEVELS.map((lvl) => (
            <a key={lvl.level} href={`#level-${lvl.level}`} className="btn-secondary" style={{ minHeight: '30px', padding: '2px 8px', fontSize: '11px' }}>
              L{lvl.level}
            </a>
          ))}
        </nav>
      </header>

      {ALL_LEVELS.map((lvl) => {
        const mods = ALL_MODULES.filter((m) => m.level === lvl.level);
        return (
          <section key={lvl.level} id={`level-${lvl.level}`} className="paper-card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.35rem' }}>
                Level {lvl.level}: {lvl.title}
              </h2>
              <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>{lvl.difficulty}</span>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>{lvl.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
              {mods.map((m) => {
                const done = state.completedModules.includes(m.id);
                return (
                  <Link
                    key={m.id}
                    href={`/modules/${m.slug}`}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-border-default)',
                      background: done ? 'var(--color-surface-success)' : 'var(--color-background-primary)',
                      fontSize: 'var(--text-caption)',
                    }}
                  >
                    <strong>#{m.id}</strong> {m.title}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
