'use client';

import React, { useEffect, useState } from 'react';
import { API_BASE_URL, executeApiRequest } from '@/lib/api';

interface WebhookDelivery {
  id?: string | number;
  event?: string;
  target?: string;
  status?: number | string;
  signature?: string;
  deliveredAt?: string;
  [key: string]: unknown;
}

export default function WebhooksLabPage() {
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [event, setEvent] = useState('order.paid');

  const load = async () => {
    const r = await fetch(`${API_BASE_URL}/api/v1/webhooks/deliveries`);
    if (r.ok) {
      const json = (await r.json()) as { data: WebhookDelivery[] };
      setDeliveries(json.data);
    }
  };

  useEffect(() => { load(); }, []);

  const dispatch = async () => {
    await executeApiRequest({
      method: 'POST',
      urlOrPath: '/api/v1/webhooks/dispatch',
      body: JSON.stringify({ event, target: 'sandbox-receiver', payload: { orderId: 1, ts: new Date().toISOString() } }),
    });
    await load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>Webhook &amp; HMAC Signature Laboratory</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Dispatch signed HMAC-SHA256 webhook events to the internal sandbox receiver and inspect labeled delivery records.
        </p>
      </header>
      <section className="paper-card" style={{ padding: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input aria-label="Webhook event name" className="field-input" style={{ flex: 1 }} value={event} onChange={(e) => setEvent(e.target.value)} />
        <button type="button" className="btn-primary" onClick={dispatch}>Dispatch Signed Webhook</button>
      </section>
      <section className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <strong>Delivery History ({deliveries.length})</strong>
        {deliveries.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            No webhook deliveries recorded yet. Enter an event name above and click Dispatch Signed Webhook to test the internal receiver.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {deliveries.map((d, idx) => (
              <div key={String(d.id ?? idx)} className="paper-panel" style={{ padding: '10px', fontSize: 'var(--text-caption)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '4px' }}>
                  <strong>Event: {String(d.event ?? 'unknown')}</strong>
                  <span className="badge" style={{ background: 'var(--color-surface-positive)' }}>
                    Status: {String(d.status ?? '200 Delivered')}
                  </span>
                </div>
                <div>Target: <code>{String(d.target ?? 'sandbox-receiver')}</code></div>
                {d.signature && <div>HMAC-SHA256: <code>{String(d.signature).slice(0, 32)}...</code></div>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
