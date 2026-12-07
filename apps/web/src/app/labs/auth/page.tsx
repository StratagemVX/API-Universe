'use client';

import React, { useState } from 'react';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';

export default function AuthLabPage() {
  const [email, setEmail] = useState('student@apiuniverse.dev');
  const [password, setPassword] = useState('Password123!');
  const [tokens, setTokens] = useState<{ accessToken?: string; refreshToken?: string }>({});
  const [res, setRes] = useState<ExecutedResponse | null>(null);

  const login = async () => {
    const out = await executeApiRequest({ method: 'POST', urlOrPath: '/api/v1/auth/login', body: JSON.stringify({ email, password }) });
    setRes(out);
    if (out.parsedJson && typeof out.parsedJson === 'object') {
      const p = out.parsedJson as { accessToken?: string; refreshToken?: string };
      setTokens({ accessToken: p.accessToken, refreshToken: p.refreshToken });
    }
  };

  const callMe = async () => {
    setRes(await executeApiRequest({ method: 'GET', urlOrPath: '/api/v1/users/me', headers: tokens.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {} }));
  };

  const callAdmin = async () => {
    setRes(await executeApiRequest({ method: 'GET', urlOrPath: '/api/v1/admin/audit', headers: tokens.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {} }));
  };

  const rotateRefresh = async () => {
    const out = await executeApiRequest({ method: 'POST', urlOrPath: '/api/v1/auth/refresh', body: JSON.stringify({ refreshToken: tokens.refreshToken ?? '' }) });
    setRes(out);
    if (out.parsedJson && typeof out.parsedJson === 'object') {
      const p = out.parsedJson as { accessToken?: string; refreshToken?: string };
      if (p.accessToken) setTokens({ accessToken: p.accessToken, refreshToken: p.refreshToken });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Authentication, JWT & RBAC Laboratory</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Sign in with demo accounts (<code>student@apiuniverse.dev</code> or <code>admin@apiuniverse.dev</code> / <code>AdminPass123!</code>), test Bearer JWTs, rotate refresh tokens, and verify 401 vs 403 RBAC.
        </p>
      </header>
      <section className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input className="field-input" style={{ flex: 1 }} value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field-input" style={{ flex: 1 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="btn-primary" onClick={login}>1. Login</button>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={callMe}>2. GET /users/me (AuthN)</button>
          <button type="button" className="btn-secondary" onClick={callAdmin}>3. GET /admin/audit (RBAC 403/200)</button>
          <button type="button" className="btn-secondary" onClick={rotateRefresh}>4. Rotate Refresh Token</button>
        </div>
        {res && (
          <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {`HTTP ${res.status} ${res.statusText}\n\n${JSON.stringify(res.parsedJson ?? res.body, null, 2)}`}
          </pre>
        )}
      </section>
    </div>
  );
}
