import { WebSocketServer } from 'ws';
import Redis from 'ioredis';
import { Ball } from '../models/Ball.js';
import { env } from '../config/env.js';

const matchRooms = new Map(); // matchId -> Set<WebSocket>
let pubClient = null;
let subClient = null;

function addClientToRoom(matchId, ws) {
  if (!matchRooms.has(matchId)) {
    matchRooms.set(matchId, new Set());
  }
  matchRooms.get(matchId).add(ws);
}

function removeClientFromRoom(matchId, ws) {
  const room = matchRooms.get(matchId);
  if (!room) return;
  room.delete(ws);
  if (room.size === 0) matchRooms.delete(matchId);
}

function localBroadcast(matchId, payload) {
  const room = matchRooms.get(matchId);
  if (!room) return;
  const message = JSON.stringify(payload);
  for (const client of room) {
    if (client.readyState === 1) {
      client.send(message);
    }
  }
}

export function broadcastToMatch(matchId, payload) {
  if (pubClient) {
    pubClient.publish(`match:${matchId}`, JSON.stringify(payload)).catch(() => {
      localBroadcast(matchId, payload);
    });
  } else {
    localBroadcast(matchId, payload);
  }
}

export function initWebSocketHub(server) {
  if (env.redisUrl) {
    pubClient = new Redis(env.redisUrl);
    subClient = new Redis(env.redisUrl);
    subClient.psubscribe('match:*');
    subClient.on('pmessage', (_pattern, channel, message) => {
      const matchId = channel.replace('match:', '');
      try {
        localBroadcast(matchId, JSON.parse(message));
      } catch {
        // ignore malformed pub/sub message
      }
    });
  }

  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const matchId = url.searchParams.get('matchId') || 'demo';
      const sinceParam = url.searchParams.get('since');
      const since = sinceParam !== null ? Number(sinceParam) : 0;

      // Replay missed balls in order before joining live room
      if (!Number.isNaN(since) && since >= 0) {
        const missedBalls = await Ball.find({ matchId, seq: { $gt: since } })
          .sort({ seq: 1 })
          .lean();

        for (const b of missedBalls) {
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: 'ball', seq: b.seq, ball: b }));
          }
        }
      }

      addClientToRoom(matchId, ws);

      ws.on('close', () => {
        removeClientFromRoom(matchId, ws);
      });
    } catch (err) {
      console.error('[WS] Connection error:', err);
      ws.close();
    }
  });

  return wss;
}
