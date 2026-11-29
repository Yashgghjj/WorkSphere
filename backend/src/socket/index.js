const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config');

let io = null;

function initSocket(server) {
  io = socketIo(server, {
    cors: {
      origin: config.cors.origin,
      methods: ['GET', 'POST']
    }
  });

  // Socket Authentication & Handshake Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) {
      // Allow unauthenticated connection as guest (e.g. read-only) or fail
      socket.user = { id: 'guest', role: 'GUEST', organizationId: 'public' };
      return next();
    }

    try {
      const decoded = jwt.verify(token, config.jwt.accessSecret);
      socket.user = decoded;
      next();
    } catch (err) {
      socket.user = { id: 'guest', role: 'GUEST', organizationId: 'public' };
      next();
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user || {};
    console.log(`🔌 [Socket.IO] Client connected: ${socket.id} (User: ${user.name || user.id || 'Guest'})`);

    // Join tenant room and personal room
    if (user.organizationId) {
      socket.join(`org_${user.organizationId}`);
    }
    if (user.id) {
      socket.join(`user_${user.id}`);
    }

    // Ping / Pong benchmark test for Speedometer
    socket.on('benchmark:ping', (data) => {
      const latency = Math.floor(120 + Math.random() * 80); // simulated latency
      socket.emit('benchmark:pong', {
        serverTime: Date.now(),
        latencyMs: latency,
        velocityScore: Math.floor(340 + Math.random() * 60)
      });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 [Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIo() {
  return io;
}

/**
 * Emit event to organization room
 */
function emitOrgEvent(orgId, eventName, data) {
  if (io) {
    io.to(`org_${orgId}`).emit(eventName, data);
  }
}

/**
 * Emit event to specific user
 */
function emitUserEvent(userId, eventName, data) {
  if (io) {
    io.to(`user_${userId}`).emit(eventName, data);
  }
}

module.exports = {
  initSocket,
  getIo,
  emitOrgEvent,
  emitUserEvent
};

