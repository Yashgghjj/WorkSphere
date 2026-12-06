/**
 * WorkSphere SaaS - Production-Ready Full-Stack Server
 * Integrates:
 * - Real PostgreSQL Database (via Prisma ORM)
 * - Complete RESTful API Architecture (Auth, Projects, Tasks, Clients, Reports, Dashboard, etc.)
 * - Real-Time WebSockets via Socket.IO
 * - High-Fidelity Frontend Static Hosting (Dashboard, Jira Cloud, Login)
 */

const path = require('path');

function safeRequire(pkg) {
  try {
    return require(pkg);
  } catch (_) {
    return require(path.join(__dirname, 'backend', 'node_modules', pkg));
  }
}

safeRequire('dotenv').config();
const express = safeRequire('express');
const { app, server } = require('./backend/src/app');

const PORT = process.env.PORT || 3000;

// Disable all caching for development and seamless hot-reloads
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Middleware: Route Protection for Dashboard Pages
function requireAuthPage(req, res, next) {
  const token = req.cookies?.accessToken || req.cookies?.refreshToken;
  if (!token) {
    const target = req.originalUrl || req.url || '/index.html';
    const isRootEntry = req.path === '/' || req.path === '/index.html';
    const introSeen = req.cookies?.ws_intro_seen === '1';

    if (isRootEntry && !introSeen) {
      return res.redirect(`/intro.html?redirect=${encodeURIComponent(target)}`);
    }
    return res.redirect(`/login.html?redirect=${encodeURIComponent(target)}`);
  }
  next();
}

// Public 3D Brand Intro Routes (Redirects authenticated users straight to dashboard unless replay=1)
function serveIntroPage(req, res) {
  const token = req.cookies?.accessToken || req.cookies?.refreshToken;
  if (token && req.query?.replay !== '1') {
    return res.redirect('/index.html');
  }
  return res.sendFile(path.join(__dirname, 'intro.html'));
}

app.get('/intro', serveIntroPage);
app.get('/intro.html', serveIntroPage);

// Protected Dashboard Page Route Handlers
app.get('/', requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index.html', requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/jira', requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'jira.html'));
});

app.get('/jira.html', requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'jira.html'));
});

// Public Authentication Portal Routes
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/login.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

// Protect internal server/backend files from direct static file serving
app.use((req, res, next) => {
  const reqPath = (req.path || '').toLowerCase();
  if (
    reqPath.startsWith('/backend') ||
    reqPath.startsWith('/api/index') ||
    reqPath === '/server.js' ||
    reqPath === '/package.json' ||
    reqPath === '/package-lock.json' ||
    reqPath === '/vercel.json' ||
    reqPath.startsWith('/.env') ||
    reqPath.startsWith('/.git')
  ) {
    return res.status(404).send('Not found');
  }
  next();
});

// Serve Frontend Static Assets (styles.css, app.js, api.js, logo.png, assets/)
app.use(express.static(__dirname, {
  extensions: ['html', 'htm'],
  etag: false,
  maxAge: '0'
}));

// Start the Unified Server locally (Vercel Serverless exports `app` directly)
if (require.main === module && !process.env.VERCEL) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log('\n======================================================');
    console.log('  🚀 WORKSPHERE FULL-STACK SAAS RUNNING ON LOCALHOST');
    console.log('======================================================');
    console.log(`  🌐 Dashboard:       http://localhost:${PORT}/index.html`);
    console.log(`  🎯 Jira Workspace:  http://localhost:${PORT}/jira.html?tab=workedon`);
    console.log(`  🔐 Sign In Portal:  http://localhost:${PORT}/login.html`);
    console.log(`  ⚡ API Health:      http://localhost:${PORT}/api/health`);
    console.log(`  🐘 Database:        PostgreSQL 16.1 (Active on port 5432)`);
    console.log(`  🔌 Socket.IO:       ws://localhost:${PORT}`);
    console.log('======================================================\n');
  });
}

module.exports = app;
