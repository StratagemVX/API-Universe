import http from 'node:http';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { createApp } from './app.js';
import { createDatabase } from './db.js';

const PORT = Number(process.env.PORT ?? 4000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = process.env.SQLITE_PATH ?? path.join(DATA_DIR, 'api-universe.sqlite');

const db = createDatabase(DB_PATH);
const ctx = createApp({ db });
const server = http.createServer(ctx.app);

const wss = new WebSocketServer({ server, path: '/ws' });

function broadcastWs(payload: unknown) {
  const msg = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

ctx.broadcastWs = broadcastWs;

wss.on('connection', (socket) => {
  socket.send(
    JSON.stringify({
      type: 'system.connected',
      payload: { message: 'Connected to API Universe WebSocket Server (/ws)', ts: new Date().toISOString() },
    })
  );

  socket.on('message', (raw) => {
    try {
      const parsed = JSON.parse(raw.toString()) as { type?: string; room?: string; sender?: string; text?: string };
      if (parsed.type === 'ping') {
        socket.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
        return;
      }
      const text = typeof parsed.text === 'string' ? parsed.text.slice(0, 500) : '';
      const sender = typeof parsed.sender === 'string' ? parsed.sender.slice(0, 60) : 'Anonymous';
      const room = typeof parsed.room === 'string' ? parsed.room.slice(0, 40) : 'general';
      if (text) {
        const now = new Date().toISOString();
        const info = db
          .prepare('INSERT INTO messages (room, sender, text, created_at) VALUES (?, ?, ?, ?)')
          .run(room, sender, text, now);
        const saved = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);
        broadcastWs({ type: 'chat.message', payload: saved });
      }
    } catch {
      socket.send(JSON.stringify({ type: 'error', message: 'Invalid JSON frame' }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`API Universe backend listening on http://localhost:${PORT} (WS: ws://localhost:${PORT}/ws)`);
});

process.on('SIGTERM', () => {
  wss.close();
  server.close(() => {
    db.close();
    process.exit(0);
  });
});
