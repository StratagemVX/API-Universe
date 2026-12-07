'use client';

import React from 'react';
import { useLearner } from '@/components/LearnerProvider';

export default function SettingsPage() {
  const { state, setLearningMode, setReducedMotion, setEnvVar, resetProgress } = useLearner();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Platform Settings</h1>
      </header>

      <section className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <strong>Default Explanation Mode</strong>
          <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
            {(['beginner', 'developer', 'architect'] as const).map((m) => (
              <button key={m} type="button" className="btn-secondary" style={{ background: state.learningMode === m ? 'var(--color-surface-positive)' : undefined }} onClick={() => setLearningMode(m)}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <label style={{ display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={state.reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
          <span>Force Reduced Motion across Interactive Diagrams</span>
        </label>

        <label style={{ fontSize: 'var(--text-caption)' }}>
          Backend Base URL (&#123;&#123;baseUrl&#125;&#125;):
          <input className="field-input" value={state.envVars.baseUrl ?? ''} onChange={(e) => setEnvVar('baseUrl', e.target.value)} />
        </label>

        <div>
          <button type="button" className="btn-danger" onClick={resetProgress}>
            Reset All Local Progress, Notes & Bookmarks
          </button>
        </div>
      </section>
    </div>
  );
}
