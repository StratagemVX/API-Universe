'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  Folder,
  FolderOpen,
  Play,
} from 'lucide-react';
import { ALL_LEVELS, ALL_MODULES, getChapterMeta } from '@api-universe/curriculum';
import { useLearner } from './LearnerProvider';

interface CourseTreeSidebarProps {
  activeModuleId?: number;
  activeTour?: 'request-travels' | 'latency-throughput' | null;
  onSelectTour?: (tour: 'request-travels' | 'latency-throughput') => void;
  onNavigate?: () => void;
}

export function CourseTreeSidebar({
  activeModuleId,
  activeTour = null,
  onSelectTour,
  onNavigate,
}: CourseTreeSidebarProps) {
  const { state } = useLearner();
  const activeMod = useMemo(
    () => (activeModuleId ? ALL_MODULES.find((m) => m.id === activeModuleId) : undefined),
    [activeModuleId]
  );

  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    initial.add(activeMod ? activeMod.level : 1);
    return initial;
  });
  const [toursOpen, setToursOpen] = useState<boolean>(Boolean(activeTour));
  const activeRowRef = useRef<HTMLAnchorElement | null>(null);

  // Auto-expand active chapter on direct entry, Back/Forward, refresh, or next/prev navigation
  useEffect(() => {
    if (!activeMod) return;
    setExpandedChapters((prev) => {
      if (prev.has(activeMod.level)) return prev;
      const next = new Set(prev);
      next.add(activeMod.level);
      return next;
    });
  }, [activeMod]);

  // Scroll selected row into view within the rail only when necessary
  useEffect(() => {
    if (activeRowRef.current) {
      activeRowRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeModuleId]);

  const toggleChapter = (level: number) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });
  };

  const completedSet = useMemo(() => new Set(state.completedModules), [state.completedModules]);
  const completedCount = useMemo(
    () => ALL_MODULES.filter((m) => completedSet.has(m.id)).length,
    [completedSet]
  );
  const progressPct = Math.round((completedCount / ALL_MODULES.length) * 100);

  const resumeLoc = state.lastLocation;
  const resumeModule = resumeLoc ? ALL_MODULES.find((m) => m.id === resumeLoc.moduleId) : undefined;

  return (
    <nav
      aria-label="Course curriculum"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--wks-color-22, #FAF5EE)',
        border: '1px solid var(--color-border-strong)',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    >
      {/* Course Header */}
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--color-border-subtle)',
          background: 'var(--wks-color-23, #FFFEF9)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '14px', color: 'var(--wks-color-1, #182C2A)' }}>
            <Folder size={16} fill="var(--wks-color-1, #182C2A)" color="var(--wks-color-1, #182C2A)" />
            Course
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--wks-color-6, #526260)',
            }}
          >
            {ALL_MODULES.length} lessons
          </span>
        </div>

        {/* Start lesson 1 or Resume */}
        {resumeModule && resumeLoc ? (
          <Link
            href={`/modules/${resumeModule.slug}`}
            onClick={onNavigate}
            className="btn-primary"
            style={{
              width: '100%',
              justifyContent: 'flex-start',
              fontSize: '12px',
              padding: '7px 10px',
              minHeight: '34px',
              textAlign: 'left',
              lineHeight: 1.3,
            }}
          >
            <Play size={13} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Resume: {resumeModule.shortTitle ?? resumeModule.title}
            </span>
          </Link>
        ) : (
          <Link
            href="/modules/introduction-to-apis"
            onClick={onNavigate}
            className="btn-primary"
            style={{
              width: '100%',
              justifyContent: 'center',
              fontSize: '12.5px',
              padding: '7px 10px',
              minHeight: '34px',
            }}
          >
            <Play size={13} />
            <span>Start lesson 1</span>
          </Link>
        )}
      </div>

      {/* Independently Scrollable Tree */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 8px 24px',
        }}
      >
        {/* Quiet Visual Tours Disclosure */}
        <div style={{ marginBottom: '8px', borderBottom: '1px solid var(--color-border-subtle)', paddingBottom: '6px' }}>
          <button
            type="button"
            aria-expanded={toursOpen}
            aria-controls="visual-tours-list"
            onClick={() => setToursOpen((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              padding: '5px 6px',
              background: 'transparent',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--wks-color-6, #526260)',
              textAlign: 'left',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {toursOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <Compass size={13} />
              <span>Visual tours</span>
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--wks-color-11, #9A9286)' }}>
              optional
            </span>
          </button>
          {toursOpen && (
            <ul
              id="visual-tours-list"
              style={{ listStyle: 'none', margin: '4px 0 0', padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: '2px' }}
            >
              <li>
                {onSelectTour ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTour('request-travels');
                      onNavigate?.();
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: activeTour === 'request-travels' ? '1px solid var(--wks-color-1, #182C2A)' : '1px solid transparent',
                      background: activeTour === 'request-travels' ? 'var(--wks-color-19, #DFF0DE)' : 'transparent',
                      fontSize: '12px',
                      fontWeight: activeTour === 'request-travels' ? 700 : 500,
                      cursor: 'pointer',
                      color: 'var(--wks-color-1, #182C2A)',
                    }}
                  >
                    How a request travels
                  </button>
                ) : (
                  <Link
                    href="/"
                    onClick={onNavigate}
                    style={{
                      display: 'block',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: 'var(--wks-color-1, #182C2A)',
                      textDecoration: 'none',
                    }}
                  >
                    How a request travels
                  </Link>
                )}
              </li>
              <li>
                {onSelectTour ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTour('latency-throughput');
                      onNavigate?.();
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: activeTour === 'latency-throughput' ? '1px solid var(--wks-color-1, #182C2A)' : '1px solid transparent',
                      background: activeTour === 'latency-throughput' ? 'var(--wks-color-19, #DFF0DE)' : 'transparent',
                      fontSize: '12px',
                      fontWeight: activeTour === 'latency-throughput' ? 700 : 500,
                      cursor: 'pointer',
                      color: 'var(--wks-color-1, #182C2A)',
                    }}
                  >
                    Latency &amp; throughput
                  </button>
                ) : (
                  <Link
                    href="/?tour=latency-throughput"
                    onClick={onNavigate}
                    style={{
                      display: 'block',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: 'var(--wks-color-1, #182C2A)',
                      textDecoration: 'none',
                    }}
                  >
                    Latency &amp; throughput
                  </Link>
                )}
              </li>
            </ul>
          )}
        </div>

        {/* All 12 Chapters in Order */}
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {ALL_LEVELS.map((lvl) => {
            const meta = getChapterMeta(lvl.level);
            const chapterModules = ALL_MODULES.filter((m) => m.level === lvl.level);
            const chapterDone = chapterModules.filter((m) => completedSet.has(m.id)).length;
            const isOpen = expandedChapters.has(lvl.level);
            const listId = `chapter-list-${lvl.level}`;

            return (
              <li key={lvl.level}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  onClick={() => toggleChapter(lvl.level)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '6px 6px',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'var(--wks-color-1, #182C2A)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: '7px', flex: 1, minWidth: 0 }}>
                    <span style={{ marginTop: '2px', flexShrink: 0, color: 'var(--wks-color-6, #526260)' }}>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </span>
                    <span style={{ marginTop: '1px', flexShrink: 0 }}>
                      {isOpen ? (
                        <FolderOpen size={15} fill={meta.folderColor} color="var(--wks-color-1, #182C2A)" strokeWidth={1.6} />
                      ) : (
                        <Folder size={15} fill={meta.folderColor} color="var(--wks-color-1, #182C2A)" strokeWidth={1.6} />
                      )}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.35 }}>
                      {meta.code}. {meta.shortName}
                    </span>
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: chapterDone === chapterModules.length ? 'var(--wks-color-4, #176658)' : 'var(--wks-color-6, #526260)',
                      flexShrink: 0,
                    }}
                    aria-label={`${chapterDone} of ${chapterModules.length} lessons completed`}
                  >
                    {chapterDone}/{chapterModules.length}
                  </span>
                </button>

                {isOpen && (
                  <ul
                    id={listId}
                    style={{
                      listStyle: 'none',
                      margin: '2px 0 6px 13px',
                      padding: '0 0 0 12px',
                      borderLeft: '1px solid var(--color-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    {chapterModules.map((m) => {
                      const isCurrent = m.id === activeModuleId;
                      const isDone = completedSet.has(m.id);
                      const displayTitle = m.shortTitle ?? m.title;

                      return (
                        <li key={m.id} style={{ position: 'relative' }}>
                          {/* Horizontal tree branch */}
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              left: '-12px',
                              top: '14px',
                              width: '10px',
                              height: '1px',
                              background: 'var(--color-border-subtle)',
                            }}
                          />
                          <Link
                            ref={isCurrent ? activeRowRef : undefined}
                            href={`/modules/${m.slug}`}
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={onNavigate}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '8px',
                              padding: '6px 8px',
                              borderRadius: '7px',
                              textDecoration: 'none',
                              fontSize: '12.5px',
                              lineHeight: 1.35,
                              color: 'var(--wks-color-1, #182C2A)',
                              background: isCurrent ? 'var(--wks-color-19, #DFF0DE)' : 'transparent',
                              border: isCurrent ? '1px solid var(--wks-color-1, #182C2A)' : '1px solid transparent',
                              boxShadow: isCurrent ? 'var(--wks-shadow-md)' : 'none',
                              fontWeight: isCurrent ? 700 : 400,
                            }}
                          >
                            <span style={{ marginTop: '2px', flexShrink: 0 }}>
                              {isDone ? (
                                <CheckCircle2 size={14} color="var(--wks-color-4, #176658)" aria-label="Completed" />
                              ) : (
                                <FileText size={14} color="var(--wks-color-6, #526260)" />
                              )}
                            </span>
                            <span style={{ flex: 1 }}>{displayTitle}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Pinned Course Progress Footer */}
      <div
        style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--color-border-subtle)',
          background: 'var(--wks-color-23, #FFFEF9)',
        }}
      >
        <Link
          href="/progress"
          onClick={onNavigate}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            textDecoration: 'none',
            color: 'var(--wks-color-1, #182C2A)',
            padding: '6px 8px',
            borderRadius: '8px',
            border: '1px solid var(--color-border-subtle)',
            background: 'var(--wks-color-22, #FAF5EE)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ letterSpacing: '0.03em', textTransform: 'uppercase', fontSize: '11px' }}>Progress</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {completedCount} / {ALL_MODULES.length} ›
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={ALL_MODULES.length}
            aria-label={`Course progress: ${completedCount} of ${ALL_MODULES.length} lessons completed`}
            style={{
              height: '6px',
              borderRadius: '999px',
              background: '#E5DDD0',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: 'var(--wks-color-4, #176658)',
                transition: 'width 250ms ease',
              }}
            />
          </div>
        </Link>
      </div>
    </nav>
  );
}
