'use client';

import React, { useState } from 'react';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';

export default function SecurityLabPage() {
  const [res, setRes] = useState<ExecutedResponse | null>(null);

  const testSsrf = async () => {
    setRes(await executeApiRequest({
      method: 'POST',
      urlOrPath: '/api/v1/playground/execute',
      body: JSON.stringify({ method: 'GET', url: 'http://169.254.169.254/latest/meta-data/' }),
    }));
  };

  const testRateLimit = async () => {
    setRes(await executeApiRequest({ method: 'GET', urlOrPath: '/api/v1/debug/scenarios/rate-limit' }));
  };

  const testExecutableUpload = async () => {
    setRes(await executeApiRequest({
      method: 'POST',
      urlOrPath: '/api/v1/files/presign',
      body: JSON.stringify({ filename: 'test.exe', contentType: 'application/x-msdownload', sizeBytes: 1024 }),
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px', background: 'var(--color-surface-warning)' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>OWASP API Security Laboratory</h1>
        <p style={{ margin: 0 }}>
          Verify defensive controls against SSRF (API7), Unrestricted Resource Consumption (API4), and unsafe file uploads inside the isolated educational sandbox.
        </p>
      </header>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" className="btn-primary" onClick={testSsrf}>Test SSRF Metadata Block (403)</button>
        <button type="button" className="btn-secondary" onClick={testRateLimit}>Test Rate Limit Guard (429)</button>
        <button type="button" className="btn-secondary" onClick={testExecutableUpload}>Test Unsafe MIME Reject (400)</button>
      </div>
      {res && (
        <pre className="paper-card" style={{ padding: '16px', margin: 0, overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
          {`HTTP ${res.status} ${res.statusText}\n\n${JSON.stringify(res.parsedJson ?? res.body, null, 2)}`}
        </pre>
      )}
    </div>
  );
}
