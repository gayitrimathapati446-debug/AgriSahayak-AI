import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDB } from './db.js';
import { seedDatabase } from './seedData.js';
import { SERVER_CONFIG, getSiteConfig } from './config.js';

import authRoutes, { validateJwtConfiguration } from './routes/auth.js';
import configRoutes from './routes/config.js';
import weatherRoutes from './routes/weather.js';
import cropRoutes from './routes/crops.js';
import soilRoutes from './routes/soil.js';
import irrigationRoutes from './routes/irrigation.js';
import marketRoutes from './routes/market.js';
import schemeRoutes from './routes/schemes.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';
import locationRoutes from './routes/locations.js';
import growthStageRoutes from './routes/growthStageRoutes.js';
import { warmIndiaMetarsBackground } from './services/weatherService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const app = express();
const PORT = SERVER_CONFIG.port;
const IS_PROD = SERVER_CONFIG.isProd;

if (SERVER_CONFIG.trustProxy) {
  app.set('trust proxy', SERVER_CONFIG.trustProxy);
}

// Disable Express fingerprinting header
app.disable('x-powered-by');

const allowedOrigins = [
  ...SERVER_CONFIG.corsOrigins,
  ...(process.env.RENDER_EXTERNAL_URL ? [process.env.RENDER_EXTERNAL_URL.trim().replace(/\/+$/, '')] : [])
];
const extraConnectSrc = SERVER_CONFIG.corsOrigins.length > 0 ? ` ${SERVER_CONFIG.corsOrigins.join(' ')}` : '';

// Security headers (lightweight built-in equivalent to helmet defaults)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=(self)');
  if (!req.path.startsWith('/api')) {
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; media-src 'self' blob: data:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://power.larc.nasa.gov${extraConnectSrc}; font-src 'self' data: https://fonts.gstatic.com; object-src 'none'; frame-ancestors 'none';`
    );
  }
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Configurable CORS policy (always allows same-origin requests on Render / proxies)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const host = req.get('host');
  const isSameOrigin = Boolean(
    origin &&
    host &&
    (origin === `https://${host}` || origin === `http://${host}`)
  );
  if (isSameOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    return next();
  }
  return cors({
    origin(reqOrigin, callback) {
      // Allow same-origin / server-to-server / curl requests without Origin header
      if (!reqOrigin) return callback(null, true);
      if (allowedOrigins.includes(reqOrigin)) return callback(null, true);
      if (!IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(reqOrigin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true
  })(req, res, next);
});

// Lightweight in-memory sliding-window rate limiter factory
const MAX_RATE_LIMIT_KEYS = 10000;
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) hits.delete(key);
    }
  }, Math.max(windowMs, 60_000));
  if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      if (hits.size >= MAX_RATE_LIMIT_KEYS) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        message: message || 'Too many requests. Please wait a moment and try again.'
      });
    }
    next();
  };
}

const globalApiLimiter = createRateLimiter({
  windowMs: SERVER_CONFIG.globalRateWindowMs,
  max: SERVER_CONFIG.globalRateMax,
  message: 'API request quota exceeded. Please wait briefly and try again.'
});

const authLimiter = createRateLimiter({
  windowMs: SERVER_CONFIG.authRateWindowMs,
  max: SERVER_CONFIG.authRateMax,
  message: 'Too many authentication attempts. Please try again later.'
});

const aiAndHeavyLimiter = createRateLimiter({
  windowMs: SERVER_CONFIG.aiRateWindowMs,
  max: SERVER_CONFIG.aiRateMax,
  message: 'AI/compute rate limit exceeded. Please wait briefly before making more requests.'
});

// Body parsers: configurable global cap & image-capable endpoint cap
const largeJsonParser = express.json({ limit: SERVER_CONFIG.imageBodyLimit });
app.use('/api/soil/camera-analyze', largeJsonParser);
app.use('/api/ai/chat', largeJsonParser);
app.use('/api/ai/transcribe', largeJsonParser);
app.use(express.json({ limit: SERVER_CONFIG.jsonBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: SERVER_CONFIG.jsonBodyLimit }));

// Rate limits across global API and sensitive / external / heavy endpoints
app.use('/api', globalApiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/setup-admin', authLimiter);
app.use('/api/ai/chat', aiAndHeavyLimiter);
app.use('/api/ai/transcribe', aiAndHeavyLimiter);
app.use('/api/ai/speak', aiAndHeavyLimiter);
app.use('/api/ai/status', aiAndHeavyLimiter);
app.use('/api/market/ai-advisor', aiAndHeavyLimiter);
app.use('/api/market/prices', aiAndHeavyLimiter);
app.use('/api/growth/predict', aiAndHeavyLimiter);
app.use('/api/growth/feedback', aiAndHeavyLimiter);
app.use('/api/soil/camera-analyze', aiAndHeavyLimiter);
app.use('/api/soil/analyze', aiAndHeavyLimiter);
app.use('/api/weather/current', aiAndHeavyLimiter);
app.use('/api/crops/recommend', aiAndHeavyLimiter);
app.use('/api/crops/ai-advisory', aiAndHeavyLimiter);

// API Routes
app.use('/api/config', configRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/soil', soilRoutes);
app.use('/api/irrigation', irrigationRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/growth', growthStageRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  const siteCfg = getSiteConfig();
  res.json({
    status: 'ONLINE',
    service: `${siteCfg.appName} Intelligent Farming Backend`,
    version: SERVER_CONFIG.appVersion,
    model: SERVER_CONFIG.geminiModel,
    timestamp: new Date().toISOString()
  });
});

// Explicit JSON 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Serve production Vite build when present; otherwise expose a clean root API status route
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
if (fs.existsSync(INDEX_HTML_PATH)) {
  app.use(express.static(DIST_DIR, {
    index: false,
    maxAge: '1y',
    immutable: true,
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    }
  }));

  // Never serve index.html for missing JS/CSS/media assets (avoids module MIME blank-screen crashes)
  app.get(/^\/(?:assets\/|.*\.(?:js|mjs|css|map|json|png|jpg|jpeg|webp|svg|ico|woff2?|ttf)$)/, (req, res) => {
    res.status(404).type('text/plain').send('Asset not found');
  });

  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(INDEX_HTML_PATH);
  });
} else {
  app.get('/', (req, res) => {
    const siteCfg = getSiteConfig();
    res.json({
      status: 'ONLINE',
      service: `${siteCfg.appName} Backend API`,
      version: SERVER_CONFIG.appVersion,
      health: '/api/health',
      aiStatus: '/api/ai/status',
      timestamp: new Date().toISOString()
    });
  });
}

// Global error handling middleware (Express 5 compliant)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || (err.message === 'Not allowed by CORS policy' ? 403 : 500);
  if (status >= 500) {
    console.error('Unhandled server error:', err.stack || err.message);
  }
  const safeMessage = status === 400
    ? 'Invalid request payload.'
    : status === 413
      ? 'Request payload exceeds the allowed size limit.'
      : status === 403
        ? 'Request blocked by CORS policy.'
        : 'An unexpected internal server error occurred.';

  res.status(status).json({
    success: false,
    message: safeMessage,
    error: !IS_PROD ? err.message : undefined
  });
});

// Async initialization guarantees DB & seed data exist before serving traffic
let server = null;
async function startServer() {
  try {
    validateJwtConfiguration();
    initDB();
    await seedDatabase();
    warmIndiaMetarsBackground();
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🌾 ${getSiteConfig().appName} Backend Server Running on Port ${PORT}`);
      console.log(`📡 URL: http://localhost:${PORT}`);
      console.log(`🤖 LLM Engine: ${SERVER_CONFIG.geminiModel} (Gemini API Key Only)`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  }
}

function gracefulShutdown(signal) {
  console.log(`Received ${signal}. Shutting down AgriSahayak server cleanly...`);
  if (server) {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();
