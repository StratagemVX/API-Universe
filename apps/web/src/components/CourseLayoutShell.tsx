'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { CourseTreeSidebar } from './CourseTreeSidebar';

interface CourseLayoutShellProps {
  activeModuleId?: number;
  activeTour?: 'request-travels' | 'latency-throughput' | null;
  onSelectTour?: (tour: 'request-travels' | 'latency-throughput') => void;
  chapterLabel?: string;
  lessonTitle?: string;
  children: React.ReactNode;
}

export function CourseLayoutShell({
  activeModuleId,
  activeTour = null,
  onSelectTour,
  chapterLabel,
  lessonTitle,
  children,
}: CourseLayoutShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const check = () => setIsCompact(window.innerWidth < 1100);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDrawerOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {isCompact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '8px 12px',
            background: 'var(--wks-color-23, #FFFEF9)',
            border: '1px solid var(--color-border-strong)',
            borderRadius: '8px',
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            className="btn-secondary"
            aria-expanded={drawerOpen}
            aria-controls="course-tree-drawer"
            onClick={() => setDrawerOpen(true)}
            style={{ minHeight: '36px', padding: '6px 12px', fontSize: '13px', flexShrink: 0 }}
          >
            <BookOpen size={15} />
            <span>Course</span>
          </button>
          <div style={{ minWidth: 0, flex: 1, textAlign: 'right' }}>
            {chapterLabel && (
              <div style={{ fontSize: '11px', color: 'var(--wks-color-6, #526260)', fontFamily: 'var(--font-mono)' }}>
                {chapterLabel}
              </div>
            )}
            {lessonTitle && (
              <div style={{ fontSize: '13px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lessonTitle}
              </div>
            )}
          </div>
        </div>
      )}

      {isCompact && drawerOpen && (
        <div
          id="course-tree-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Course navigation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(24, 44, 42, 0.45)',
            display: 'flex',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDrawerOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div
            style={{
              width: 'min(320px, 88vw)',
              height: '100%',
              background: 'var(--wks-color-22, #FAF5EE)',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                aria-label="Close course navigation"
                onClick={() => {
                  setDrawerOpen(false);
                  triggerRef.current?.focus();
                }}
                style={{ minHeight: '34px', padding: '4px 10px' }}
              >
                <X size={15} /> Close
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <CourseTreeSidebar
                activeModuleId={activeModuleId}
                activeTour={activeTour}
                onSelectTour={onSelectTour}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isCompact ? 'minmax(0, 1fr)' : '268px minmax(0, 1fr)',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {!isCompact && (
          <aside
            style={{
              position: 'sticky',
              top: '58px',
              height: 'calc(100vh - 76px)',
            }}
          >
            <CourseTreeSidebar
              activeModuleId={activeModuleId}
              activeTour={activeTour}
              onSelectTour={onSelectTour}
            />
          </aside>
        )}
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
}
