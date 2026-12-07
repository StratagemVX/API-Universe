'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ALL_LEVELS, searchCurriculum } from '@api-universe/curriculum';
import { useLearner } from '@/components/LearnerProvider';

function ModulesContent() {
  const searchParams = useSearchParams();
  const initialLevel = Number(searchParams.get('level') ?? '0') || 0;
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<number>(initialLevel);
  const { state } = useLearner();

  const filtered = useMemo(() => {
    return searchCurriculum(query, difficulty).filter((m) => (levelFilter > 0 ? m.level === levelFilter : true));
  }, [query, difficulty, levelFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          All 120 API Engineering Modules
        </h1>
        <p style={{ margin: '0 0 14px', color: 'var(--color-text-secondary)' }}>
          Search across all 12 levels from Internet Foundations to Distributed Enterprise Architecture.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          <input
            aria-label="Search curriculum"
            type="search"
            className="field-input"
            placeholder="Search topics (e.g. Idempotency, OAuth, gRPC)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select aria-label="Filter by level" className="field-input" value={levelFilter} onChange={(e) => setLevelFilter(Number(e.target.value))}>
            <option value={0}>All 12 Levels</option>
            {ALL_LEVELS.map((l) => (
              <option key={l.level} value={l.level}>
                Level {l.level}: {l.title}
              </option>
            ))}
          </select>
          <select aria-label="Filter by difficulty" className="field-input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="developer">Developer</option>
            <option value="architect">Architect</option>
          </select>
        </div>
      </header>

      <div style={{ fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
        Showing {filtered.length} of 120 modules · Completed: {state.completedModules.length}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
        {filtered.map((mod) => {
          const isDone = state.completedModules.includes(mod.id);
          return (
            <Link
              key={mod.id}
              href={`/modules/${mod.slug}`}
              className="paper-card"
              style={{
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                background: isDone ? 'var(--color-surface-success)' : 'var(--color-background-secondary)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>
                  L{mod.level} · M{mod.id}
                </span>
                <span className="badge">{mod.difficulty}</span>
              </div>
              <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                {mod.title}
              </h2>
              <p style={{ margin: 0, fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
                {mod.simpleExplanation}
              </p>
              <div style={{ marginTop: 'auto', paddingTop: '6px', fontSize: 'var(--text-caption)', fontWeight: 700 }}>
                {isDone ? '✓ Completed' : `${mod.exercises.length} Exercises · ~${mod.estimatedMinutes}m →`}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function ModulesPage() {
  return (
    <Suspense fallback={<div className="paper-card" style={{ padding: '20px' }}>Loading curriculum...</div>}>
      <ModulesContent />
    </Suspense>
  );
}
