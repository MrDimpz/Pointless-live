import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import type { PublicRoomSnapshot, RemotePlayerInfo } from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LiveRoom {
  code: string;
  hostSocketId: string;
  createdAt: number;
  players: Map<string, RemotePlayerInfo & { socketId: string }>;
  latestSnapshot: PublicRoomSnapshot | null;
}

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rooms = new Map<string, LiveRoom>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `PL${Math.floor(10 + Math.random() * 89)}`;
}

function serializePlayers(room: LiveRoom): RemotePlayerInfo[] {
  return Array.from(room.players.values()).map(({ id, name, avatarColor, connected }) => ({
    id,
    name,
    avatarColor,
    connected,
  }));
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      playerCount: room.players.size,
      phase: room.latestSnapshot?.phase ?? 'SETUP',
    });
  });

  io.on('connection', (socket) => {
    socket.on(
      'room:create',
      (
        payload: { existingCode?: string } | undefined,
        ack?: (res: { ok: boolean; code?: string; players?: RemotePlayerInfo[]; error?: string }) => void
      ) => {
        const requested = payload?.existingCode?.trim().toUpperCase();
        if (requested && rooms.has(requested)) {
          const existing = rooms.get(requested)!;
          existing.hostSocketId = socket.id;
          socket.join(requested);
          ack?.({ ok: true, code: requested, players: serializePlayers(existing) });
          return;
        }

        const code = generateRoomCode();
        const room: LiveRoom = {
          code,
          hostSocketId: socket.id,
          createdAt: Date.now(),
          players: new Map(),
          latestSnapshot: null,
        };
        rooms.set(code, room);
        socket.join(code);
        ack?.({ ok: true, code, players: [] });
      }
    );

    socket.on(
      'player:join',
      (
        payload: { code?: string; name?: string; playerId?: string; avatarColor?: string },
        ack?: (res: {
          ok: boolean;
          playerId?: string;
          code?: string;
          snapshot?: PublicRoomSnapshot | null;
          error?: string;
        }) => void
      ) => {
        const code = String(payload?.code || '').trim().toUpperCase();
        const rawName = String(payload?.name || '').trim().slice(0, 28);
        if (!code || !rooms.has(code)) {
          ack?.({ ok: false, error: 'Room code not found. Check the 4-letter code on the host screen.' });
          return;
        }
        if (!rawName) {
          ack?.({ ok: false, error: 'Enter your contestant name to join.' });
          return;
        }

        const room = rooms.get(code)!;
        const playerId =
          payload?.playerId && room.players.has(payload.playerId)
            ? payload.playerId
            : `remote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        const palette = ['#2563EB', '#7C3AED', '#0891B2', '#D97706', '#059669', '#DB2777'];
        const avatarColor =
          payload?.avatarColor || palette[room.players.size % palette.length];

        room.players.set(playerId, {
          id: playerId,
          name: rawName,
          avatarColor,
          connected: true,
          socketId: socket.id,
        });

        socket.join(code);
        socket.data.roomCode = code;
        socket.data.playerId = playerId;

        const players = serializePlayers(room);
        io.to(room.hostSocketId).emit('room:players_updated', { code, players });

        ack?.({
          ok: true,
          playerId,
          code,
          snapshot: room.latestSnapshot,
        });
      }
    );

    socket.on('host:sync_state', (payload: { code: string; snapshot: PublicRoomSnapshot }) => {
      const code = String(payload?.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room || room.hostSocketId !== socket.id) return;
      room.latestSnapshot = payload.snapshot;
      socket.to(code).emit('room:state', payload.snapshot);
    });

    socket.on(
      'player:submit_guess',
      (
        payload: { code?: string; playerId?: string; guess?: string; clueId?: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = String(payload?.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ack?.({ ok: false, error: 'Room closed.' });
          return;
        }
        const playerId = payload?.playerId || socket.data.playerId;
        const player = playerId ? room.players.get(playerId) : undefined;
        if (!player) {
          ack?.({ ok: false, error: 'You are not registered in this room.' });
          return;
        }
        const guess = String(payload?.guess || '').trim().slice(0, 80);
        if (!guess) {
          ack?.({ ok: false, error: 'Type an answer before submitting.' });
          return;
        }

        io.to(room.hostSocketId).emit('room:player_guess', {
          code,
          playerId: player.id,
          playerName: player.name,
          avatarColor: player.avatarColor,
          guess,
          clueId: payload?.clueId,
        });
        ack?.({ ok: true });
      }
    );

    socket.on(
      'player:pick_final_category',
      (payload: { code?: string; playerId?: string; questionId?: string }) => {
        const code = String(payload?.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room || !payload?.questionId) return;
        io.to(room.hostSocketId).emit('room:final_category_picked', {
          playerId: payload.playerId || socket.data.playerId,
          questionId: payload.questionId,
        });
      }
    );

    socket.on(
      'player:submit_final_answers',
      (
        payload: { code?: string; playerId?: string; answers?: [string, string, string] },
        ack?: (res: { ok: boolean }) => void
      ) => {
        const code = String(payload?.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room || !Array.isArray(payload?.answers)) {
          ack?.({ ok: false });
          return;
        }
        const cleaned: [string, string, string] = [
          String(payload.answers[0] || '').trim().slice(0, 80),
          String(payload.answers[1] || '').trim().slice(0, 80),
          String(payload.answers[2] || '').trim().slice(0, 80),
        ];
        io.to(room.hostSocketId).emit('room:final_answers_submitted', {
          playerId: payload.playerId || socket.data.playerId,
          answers: cleaned,
        });
        ack?.({ ok: true });
      }
    );

    socket.on('host:kick_player', (payload: { code: string; playerId: string }) => {
      const code = String(payload?.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room || room.hostSocketId !== socket.id) return;
      const target = room.players.get(payload.playerId);
      if (target) {
        io.to(target.socketId).emit('room:kicked', { code });
        room.players.delete(payload.playerId);
        io.to(room.hostSocketId).emit('room:players_updated', {
          code,
          players: serializePlayers(room),
        });
      }
    });

    socket.on('disconnect', () => {
      const code = socket.data.roomCode as string | undefined;
      const playerId = socket.data.playerId as string | undefined;
      if (code && playerId && rooms.has(code)) {
        const room = rooms.get(code)!;
        const player = room.players.get(playerId);
        if (player && player.socketId === socket.id) {
          player.connected = false;
          io.to(room.hostSocketId).emit('room:players_updated', {
            code,
            players: serializePlayers(room),
          });
        }
      }
    });
  });

  // Periodic cleanup of stale rooms older than 12 hours
  setInterval(() => {
    const cutoff = Date.now() - 12 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.createdAt < cutoff && room.players.size === 0) {
        rooms.delete(code);
      }
    }
  }, 30 * 60 * 1000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Pointless Live server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Pointless Live server:', err);
  process.exit(1);
});
