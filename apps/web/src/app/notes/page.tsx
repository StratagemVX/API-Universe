'use client';

import React from 'react';
import Link from 'next/link';
import { getModuleById } from '@api-universe/curriculum';
import { useLearner } from '@/components/LearnerProvider';

export default function NotesPage() {
  const { state, saveNote } = useLearner();
  const entries = Object.entries(state.notes).filter(([, text]) => text.trim().length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Personal Study Notes</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>All module notes saved locally in your browser.</p>
      </header>
      {entries.length === 0 ? (
        <div className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
          <span>No notes saved yet. Add study notes inside any module page.</span>
          <Link href="/modules" className="btn-primary">Browse 120 Modules →</Link>
        </div>
      ) : (
        entries.map(([idStr, text]) => {
          const m = getModuleById(Number(idStr));
          return (
            <div key={idStr} className="paper-card" style={{ padding: '14px' }}>
              <Link href={m ? `/modules/${m.slug}` : '/modules'} style={{ fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                Module #{idStr}{m ? `: ${m.title}` : ''}
              </Link>
              <textarea className="field-input" rows={3} value={text} onChange={(e) => saveNote(Number(idStr), e.target.value)} />
            </div>
          );
        })
      )}
    </div>
  );
}
