'use client';

import React, { useRef, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';

const WS_CLOSE_LABELS: Record<number, string> = {
  1000: 'Normal Closure',
  1001: 'Going Away',
  1002: 'Protocol Error',
  1003: 'Unsupported Data',
  1005: 'No Status Received',
  1006: 'Abnormal Closure (connection dropped or /ws upgrade unavailable)',
  1008: 'Policy Violation',
  1011: 'Internal Error',
};

function describeWsCloseCode(code: number, reason?: string): string {
  const std = WS_CLOSE_LABELS[code] ?? 'Unknown Close Code';
  return reason ? `${std} — ${reason}` : std;
}

export default function WebSocketLabPage() {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'open' | 'closed' | 'error'>('idle');
  const [messages, setMessages] = useState<string[]>([]);
  const [text, setText] = useState('Hello from WebSocket Lab!');
  const wsRef = useRef<WebSocket | null>(null);

  const connect = () => {
    const base = API_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4000');
    const wsUrl = base.replace(/^http/, 'ws') + '/ws';
    setStatus('connecting');
    setMessages((m) => [`[CONNECTING] Attempting RFC 6455 handshake to ${wsUrl}...`, ...m]);

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.onopen = () => {
        setStatus('open');
        setMessages((m) => [`[OPEN] Connected to ${wsUrl} (101 Switching Protocols)`, ...m]);
      };
      ws.onmessage = (ev) => {
        setMessages((m) => [`[RECV] ${ev.data}`, ...m]);
      };
      ws.onerror = () => {
        setStatus('error');
        setMessages((m) => [`[ERROR] WebSocket transport unavailable at ${wsUrl} (serverless hosts do not support persistent /ws upgrades; run apps/api locally for live WS).`, ...m]);
      };
      ws.onclose = (ev) => {
        setStatus(ev.code === 1000 ? 'closed' : 'error');
        setMessages((m) => [`[CLOSE] Code ${ev.code} (${describeWsCloseCode(ev.code, ev.reason)})`, ...m]);
      };
    } catch (err) {
      setStatus('error');
      setMessages((m) => [`[ERROR] ${(err as Error).message}`, ...m]);
    }
  };

  const sendMsg = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const payload = JSON.stringify({ room: 'general', sender: 'Learner', text });
    wsRef.current.send(payload);
    setMessages((m) => [`[SENT] ${payload}`, ...m]);
  };

  const disconnect = () => {
    wsRef.current?.close(1000, 'User closed');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>WebSocket &amp; Real-Time Laboratory</h1>
          <span
            className="badge"
            style={{
              background:
                status === 'open'
                  ? 'var(--color-surface-positive)'
                  : status === 'error'
                    ? 'var(--color-surface-warning)'
                    : 'var(--color-surface-neutral)',
            }}
          >
            State: {status.toUpperCase()}
          </span>
        </div>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Open an RFC 6455 WebSocket connection to <code>/ws</code>, exchange full-duplex JSON frames, and observe accurate close codes (1000 Normal vs. 1006 Abnormal Closure).
        </p>
        <div
          className="paper-panel"
          style={{ marginTop: '10px', padding: '10px 12px', fontSize: 'var(--text-caption)', background: 'var(--color-surface-neutral)' }}
        >
          <strong>Environment Availability:</strong>{' '}
          {API_BASE_URL
            ? `Targeting configured API base (${API_BASE_URL.replace(/^http/, 'ws')}/ws).`
            : 'Running on same-origin serverless/static host — persistent WebSocket upgrades (/ws) require running the local Node.js backend (`npm run dev` on port 4000). On serverless hosts, Connect will report 1006 Abnormal Closure.'}
        </div>
      </header>
      <section className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary" onClick={connect} disabled={status === 'open' || status === 'connecting'}>
            {status === 'error' ? 'Retry Connect' : 'Connect WebSocket'}
          </button>
          <button type="button" className="btn-danger" onClick={disconnect} disabled={status !== 'open'}>
            Close (1000)
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input aria-label="WebSocket message" className="field-input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className="btn-secondary" onClick={sendMsg} disabled={status !== 'open'}>Send Frame</button>
        </div>
        <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', minHeight: '160px', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
          {messages.length ? messages.join('\n') : 'Click Connect WebSocket to start.'}
        </pre>
      </section>
    </div>
  );
}
