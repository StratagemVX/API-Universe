'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { Bookmark, CheckCircle2, Play } from 'lucide-react';
import { getModuleBySlug } from '@api-universe/curriculum';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';
import { useLearner } from '@/components/LearnerProvider';
import { VisualizationEngine } from '@/components/VisualizationEngine';
import { OfflineTutor } from '@/components/OfflineTutor';

export default function ModuleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const mod = getModuleBySlug(slug);
  const { state, setLearningMode, markExerciseComplete, saveQuizScore, toggleBookmark, saveNote } = useLearner();

  const [codeTab, setCodeTab] = useState(0);
  const [presetResult, setPresetResult] = useState<ExecutedResponse | null>(null);
  const [presetLoading, setPresetLoading] = useState(false);

  // Exercise interactive state
  const [exInputs, setExInputs] = useState<Record<string, string>>({});
  const [exFeedback, setExFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<string | null>(null);

  if (!mod) {
    return (
      <div className="paper-card" style={{ padding: '24px' }}>
        <h1 className="editorial-heading">Module Not Found</h1>
        <p>No curriculum module matches slug &ldquo;{slug}&rdquo;.</p>
        <Link href="/modules" className="btn-primary">Back to All 120 Modules</Link>
      </div>
    );
  }

  const isBookmarked = state.bookmarks.includes(mod.id);
  const isCompleted = state.completedModules.includes(mod.id);

  const runLivePreset = async () => {
    setPresetLoading(true);
    const res = await executeApiRequest({
      method: mod.liveRequestPreset.method,
      urlOrPath: mod.liveRequestPreset.path,
      headers: mod.liveRequestPreset.headers,
      body: mod.liveRequestPreset.body ? JSON.stringify(mod.liveRequestPreset.body) : undefined,
    });
    setPresetResult(res);
    setPresetLoading(false);
  };

  const runExerciseValidation = async (exId: string) => {
    const ex = mod.exercises.find((e) => e.id === exId);
    if (!ex) return;

    if (ex.validationRule.type === 'code-contains') {
      const code = exInputs[exId] ?? ex.startingState.code ?? '';
      const missing = (ex.validationRule.requiredTokens ?? []).filter((t) => !code.includes(t));
      if (missing.length === 0) {
        markExerciseComplete(ex.id, mod.id);
        setExFeedback((p) => ({ ...p, [exId]: { ok: true, msg: `PASS: ${ex.explanation}` } }));
      } else {
        setExFeedback((p) => ({ ...p, [exId]: { ok: false, msg: `Missing required logic: ${missing.join(', ')}` } }));
      }
      return;
    }

    const method = ex.startingState.method ?? 'GET';
    const path = exInputs[`${exId}-path`] ?? ex.startingState.path ?? '/api/health';
    const body = exInputs[exId] ?? ex.startingState.body;

    const res = await executeApiRequest({
      method,
      urlOrPath: path,
      headers: ex.startingState.headers,
      body,
    });

    if (res.error) {
      setExFeedback((p) => ({ ...p, [exId]: { ok: false, msg: `Backend unreachable: ${res.error}. Ensure API server is running on port 4000.` } }));
      return;
    }

    if (ex.validationRule.type === 'http-status') {
      const ok = res.status === ex.validationRule.expectedStatus;
      if (ok) markExerciseComplete(ex.id, mod.id);
      setExFeedback((p) => ({
        ...p,
        [exId]: {
          ok,
          msg: ok
            ? `PASS (${res.status} in ${res.durationMs}ms): ${ex.explanation}`
            : `Expected HTTP ${ex.validationRule.expectedStatus}, got ${res.status}.`,
        },
      }));
      return;
    }

    if (ex.validationRule.type === 'json-field') {
      const field = ex.validationRule.expectedField ?? '';
      const hasField = Boolean(res.parsedJson && typeof res.parsedJson === 'object' && field in (res.parsedJson as Record<string, unknown>));
      if (hasField) markExerciseComplete(ex.id, mod.id);
      setExFeedback((p) => ({
        ...p,
        [exId]: {
          ok: hasField,
          msg: hasField
            ? `PASS (${res.status}): Verified "${field}" in real response. ${ex.explanation}`
            : `Response (${res.status}) did not include expected field "${field}".`,
        },
      }));
    }
  };

  const gradeQuiz = () => {
    let score = 0;
    for (const q of mod.quiz) {
      if (quizAnswers[q.id] === q.correctIndex) score += 1;
    }
    saveQuizScore(mod.id, score, mod.quiz.length);
    setQuizResult(`Scored ${score}/${mod.quiz.length}`);
  };

  return (
    <article style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <header className="paper-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge" style={{ background: 'var(--color-surface-processing)' }}>
              Level {mod.level}: {mod.levelTitle}
            </span>
            <span className="badge">Module {mod.id}/120</span>
            <span className="badge">{mod.difficulty}</span>
            {isCompleted && (
              <span className="badge" style={{ background: 'var(--color-surface-success)' }}>
                <CheckCircle2 size={13} style={{ marginRight: '4px' }} /> Completed
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" style={{ minHeight: '36px' }} onClick={() => toggleBookmark(mod.id)}>
              <Bookmark size={15} /> {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>

        <h1 className="editorial-heading" style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)', margin: '0 0 12px' }}>
          {mod.title}
        </h1>

        {/* Explanation Mode Switcher */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--text-caption)', fontWeight: 700 }}>Depth Mode:</span>
          {(['beginner', 'developer', 'architect'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className="btn-secondary"
              style={{
                minHeight: '34px',
                padding: '4px 10px',
                background: state.learningMode === m ? 'var(--color-surface-positive)' : undefined,
              }}
              onClick={() => setLearningMode(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        <div className="paper-panel" style={{ marginTop: '12px', padding: '12px', background: 'var(--color-background-primary)' }}>
          <strong>{state.learningMode.toUpperCase()} PERSPECTIVE: </strong>
          {mod.modes[state.learningMode]}
        </div>

        {/* Quick Section Jump Links */}
        <nav aria-label="Module sections" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
          <a href="#section-diagram" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px', fontSize: 'var(--text-caption)' }}>Diagram</a>
          <a href="#section-live-request" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px', fontSize: 'var(--text-caption)' }}>Run request</a>
          <a href="#section-exercises" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px', fontSize: 'var(--text-caption)' }}>Exercises</a>
          <a href="#section-quiz" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 10px', fontSize: 'var(--text-caption)' }}>Knowledge check</a>
        </nav>
      </header>

      {/* Interactive Diagram-First Workspace */}
      <div id="section-diagram">
        <VisualizationEngine
          title={mod.title}
          moduleSlug={mod.slug}
          diagramType={mod.diagramType}
          steps={mod.diagramSteps}
          defaultMethod={mod.liveRequestPreset.method}
          presetPath={mod.liveRequestPreset.path}
          liveResult={presetResult}
          liveLoading={presetLoading}
          onRunLiveRequest={runLivePreset}
        />
      </div>

      {/* Problem, Why Existing Fail, Simple, Analogy, Formal */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>What Real-World Problem Exists?</h2>
          <p style={{ margin: '0 0 12px' }}>{mod.problemStatement}</p>
          <h3 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '1.1rem' }}>Why Do Existing Approaches Fail?</h3>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>{mod.whyExistingFail}</p>
        </div>

        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-positive)' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Simple Explanation &amp; Real-World Analogy</h2>
          <p style={{ margin: '0 0 10px' }}>{mod.simpleExplanation}</p>
          <div style={{ padding: '10px', background: 'var(--color-background-primary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-strong)' }}>
            <strong>{mod.analogy.title} ({mod.analogy.domain})</strong>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--text-label)' }}>{mod.analogy.narrative}</p>
          </div>
        </div>
      </section>

      <section className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-database)' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>Formal Technical Definition</h2>
        <p style={{ margin: 0 }}>{mod.formalDefinition}</p>
      </section>

      {/* Syntax, Live Execution, Output, Internal Process */}
      <section id="section-live-request" className="paper-card" style={{ padding: '16px' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.35rem' }}>
          Implementation, Live Execution &amp; Internal Inspection
        </h2>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
          {mod.syntaxAndImplementation.map((ex, idx) => (
            <button
              key={ex.label}
              type="button"
              className="btn-secondary"
              style={{
                minHeight: '34px',
                padding: '4px 10px',
                background: codeTab === idx ? 'var(--color-surface-processing)' : undefined,
              }}
              onClick={() => setCodeTab(idx)}
            >
              {ex.label}
            </button>
          ))}
        </div>

        <pre style={{ margin: '0 0 14px', padding: '12px', background: 'var(--color-surface-code)', border: '1px solid var(--color-border-default)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-label)' }}>
          {mod.syntaxAndImplementation[codeTab]?.code}
        </pre>

        <div className="paper-panel" style={{ padding: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div>
              <strong>Live Backend Request: </strong>
              <code>{mod.liveRequestPreset.method} {mod.liveRequestPreset.path}</code>
              <div style={{ fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>{mod.liveRequestPreset.description}</div>
            </div>
            <button type="button" className="btn-primary" onClick={runLivePreset} disabled={presetLoading}>
              <Play size={15} /> {presetLoading ? 'Executing...' : 'Execute Live Request'}
            </button>
          </div>

          {presetResult && (
            <pre style={{ margin: '8px 0 0', padding: '10px', background: 'var(--color-background-primary)', border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-sm)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
              {`Status: ${presetResult.status} ${presetResult.statusText} (${presetResult.durationMs}ms, ${presetResult.sizeBytes} bytes)\n\n${
                presetResult.error ?? (presetResult.parsedJson ? JSON.stringify(presetResult.parsedJson, null, 2) : presetResult.body)
              }`}
            </pre>
          )}
          <p style={{ margin: '10px 0 0', fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>
            <strong>Internal Process:</strong> {mod.internalProcessInspection}
          </p>
        </div>
      </section>

      {/* 12-17: Common Mistakes, Failure Handling, Pros/Cons, Comparison, Use Cases */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px', background: 'var(--color-surface-warning)' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Common Mistakes &amp; Failure Handling</h2>
          {mod.commonMistakes.map((m, i) => (
            <div key={i} style={{ marginBottom: '10px', fontSize: 'var(--text-label)' }}>
              <strong>Mistake:</strong> {m.mistake}<br />
              <span style={{ color: 'var(--color-text-danger)' }}>Why it fails:</span> {m.whyItFails}<br />
              <strong>Fix:</strong> {m.fix}
            </div>
          ))}
          <p style={{ margin: '8px 0 0', fontSize: 'var(--text-label)' }}><strong>Failure Handling:</strong> {mod.failureHandling}</p>
        </div>

        <div className="paper-card" style={{ padding: '16px' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Trade-offs &amp; Production Use Cases</h2>
          <p style={{ margin: '0 0 6px' }}><strong>Advantages:</strong> {mod.advantages.join(' ')}</p>
          <p style={{ margin: '0 0 10px' }}><strong>Limitations:</strong> {mod.disadvantages.join(' ')}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-caption)' }}>
            <thead>
              <tr style={{ background: 'var(--color-surface-neutral)' }}>
                <th style={{ textAlign: 'left', padding: '6px', border: '1px solid var(--color-border-default)' }}>Criterion</th>
                <th style={{ textAlign: 'left', padding: '6px', border: '1px solid var(--color-border-default)' }}>This Approach</th>
                <th style={{ textAlign: 'left', padding: '6px', border: '1px solid var(--color-border-default)' }}>{mod.comparisons.alternativeName}</th>
              </tr>
            </thead>
            <tbody>
              {mod.comparisons.rows.map((r) => (
                <tr key={r.criterion}>
                  <td style={{ padding: '6px', border: '1px solid var(--color-border-default)' }}>{r.criterion}</td>
                  <td style={{ padding: '6px', border: '1px solid var(--color-border-default)' }}>{r.current}</td>
                  <td style={{ padding: '6px', border: '1px solid var(--color-border-default)' }}>{r.alternative}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Practical Validated Exercises */}
      <section id="section-exercises" className="paper-card" style={{ padding: '18px' }}>
        <h2 className="editorial-heading" style={{ margin: '0 0 10px', fontSize: '1.4rem' }}>
          Practical Validated Exercises
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mod.exercises.map((ex, idx) => {
            const done = state.completedExercises.includes(ex.id);
            const fb = exFeedback[ex.id];
            return (
              <div key={ex.id} className="paper-panel" style={{ padding: '14px', background: done ? 'var(--color-surface-success)' : 'var(--color-background-alternate)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <strong>Exercise {idx + 1}: {ex.title} ({ex.category})</strong>
                  <span className="badge">{done ? '✓ Validated' : 'Pending'}</span>
                </div>
                <p style={{ margin: '6px 0', fontSize: 'var(--text-label)' }}>{ex.instructions}</p>

                {ex.validationRule.type === 'code-contains' ? (
                  <textarea
                    aria-label={`Code for ${ex.title}`}
                    className="field-input"
                    rows={4}
                    value={exInputs[ex.id] ?? ex.startingState.code ?? ''}
                    onChange={(e) => setExInputs((p) => ({ ...p, [ex.id]: e.target.value }))}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <input
                      aria-label={`Path for ${ex.title}`}
                      type="text"
                      className="field-input"
                      value={exInputs[`${ex.id}-path`] ?? ex.startingState.path ?? ''}
                      onChange={(e) => setExInputs((p) => ({ ...p, [`${ex.id}-path`]: e.target.value }))}
                    />
                    {ex.startingState.body !== undefined && (
                      <textarea
                        aria-label={`Body for ${ex.title}`}
                        className="field-input"
                        rows={3}
                        value={exInputs[ex.id] ?? ex.startingState.body}
                        onChange={(e) => setExInputs((p) => ({ ...p, [ex.id]: e.target.value }))}
                      />
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn-primary" style={{ minHeight: '36px' }} onClick={() => runExerciseValidation(ex.id)}>
                    Validate & Submit
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '36px' }}
                    onClick={() => {
                      setExInputs((p) => {
                        const copy = { ...p };
                        delete copy[ex.id];
                        delete copy[`${ex.id}-path`];
                        return copy;
                      });
                      setExFeedback((p) => {
                        const copy = { ...p };
                        delete copy[ex.id];
                        return copy;
                      });
                    }}
                  >
                    Reset
                  </button>
                </div>

                {fb && (
                  <div style={{ marginTop: '8px', padding: '8px', borderRadius: 'var(--radius-sm)', background: fb.ok ? 'var(--color-surface-positive)' : 'var(--color-surface-warning)', fontSize: 'var(--text-caption)' }}>
                    {fb.msg}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiz, Interview, Notes, Tutor, Next */}
      <section id="section-quiz" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Knowledge Check</h2>
          {mod.quiz.map((q) => (
            <div key={q.id} style={{ marginBottom: '12px' }}>
              <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: 'var(--text-label)' }}>{q.question}</p>
              {q.options.map((opt, idx) => (
                <label key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: 'var(--text-caption)', marginBottom: '4px', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name={q.id}
                    checked={quizAnswers[q.id] === idx}
                    onChange={() => setQuizAnswers((p) => ({ ...p, [q.id]: idx }))}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          ))}
          <button type="button" className="btn-primary" onClick={gradeQuiz}>Check Quiz Answer</button>
          {quizResult && <span className="badge" style={{ marginLeft: '10px', background: 'var(--color-surface-positive)' }}>{quizResult}</span>}
        </div>

        <div className="paper-card" style={{ padding: '16px' }}>
          <h2 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Interview Prep &amp; Personal Notes</h2>
          {mod.interviewQuestions.map((iq, i) => (
            <details key={i} style={{ marginBottom: '8px', fontSize: 'var(--text-caption)' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{iq.question}</summary>
              <p style={{ margin: '6px 0 0' }}>{iq.answer}</p>
            </details>
          ))}
          <label style={{ display: 'block', marginTop: '12px', fontSize: 'var(--text-caption)', fontWeight: 700 }}>
            Personal Notes (saved locally):
            <textarea
              className="field-input"
              rows={3}
              value={state.notes[mod.id] ?? ''}
              onChange={(e) => saveNote(mod.id, e.target.value)}
              placeholder="Write your notes for this module..."
              style={{ marginTop: '4px' }}
            />
          </label>
          <div style={{ marginTop: '10px', fontSize: 'var(--text-caption)' }}>
            <strong>Authoritative References:</strong>{' '}
            {mod.authoritativeLinks.map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline', marginRight: '10px' }}>
                {l.title} ({l.source})
              </a>
            ))}
          </div>
        </div>
      </section>

      <OfflineTutor module={mod} />

      <nav aria-label="Module sequence navigation" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <Link href="/modules" className="btn-secondary">← All 120 Modules</Link>
        {mod.nextModuleSlug && (
          <Link href={`/modules/${mod.nextModuleSlug}`} className="btn-primary">
            Next Module →
          </Link>
        )}
      </nav>
    </article>
  );
}
