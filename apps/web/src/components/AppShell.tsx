'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ChevronDown, Menu, X } from 'lucide-react';
import { useLearner } from './LearnerProvider';

export const NAV_GROUPS: Array<{
  label: string;
  links: Array<{ href: string; label: string; context?: string }>;
}> = [
  {
    label: 'Curriculum',
    links: [
      { href: '/', label: 'Home', context: 'Guided 2.5D Request Lesson' },
      { href: '/roadmap', label: 'Learning Roadmap' },
      { href: '/modules', label: 'All 120 Modules' },
      { href: '/rest-mastery', label: 'REST API Mastery' },
      { href: '/projects', label: 'Capstone Projects' },
    ],
  },
  {
    label: 'Interactive Labs',
    links: [
      { href: '/playground', label: 'API Playground' },
      { href: '/visual-lab', label: 'Diagram lessons', context: 'Visual Laboratory' },
      { href: '/2.5d-world', label: 'Architecture layers', context: 'Microscopic 2.5D API World' },
      { href: '/database-explorer', label: 'Database Explorer' },
      { href: '/coding-lab', label: 'Coding Laboratory' },
      { href: '/command-lab', label: 'Command Laboratory' },
      { href: '/architecture-builder', label: 'Build a topology', context: 'Architecture Builder' },
      { href: '/debugging', label: 'Debugging Challenges' },
    ],
  },
  {
    label: 'Specialized Labs',
    links: [
      { href: '/architecture-explorer', label: 'Compare API styles', context: 'Architecture Explorer' },
      { href: '/labs/graphql', label: 'GraphQL Lab' },
      { href: '/labs/grpc', label: 'gRPC Lab' },
      { href: '/labs/websocket', label: 'WebSocket Lab' },
      { href: '/labs/webhooks', label: 'Webhook Lab' },
      { href: '/labs/auth', label: 'Authentication Lab' },
      { href: '/labs/security', label: 'API Security Lab' },
      { href: '/labs/monitoring', label: 'Production Monitoring' },
    ],
  },
  {
    label: 'Reference & Learner',
    links: [
      { href: '/encyclopedia', label: 'API Encyclopedia' },
      { href: '/glossary', label: 'Glossary' },
      { href: '/interview-prep', label: 'Interview Prep' },
      { href: '/progress', label: 'Learning Progress' },
      { href: '/bookmarks', label: 'Bookmarks' },
      { href: '/notes', label: 'Personal Notes' },
      { href: '/docs', label: 'Documentation' },
      { href: '/settings', label: 'Settings' },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dirSearch, setDirSearch] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const { state } = useLearner();

  const headerRef = useRef<HTMLElement | null>(null);
  const dirTriggerRef = useRef<HTMLButtonElement | null>(null);
  const dirDialogRef = useRef<HTMLDivElement | null>(null);
  const dirSearchRef = useRef<HTMLInputElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 720);
    check();
    window.addEventListener('resize', check);
    const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return () => window.removeEventListener('resize', check);
  }, []);

  // Escape closes and returns focus to Directory trigger; Tab traps focus inside dialog; outside click dismisses
  useEffect(() => {
    if (!menuOpen) return;
    dirSearchRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        dirTriggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && dirDialogRef.current) {
        const focusables = Array.from(
          dirDialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [menuOpen]);

  const handleLinkActivate = () => {
    setMenuOpen(false);
    setDirSearch('');
    setTimeout(() => {
      mainRef.current?.focus();
    }, 60);
  };

  const query = dirSearch.trim().toLowerCase();
  const filteredGroups = NAV_GROUPS.map((g) => ({
    ...g,
    links: g.links.filter(
      (l) =>
        !query ||
        l.label.toLowerCase().includes(query) ||
        (l.context && l.context.toLowerCase().includes(query)) ||
        g.label.toLowerCase().includes(query)
    ),
  })).filter((g) => g.links.length > 0);

  const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-background-primary)' }}>
      <a
        href="#main-content"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: '8px',
          background: 'var(--color-surface-positive)',
          padding: '8px 14px',
          border: '1px solid var(--color-border-strong)',
          zIndex: 100,
        }}
      >
        Skip to content
      </a>

      <header
        ref={headerRef}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'var(--color-background-secondary)',
          borderBottom: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-8)',
        }}
      >
        <div
          style={{
            maxWidth: '1640px',
            margin: '0 auto',
            padding: '4px 14px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              ref={dirTriggerRef}
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close platform directory' : 'Open platform directory'}
              aria-expanded={menuOpen}
              aria-controls="platform-directory"
              className="btn-secondary"
              style={{ minWidth: '36px', minHeight: '32px', padding: '4px 9px' }}
            >
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
              <span style={{ fontSize: '11px' }}>Directory</span>
            </button>

            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <BookOpen size={18} />
              <span className="editorial-heading" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                API Universe
              </span>
            </Link>
          </div>

          <nav aria-label="Primary navigation" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { href: '/', label: 'Lesson' },
              { href: '/modules', label: '120 Modules' },
              { href: '/visual-lab', label: 'Diagram lessons' },
              { href: '/2.5d-world', label: 'Architecture layers' },
              { href: '/playground', label: 'API Playground' },
            ].map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="desktop-nav-link"
                  aria-current={active ? 'page' : undefined}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    fontWeight: active ? 700 : 500,
                    background: active ? 'var(--color-surface-positive)' : 'transparent',
                    border: active ? '1px solid var(--color-border-strong)' : '1px solid transparent',
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/progress"
              aria-label={`Curriculum progress: ${state.completedModules.length} of 120 modules completed`}
              className="badge"
              style={{ background: 'var(--color-surface-database)', padding: '3px 8px', fontSize: '11px' }}
            >
              {state.completedModules.length}/120 Done
            </Link>
            <span
              className="badge"
              style={{ background: 'var(--color-surface-neutral)', padding: '3px 8px', fontSize: '11px', fontWeight: 700 }}
            >
              @the.suryaputraa
            </span>
          </nav>
        </div>

        {/* Dismissible Popover Outside Document Flow */}
        {menuOpen && (
          <div
            ref={dirDialogRef}
            id="platform-directory"
            role="dialog"
            aria-label="Platform directory"
            aria-modal={isMobile ? 'true' : undefined}
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              zIndex: 60,
              background: 'var(--color-background-alternate)',
              borderTop: '1px solid var(--color-border-default)',
              borderBottom: '2px solid var(--color-border-strong)',
              boxShadow: '0 14px 34px rgba(29, 27, 24, 0.18)',
              padding: '14px 16px 18px',
              maxHeight: 'calc(100vh - 52px)',
              overflowY: 'auto',
            }}
          >
            <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 260px', maxWidth: '420px' }}>
                  <input
                    ref={dirSearchRef}
                    type="search"
                    aria-label="Filter directory destinations"
                    placeholder="Filter 29 destinations..."
                    value={dirSearch}
                    onChange={(e) => setDirSearch(e.target.value)}
                    className="field-input"
                    style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px' }}
                  />
                  {dirSearch && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ minHeight: '34px', padding: '4px 10px', fontSize: '11px' }}
                      onClick={() => setDirSearch('')}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <span aria-live="polite" style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                  Esc to close · {query ? `${matchCount} of ${totalDestinations} matches` : `${totalDestinations} destinations`}
                </span>
              </div>

              {filteredGroups.length === 0 ? (
                <div className="paper-panel" style={{ padding: '14px', fontSize: '12.5px' }}>
                  No destinations match &ldquo;{dirSearch}&rdquo;.{' '}
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '28px', padding: '2px 8px', marginLeft: '6px', fontSize: '11px' }}
                    onClick={() => setDirSearch('')}
                  >
                    Reset filter
                  </button>
                </div>
              ) : isMobile ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {filteredGroups.map((group, gi) => {
                    const headingId = `dir-group-mobile-${gi}`;
                    const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
                      <details key={group.label} open={gi === 0 || Boolean(query)} className="paper-panel" style={{ padding: '8px 10px' }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <h2 id={headingId} style={{ margin: 0, fontSize: '12px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
                            {group.label} ({group.links.length})
                          </h2>
                          <ChevronDown size={14} />
                        </summary>
                        <ul aria-labelledby={headingId} style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {group.links.map((item) => {
                            const active = pathname === item.href;
                            const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  aria-current={active ? 'page' : undefined}
                                  onClick={handleLinkActivate}
                                  style={{
                                    display: 'block',
                                    padding: '8px 10px',
                                    minHeight: '36px',
                                    borderRadius: 'var(--radius-sm)',
                                    fontSize: '13px',
                                    background: active ? 'var(--color-surface-positive)' : 'transparent',
                                    fontWeight: active ? 700 : 500,
                                    border: active ? '1px solid var(--color-border-strong)' : '1px solid transparent',
                                  }}
                                >
                                  <span>{item.label}</span>
                                  {item.context && (
                                    <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--color-text-secondary)' }}>
                                      {item.context}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </details>
                    );
                  })}
                </div>
              ) : (
                <div className="dir-grid">
                  {filteredGroups.map((group, gi) => {
                    const headingId = `dir-group-${gi}`;
                    const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
                      <div key={group.label}>
                        <h2
                          id={headingId}
                          style={{
                            margin: '0 0 8px',
                            fontSize: '11px',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            color: 'var(--color-text-secondary)',
                            textTransform: 'uppercase',
                            borderBottom: '1px solid var(--color-border-subtle)',
                            paddingBottom: '4px',
                          }}
                        >
                          {group.label}
                        </h2>
                        <ul aria-labelledby={headingId} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {group.links.map((item) => {
                            const active = pathname === item.href;
                            const totalDestinations = NAV_GROUPS.reduce((acc, g) => acc + g.links.length, 0);
  const matchCount = filteredGroups.reduce((acc, g) => acc + g.links.length, 0);

  return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  aria-current={active ? 'page' : undefined}
                                  onClick={handleLinkActivate}
                                  style={{
                                    display: 'block',
                                    padding: '6px 8px',
                                    minHeight: '34px',
                                    borderRadius: 'var(--radius-sm)',
                                    fontSize: '12.5px',
                                    background: active ? 'var(--color-surface-positive)' : 'transparent',
                                    fontWeight: active ? 700 : 500,
                                    border: active ? '1px solid var(--color-border-strong)' : '1px solid transparent',
                                  }}
                                >
                                  <span>{item.label}</span>
                                  {item.context && (
                                    <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 400 }}>
                                      {item.context}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        style={{ flex: 1, maxWidth: '1640px', width: '100%', margin: '0 auto', padding: '10px 14px 20px', outline: 'none' }}
      >
        {children}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--color-border-default)',
          background: 'var(--color-background-secondary)',
          padding: '12px 16px',
          fontSize: 'var(--text-caption)',
          color: 'var(--color-text-secondary)',
        }}
      >
        <div
          style={{
            maxWidth: '1640px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <span>API Universe by <strong>@the.suryaputraa</strong> — Interactive API Engineering Textbook &amp; Laboratory (120 Modules · 240+ Exercises) · Reference inspiration: <strong>@DilumaSanjaya</strong> (Designed to Scale)</span>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link href="/docs">Docs</Link>
            <Link href="/encyclopedia">Encyclopedia</Link>
            <Link href="/database-explorer">Database Explorer</Link>
            <Link href="/settings">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
