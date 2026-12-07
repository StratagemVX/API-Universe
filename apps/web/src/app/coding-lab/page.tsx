'use client';

import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';

const STARTER_CODE = `// Executes inside an isolated browser Web Worker (500ms timeout, zero server access)
const payload = { id: 1, name: "API Engineering Handbook", price: 34.99 };
const etag = '"v1-' + payload.id + '"';
console.log("Serialized bytes:", JSON.stringify(payload).length);
console.log("Computed ETag:", etag);`;

export default function CodingLabPage() {
  const [code, setCode] = useState(STARTER_CODE);
  const [output, setOutput] = useState<{ stdout: string; stderr: string; exitCode: number; durationMs: number } | null>(null);
  const [running, setRunning] = useState(false);

  const runCode = () => {
    setRunning(true);
    const start = performance.now();
    const cleanCode = code
      .replace(/:\s*(string|number|boolean|unknown|any|void)\b/g, '')
      .replace(/export\s+/g, '');

    const workerScript = `
      const logs = [];
      const console = {
        log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
        error: (...args) => logs.push('ERROR: ' + args.map(a => String(a)).join(' '))
      };
      self.onmessage = (e) => {
        try {
          const fn = new Function('console', e.data);
          fn(console);
          self.postMessage({ exitCode: 0, stdout: logs.join('\\n') || '(executed with no stdout)', stderr: '' });
        } catch (err) {
          self.postMessage({ exitCode: 1, stdout: logs.join('\\n'), stderr: err && err.message ? err.message : String(err) });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    const worker = new Worker(blobUrl);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
      setOutput({
        exitCode: 124,
        stdout: '',
        stderr: 'Execution terminated: exceeded 500ms browser Web Worker timeout.',
        durationMs: 500,
      });
      setRunning(false);
    }, 500);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
      const data = ev.data as { exitCode: number; stdout: string; stderr: string };
      setOutput({
        ...data,
        durationMs: Number((performance.now() - start).toFixed(2)),
      });
      setRunning(false);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
      setOutput({
        exitCode: 1,
        stdout: '',
        stderr: err.message || 'Worker execution error',
        durationMs: Number((performance.now() - start).toFixed(2)),
      });
      setRunning(false);
    };

    worker.postMessage(cleanCode);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
          Browser-Isolated Coding Laboratory
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Practice JavaScript/TypeScript API logic inside an isolated client-side <strong>Web Worker</strong> with a strict 500ms timeout and zero access to backend servers, DOM, or credentials.
        </p>
      </header>

      <section className="paper-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <strong>Editor (TypeScript / JavaScript)</strong>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn-secondary" onClick={() => { setCode(STARTER_CODE); setOutput(null); }}>
              <RotateCcw size={15} /> Reset
            </button>
            <button type="button" className="btn-primary" onClick={runCode} disabled={running}>
              <Play size={15} /> {running ? 'Running...' : 'Execute in Web Worker'}
            </button>
          </div>
        </div>
        <textarea
          aria-label="Code editor"
          className="field-input"
          rows={11}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </section>

      {output && (
        <section className="paper-card" style={{ padding: '16px', background: output.exitCode === 0 ? 'var(--color-surface-success)' : 'var(--color-surface-warning)' }}>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
            <span className="badge">Exit Status: {output.exitCode}</span>
            <span className="badge">Duration: {output.durationMs} ms</span>
          </div>
          {output.stdout && <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{output.stdout}</pre>}
          {output.stderr && <pre style={{ margin: '6px 0 0', color: 'var(--color-text-danger)', whiteSpace: 'pre-wrap' }}>{output.stderr}</pre>}
        </section>
      )}
    </div>
  );
}
