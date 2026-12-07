'use client';

import React, { useEffect, useState } from 'react';
import { API_BASE_URL, executeApiRequest, type ExecutedResponse } from '@/lib/api';

export default function GrpcLabPage() {
  const [proto, setProto] = useState('Loading inventory.proto...');
  const [productId, setProductId] = useState(1);
  const [res, setRes] = useState<ExecutedResponse | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/grpc/proto`).then((r) => r.text()).then(setProto).catch(() => null);
  }, []);

  const callUnary = async () => {
    setRes(await executeApiRequest({ method: 'POST', urlOrPath: '/api/grpc/inventory.InventoryService/GetStock', body: JSON.stringify({ productId }) }));
  };
  const callStream = async () => {
    setRes(await executeApiRequest({ method: 'GET', urlOrPath: '/api/grpc/inventory.InventoryService/WatchStock' }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <header className="paper-card" style={{ padding: '20px' }}>
        <h1 className="editorial-heading" style={{ margin: '0 0 8px', fontSize: '2rem' }}>gRPC & Protocol Buffers Laboratory</h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          Inspect the <code>inventory.proto</code> contract and invoke Connect-JSON over HTTP unary and streaming RPCs. (Browser transport uses Connect-JSON; binary Protobuf wire size is illustrative unless measured over HTTP/2 gRPC.)
        </p>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
        <div className="paper-card" style={{ padding: '16px' }}>
          <strong>inventory.proto (Proto3 Contract)</strong>
          <pre style={{ marginTop: '10px', padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>{proto}</pre>
        </div>
        <div className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontSize: 'var(--text-caption)' }}>
            Product ID:
            <input type="number" className="field-input" value={productId} onChange={(e) => setProductId(Number(e.target.value) || 1)} />
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary" onClick={callUnary}>Unary: GetStock</button>
            <button type="button" className="btn-secondary" onClick={callStream}>Server Stream: WatchStock</button>
          </div>
          <pre style={{ margin: 0, padding: '12px', background: 'var(--color-surface-code)', borderRadius: 'var(--radius-md)', overflowX: 'auto', fontSize: 'var(--text-caption)' }}>
            {res ? JSON.stringify(res.parsedJson ?? res.body, null, 2) : 'Invoke an RPC above.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
