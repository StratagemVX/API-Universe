'use client';

import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { CurriculumModule } from '@api-universe/curriculum';

export function OfflineTutor({ module }: { module: CurriculumModule }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string>(
    `Ask me about "${module.title}"—for example: "Explain simply", "Give an analogy", "Why did 401/403/404/409/412 fail?", or "Interview tip".`
  );

  const handleAsk = (prompt: string) => {
    const q = prompt.toLowerCase();
    if (q.includes('simple') || q.includes('beginner')) {
      setAnswer(`Simple Explanation: ${module.simpleExplanation}`);
    } else if (q.includes('analogy') || q.includes('example')) {
      setAnswer(`${module.analogy.title}: ${module.analogy.narrative}`);
    } else if (q.includes('fail') || q.includes('401') || q.includes('404') || q.includes('error')) {
      setAnswer(`Failure Handling: ${module.failureHandling}`);
    } else if (q.includes('interview')) {
      const iq = module.interviewQuestions[0];
      setAnswer(iq ? `Q: ${iq.question}\nA: ${iq.answer}` : module.formalDefinition);
    } else if (q.includes('mistake')) {
      const m = module.commonMistakes[0];
      setAnswer(m ? `Common Mistake: ${m.mistake}. Why: ${m.whyItFails}. Fix: ${m.fix}` : module.failureHandling);
    } else {
      setAnswer(
        `Developer Perspective: ${module.modes.developer}\n\nArchitect Perspective: ${module.modes.architect}`
      );
    }
  };

  return (
    <div style={{ marginTop: '16px' }}>
      <button type="button" className="btn-secondary" onClick={() => setOpen((o) => !o)}>
        <HelpCircle size={16} />
        <span>{open ? 'Hide Offline Curriculum Tutor' : 'Ask Offline Curriculum Tutor'}</span>
      </button>

      {open && (
        <div className="paper-panel" style={{ marginTop: '10px', padding: '14px', background: 'var(--color-surface-supporting)' }}>
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, marginBottom: '8px' }}>
            Deterministic Offline Tutor (No external AI key needed · Zero credentials transmitted)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => handleAsk('simple')}>
              Explain Simply
            </button>
            <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => handleAsk('analogy')}>
              Real-World Analogy
            </button>
            <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => handleAsk('mistake')}>
              Common Mistake
            </button>
            <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => handleAsk('fail')}>
              Why Requests Fail
            </button>
            <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 8px' }} onClick={() => handleAsk('interview')}>
              Interview Answer
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(question);
            }}
            style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}
          >
            <input
              type="text"
              className="field-input"
              placeholder="Ask about this lesson..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button type="submit" className="btn-primary">Ask</button>
          </form>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              margin: 0,
              padding: '10px',
              background: 'var(--color-background-primary)',
              border: '1px solid var(--color-border-default)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-label)',
            }}
          >
            {answer}
          </pre>
        </div>
      )}
    </div>
  );
}
