'use client';

import React, { useRef, useState } from 'react';
import { Play, Save, Square, Trash2 } from 'lucide-react';
import { API_BASE_URL, executeApiRequest, type ExecutedResponse } from '@/lib/api';
import { useLearner } from './LearnerProvider';

export function ApiPlaygroundClient({
  initialMethod = 'GET',
  initialUrl = '{{baseUrl}}/api/v1/products',
  initialHeaders = { Accept: 'application/json' },
  initialBody = '',
}: {
  initialMethod?: string;
  initialUrl?: string;
  initialHeaders?: Record<string, string>;
  initialBody?: string;
}) {
  const { state, savePlaygroundRequest, addHistoryItem, setEnvVar } = useLearner();
  const [method, setMethod] = useState(initialMethod);
  const [url, setUrl] = useState(initialUrl);
  const [headersText, setHeadersText] = useState(JSON.stringify(initialHeaders, null, 2));
  const [bodyText, setBodyText] = useState(initialBody);
  const [timeoutMs, setTimeoutMs] = useState(5000);
  const [expectedStatus, setExpectedStatus] = useState('200');
  const [reqTab, setReqTab] = useState<'headers' | 'body' | 'auth' | 'assert' | 'env'>('headers');
  const [resTab, setResTab] = useState<'formatted' | 'raw' | 'headers' | 'curl'>('formatted');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ExecutedResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const resolveVars = (input: string) => {
    let out = input;
    for (const [k, v] of Object.entries(state.envVars)) {
      out = out.replaceAll(`{{${k}}}`, v);
    }
    return out;
  };

  const handleSend = async () => {
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    let parsedHeaders: Record<string, string> = {};
    try {
      parsedHeaders = headersText.trim() ? (JSON.parse(resolveVars(headersText)) as Record<string, string>) : {};
    } catch {
      parsedHeaders = {};
    }

    const resolvedUrl = resolveVars(url);
    const resolvedBody = resolveVars(bodyText);
    const res = await executeApiRequest({
      method,
      urlOrPath: resolvedUrl,
      headers: parsedHeaders,
      body: resolvedBody,
      timeoutMs,
      signal: controller.signal,
    });

    setResponse(res);
    setLoading(false);
    addHistoryItem({
      id: `${Date.now()}`,
      method,
      url: resolvedUrl,
      status: res.status,
      durationMs: res.durationMs,
      executedAt: new Date().toISOString(),
    });
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setLoading(false);
  };

  const handleSave = () => {
    let parsedHeaders: Record<string, string> = {};
    try {
      parsedHeaders = JSON.parse(headersText || '{}');
    } catch {
      parsedHeaders = {};
    }
    savePlaygroundRequest({
      id: `req-${Date.now()}`,
      name: `${method} ${url.replace('{{baseUrl}}', '')}`,
      method,
      url,
      headers: parsedHeaders,
      body: bodyText,
      savedAt: new Date().toISOString(),
    });
  };

  const resolvedUrlForCurl = resolveVars(url).startsWith('http')
    ? resolveVars(url)
    : `${API_BASE_URL}${resolveVars(url)}`;

  const curlCommand = `curl -i -X ${method} "${resolvedUrlForCurl}"${
    bodyText.trim() && !['GET', 'HEAD'].includes(method) ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyText.replace(/\n/g, ' ')}'` : ''
  }`;

  const assertionPassed =
    response && expectedStatus.trim() ? response.status === Number(expectedStatus.trim()) : null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 260px) minmax(0, 1fr)', gap: '16px' }} className="playground-grid">
      {/* Sidebar: Collections & History */}
      <aside className="paper-card" style={{ padding: '12px', alignSelf: 'start' }}>
        <div style={{ fontWeight: 700, fontSize: 'var(--text-label)', marginBottom: '8px' }}>Saved Collection</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
          {state.savedRequests.map((item) => (
            <button
              key={item.id}
              type="button"
              className="btn-secondary"
              style={{ justifyContent: 'flex-start', minHeight: '36px', padding: '6px 8px', textAlign: 'left', overflow: 'hidden' }}
              onClick={() => {
                setMethod(item.method);
                setUrl(item.url);
                setHeadersText(JSON.stringify(item.headers, null, 2));
                setBodyText(item.body);
              }}
            >
              <span className="badge" style={{ background: 'var(--color-surface-processing)', marginRight: '6px' }}>{item.method}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-caption)' }}>{item.name}</span>
            </button>
          ))}
        </div>

        <div style={{ fontWeight: 700, fontSize: 'var(--text-label)', marginBottom: '8px' }}>Recent History</div>
        {state.history.length === 0 ? (
          <p style={{ fontSize: 'var(--text-caption)', color: 'var(--color-text-secondary)' }}>No requests executed yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {state.history.slice(0, 8).map((h) => (
              <li key={h.id} style={{ fontSize: 'var(--text-caption)', padding: '4px 6px', background: 'var(--color-background-primary)', border: '1px solid var(--color-border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <strong>{h.method}</strong> {h.status} · {h.durationMs}ms
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* Main Editor & Response */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
        <div className="paper-card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <select
              aria-label="HTTP Method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="field-input"
              style={{ width: '120px', fontWeight: 700 }}
            >
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <input
              aria-label="Request URL"
              type="text"
              className="field-input"
              style={{ flex: 1, minWidth: '200px' }}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="{{baseUrl}}/api/v1/products"
            />

            {loading ? (
              <button type="button" className="btn-danger" onClick={handleCancel}>
                <Square size={15} /> Cancel
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={handleSend}>
                <Play size={15} /> Send
              </button>
            )}

            <button type="button" className="btn-secondary" onClick={handleSave}>
              <Save size={15} /> Save
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            {(['headers', 'body', 'auth', 'assert', 'env'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className="btn-secondary"
                style={{
                  minHeight: '34px',
                  padding: '4px 10px',
                  background: reqTab === t ? 'var(--color-surface-positive)' : 'var(--color-surface-neutral)',
                }}
                onClick={() => setReqTab(t)}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>

          {reqTab === 'headers' && (
            <textarea
              aria-label="Request Headers JSON"
              className="field-input"
              rows={5}
              value={headersText}
              onChange={(e) => setHeadersText(e.target.value)}
            />
          )}

          {reqTab === 'body' && (
            <textarea
              aria-label="Request Body"
              className="field-input"
              rows={7}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder='{"name": "Book", "category": "books", "price": 24, "stock": 10}'
            />
          )}

          {reqTab === 'auth' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: 'var(--text-caption)' }}>
                Bearer Token (&#123;&#123;token&#125;&#125; env variable):
                <input
                  type="text"
                  className="field-input"
                  value={state.envVars.token ?? ''}
                  onChange={(e) => setEnvVar('token', e.target.value)}
                  placeholder="Paste JWT from /api/v1/auth/login"
                />
              </label>
              <button
                type="button"
                className="btn-secondary"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setHeadersText(JSON.stringify({ Accept: 'application/json', Authorization: 'Bearer {{token}}' }, null, 2))}
              >
                Inject Authorization: Bearer &#123;&#123;token&#125;&#125; Header
              </button>
            </div>
          )}

          {reqTab === 'assert' && (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: 'var(--text-caption)' }}>
                Expected HTTP Status:
                <input type="text" className="field-input" value={expectedStatus} onChange={(e) => setExpectedStatus(e.target.value)} />
              </label>
              <label style={{ fontSize: 'var(--text-caption)' }}>
                Timeout (ms):
                <input type="number" className="field-input" value={timeoutMs} onChange={(e) => setTimeoutMs(Number(e.target.value) || 5000)} />
              </label>
            </div>
          )}

          {reqTab === 'env' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: 'var(--text-caption)' }}>
                baseUrl:
                <input type="text" className="field-input" value={state.envVars.baseUrl ?? ''} onChange={(e) => setEnvVar('baseUrl', e.target.value)} />
              </label>
            </div>
          )}
        </div>

        {/* Real Response Viewer */}
        <div className="paper-card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong>Response</strong>
              {response && (
                <>
                  <span
                    className="badge"
                    style={{
                      background: response.status >= 200 && response.status < 300 ? 'var(--color-surface-success)' : 'var(--color-surface-warning)',
                      color: response.status >= 400 || response.status === 0 ? 'var(--color-text-danger)' : 'var(--color-text-primary)',
                    }}
                  >
                    {response.status} {response.statusText}
                  </span>
                  <span className="badge">{response.durationMs} ms</span>
                  <span className="badge">{response.sizeBytes} bytes</span>
                  {assertionPassed !== null && (
                    <span className="badge" style={{ background: assertionPassed ? 'var(--color-surface-positive)' : 'var(--color-surface-warning)' }}>
                      Assert {expectedStatus}: {assertionPassed ? 'PASS' : 'FAIL'}
                    </span>
                  )}
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              {(['formatted', 'raw', 'headers', 'curl'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: '32px', padding: '4px 8px', background: resTab === t ? 'var(--color-surface-processing)' : undefined }}
                  onClick={() => setResTab(t)}
                >
                  {t}
                </button>
              ))}
              {response && (
                <button type="button" aria-label="Clear response" className="btn-secondary" style={{ minHeight: '32px', padding: '4px 8px' }} onClick={() => setResponse(null)}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>

          {!response ? (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-label)' }}>
              Click <strong>Send</strong> to execute a real HTTP request against the educational backend ({API_BASE_URL || 'same-origin /api'}).
            </p>
          ) : resTab === 'curl' ? (
            <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-label)' }}>
              {curlCommand}
            </pre>
          ) : resTab === 'headers' ? (
            <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-label)' }}>
              {JSON.stringify(response.headers, null, 2)}
            </pre>
          ) : resTab === 'raw' ? (
            <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-label)' }}>
              {response.error ?? (response.body || '(empty body)')}
            </pre>
          ) : (
            <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-label)' }}>
              {response.error
                ? response.error
                : response.parsedJson !== null
                  ? JSON.stringify(response.parsedJson, null, 2)
                  : response.body || '(empty body)'}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
