import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from './env.js';
import { Membership } from '../modules/groups/membership.model.js';

let io = null;

// Read the "token" cookie from the raw Cookie header sent during WebSocket handshake
function extractTokenFromCookies(cookieHeader = '') {
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [key, ...rest] = part.trim().split('=');
    if (key === 'token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  // 1. Authenticate every WebSocket connection using the same httpOnly JWT cookie
  io.use((socket, next) => {
    const token = extractTokenFromCookies(socket.handshake.headers.cookie);
    if (!token) {
      return next(new Error('Unauthorized: missing token'));
    }

    try {
      const payload = jwt.verify(token, env.jwtSecret);
      socket.userId = payload.userId;
      next();
    } catch {
      next(new Error('Unauthorized: invalid token'));
    }
  });

  // 2. Authorize room joins so users can only listen to groups they belong to
  io.on('connection', (socket) => {
    socket.on('join-group', async (groupId) => {
      if (!mongoose.isValidObjectId(groupId)) return;

      const isMember = await Membership.exists({
        group: groupId,
        user: socket.userId,
        status: { $ne: 'pending' },
      });

      if (isMember) {
        socket.join(`group:${groupId}`);
      }
    });

    socket.on('leave-group', (groupId) => {
      socket.leave(`group:${groupId}`);
    });
  });

  console.log('Socket.io initialized');
  return io;
}

// Broadcast a lightweight refresh signal to everyone currently viewing this group
export function emitGroupUpdate(groupId, reason) {
  if (!io) return;
  io.to(`group:${groupId}`).emit('group:updated', {
    groupId: groupId.toString(),
    reason,
    timestamp: Date.now(),
  });
}
