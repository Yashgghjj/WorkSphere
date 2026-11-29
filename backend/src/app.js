const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const config = require('./config');
const prisma = require('./config/prisma');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./socket');
const { apiLimiter, authLimiter, sanitizeInput } = require('./middleware/security');

const app = express();
const server = http.createServer(app);

// 1. Security & Core Middlewares
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, or same-origin)
    if (!origin) return callback(null, true);
    if (config.cors.origin.indexOf(origin) !== -1 || origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cookie']
}));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sanitizeInput);

// Apply rate limiters
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api', apiLimiter);

// 2. Health & Status Check Endpoint
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      database: 'connected',
      engine: 'PostgreSQL 16.1 with Prisma ORM',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'degraded',
      database: 'disconnected',
      error: error.message
    });
  }
});

// 3. Mount All RESTful API Routes
app.use('/api', apiRoutes);

// 4. Attach Socket.IO
initSocket(server);

// 5. Global Centralized Error Handler
app.use(errorHandler);

module.exports = { app, server };
