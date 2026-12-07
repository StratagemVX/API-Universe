'use client';

import React from 'react';
import Link from 'next/link';
import { ALL_LEVELS, ALL_MODULES, getAllExercises } from '@api-universe/curriculum';
import { useLearner } from '@/components/LearnerProvider';

export default function ProgressPage() {
  const { state } = useLearner();
  const totalExercises = getAllExercises().length;
  const pct = Math.round((state.completedModules.length / ALL_MODULES.length) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Learning Progress Dashboard</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Computed strictly from your actual validated exercise and quiz completions stored locally.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-positive)' }}>
          <div style={{ fontSize: 'var(--text-caption)' }}>Modules Completed</div>
          <div className="editorial-heading" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{state.completedModules.length} / {ALL_MODULES.length} ({pct}%)</div>
        </div>
        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-database)' }}>
          <div style={{ fontSize: 'var(--text-caption)' }}>Validated Exercises</div>
          <div className="editorial-heading" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{state.completedExercises.length} / {totalExercises}</div>
        </div>
        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-processing)' }}>
          <div style={{ fontSize: 'var(--text-caption)' }}>Quizzes Graded</div>
          <div className="editorial-heading" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{Object.keys(state.quizScores).length}</div>
        </div>
        <div className="paper-card" style={{ padding: '16px' }}>
          <div style={{ fontSize: 'var(--text-caption)' }}>Saved Playground Requests</div>
          <div className="editorial-heading" style={{ fontSize: '1.8rem', fontWeight: 700 }}>
            {state.savedRequests.length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            Includes 2 starter presets ({Math.max(0, state.savedRequests.length - 2)} custom)
          </div>
        </div>
      </div>

      <section className="paper-card" style={{ padding: '16px' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.3rem' }}>Level Mastery Breakdown</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {ALL_LEVELS.map((lvl) => {
            const done = lvl.moduleIds.filter((id) => state.completedModules.includes(id)).length;
            return (
              <div key={lvl.level} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', background: 'var(--color-background-primary)', border: '1px solid var(--color-border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <Link href={`/modules?level=${lvl.level}`} style={{ fontWeight: 700 }}>Level {lvl.level}: {lvl.title}</Link>
                <span className="badge">{done} / {lvl.moduleIds.length}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
