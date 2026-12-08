'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ALL_MODULES, CAPSTONE_PROJECTS } from '@api-universe/curriculum';

export default function ProjectsPage() {
  const [selectedId, setSelectedId] = useState(CAPSTONE_PROJECTS[0].id);
  const project = CAPSTONE_PROJECTS.find((p) => p.id === selectedId) ?? CAPSTONE_PROJECTS[0];
  const relatedModule = ALL_MODULES.find((m) => m.id === project.moduleId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          12 Capstone API Engineering Projects
        </h1>
        <p style={{ margin: '0 0 12px', color: 'var(--color-text-secondary)' }}>
          End-to-end production blueprints with schemas, API contracts, security requirements, testing strategies, monitoring metrics, and evaluation rubrics.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {CAPSTONE_PROJECTS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn-secondary"
              style={{
                minHeight: '34px',
                padding: '4px 10px',
                background: p.id === selectedId ? 'var(--color-surface-positive)' : undefined,
              }}
              onClick={() => setSelectedId(p.id)}
            >
              #{p.id}
            </button>
          ))}
        </div>
      </header>

      <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <h2 className="editorial-heading" style={{ margin: 0, fontSize: '1.5rem' }}>{project.title}</h2>
          <Link
            href={relatedModule ? `/modules/${relatedModule.slug}` : '/modules'}
            className="btn-secondary"
            style={{ minHeight: '34px' }}
          >
            {project.id === 11
              ? `Shared Foundation Module #${project.moduleId} (also used by Project #2)`
              : project.id === 12
                ? `Shared Capstone Module #${project.moduleId} (also used by Project #10)`
                : `Related Module #${project.moduleId}`}
            {relatedModule ? `: ${relatedModule.title}` : ''}
          </Link>
        </div>

        <p style={{ margin: 0 }}><strong>Problem Statement:</strong> {project.problemStatement}</p>
        <p style={{ margin: 0 }}><strong>Architecture:</strong> {project.architectureSummary}</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
          <div className="paper-panel" style={{ padding: '12px' }}>
            <strong>Functional Requirements</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: 'var(--text-caption)' }}>
              {project.functionalRequirements.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
          <div className="paper-panel" style={{ padding: '12px' }}>
            <strong>Non-Functional Requirements</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: 'var(--text-caption)' }}>
              {project.nonFunctionalRequirements.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        </div>

        <div>
          <strong>Database Schema</strong>
          <pre style={{ margin: '6px 0 0', padding: '10px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-sm)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {project.databaseSchema}
          </pre>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', fontSize: 'var(--text-caption)' }}>
          <div className="paper-panel" style={{ padding: '12px' }}>
            <strong>API Contracts:</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
              {project.apiContracts.map((c, i) => <li key={i}><code>{c}</code></li>)}
            </ul>
          </div>
          <div className="paper-panel" style={{ padding: '12px' }}>
            <strong>Auth & Testing:</strong>
            <p style={{ margin: '4px 0' }}>{project.authenticationRequirements}</p>
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              {project.testingStrategy.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
        </div>

        <div className="paper-panel" style={{ padding: '12px', background: 'var(--color-surface-database)' }}>
          <strong>Evaluation Rubric</strong>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '6px', fontSize: 'var(--text-caption)' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '6px', borderBottom: '1px solid var(--color-border-default)' }}>Criterion</th>
                <th style={{ textAlign: 'left', padding: '6px', borderBottom: '1px solid var(--color-border-default)' }}>Weight</th>
                <th style={{ textAlign: 'left', padding: '6px', borderBottom: '1px solid var(--color-border-default)' }}>Passing Standard</th>
              </tr>
            </thead>
            <tbody>
              {project.evaluationRubric.map((r) => (
                <tr key={r.criterion}>
                  <td style={{ padding: '6px', fontWeight: 700 }}>{r.criterion}</td>
                  <td style={{ padding: '6px' }}>{r.weight}</td>
                  <td style={{ padding: '6px' }}>{r.passingStandard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
