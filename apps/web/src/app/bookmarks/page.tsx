'use client';

import React from 'react';
import Link from 'next/link';
import { getModuleById } from '@api-universe/curriculum';
import { useLearner } from '@/components/LearnerProvider';

export default function BookmarksPage() {
  const { state, toggleBookmark } = useLearner();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Bookmarked Lessons</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Quick access to modules you bookmarked while studying.
        </p>
      </header>
      {state.bookmarks.length === 0 ? (
        <div className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
          <span>No bookmarks yet. Open any module and click <strong>Bookmark</strong> to save it here.</span>
          <Link href="/modules" className="btn-primary">Browse 120 Modules →</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {state.bookmarks.map((id) => {
            const m = getModuleById(id);
            if (!m) return null;
            return (
              <div key={id} className="paper-card" style={{ padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <Link href={`/modules/${m.slug}`} style={{ fontWeight: 700 }}>#{m.id}: {m.title}</Link>
                <button type="button" className="btn-secondary" onClick={() => toggleBookmark(id)}>Remove</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
