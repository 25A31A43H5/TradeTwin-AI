import cors from 'cors';
import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.mjs';
import {
  generateAiLearningCoachResponse,
  generateAiTradingExplanation,
  generateAiTrustAnalysis,
} from './geminiService.mjs';
import {
  learningCoachRequestSchema,
  tradingExplainRequestSchema,
  trustAnalyzeRequestSchema,
} from './schemas.mjs';
import {
  checkWorkspaceHealth,
  closeWorkspaceDb,
  installWorkspaceRoutes,
} from './workspace.mjs';

const app = express();

// Trust the configured reverse-proxy hop count (1 on Render) so req.secure and rate-limit IPs are accurate.
app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');

const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

function getRequestOrigin(req) {
  const host = req.get('host');
  if (!host) return null;
  const proto = req.secure ? 'https' : 'http';
  return `${proto}://${host}`;
}

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (config.allowedOrigins.includes(origin)) return true;
  const selfOrigin = getRequestOrigin(req);
  return Boolean(selfOrigin && origin === selfOrigin);
}

// Security headers for every response
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Content-Security-Policy', CSP_DIRECTIVES);
  if (config.isProduction && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Enforce HTTPS behind TLS-terminating reverse proxies in production (skip internal loopback probes without X-Forwarded-Proto).
app.use((req, res, next) => {
  if (!config.enforceHttps) return next();
  const forwardedProto = (req.headers['x-forwarded-proto'] ?? '').toString().split(',')[0].trim().toLowerCase();
  if (forwardedProto === 'http') {
    if (req.path === '/api/health') return next();
    if (req.method === 'GET' || req.method === 'HEAD') {
      const host = req.get('host');
      const allowedHost = host && config.allowedOrigins.some((o) => {
        try {
          return new URL(o).host === host;
        } catch {
          return false;
        }
      });
      const redirectBase = allowedHost
        ? `https://${host}`
        : config.allowedOrigins.find((o) => o.startsWith('https://')) ?? null;
      if (redirectBase) {
        const safePath = req.originalUrl.startsWith('/') && !req.originalUrl.startsWith('//')
          ? req.originalUrl
          : '/';
        return res.redirect(308, `${redirectBase}${safePath}`);
      }
      return res.status(403).json({ error: 'HTTPS is required.', code: 'HTTPS_REQUIRED' });
    }
    return res.status(403).json({ error: 'HTTPS is required.', code: 'HTTPS_REQUIRED' });
  }
  return next();
});

// Dynamic CORS allowing exact same-origin requests and configured allowlist only.
app.use((req, res, next) => {
  const middleware = cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin, req)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'PUT'],
    credentials: true,
    allowedHeaders: ['Content-Type'],
  });
  middleware(req, res, next);
});

// Defense-in-depth CSRF protection for state-changing API routes.
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    const fetchSite = (req.headers['sec-fetch-site'] ?? '').toString().toLowerCase();
    if (fetchSite === 'cross-site') {
      return res.status(403).json({ error: 'Cross-site request rejected.', code: 'CSRF_FORBIDDEN' });
    }
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin, req)) {
      return res.status(403).json({ error: 'Origin not allowed.', code: 'CORS_FORBIDDEN' });
    }
    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'JSON required' });
    }
  }
  next();
});

// Limit JSON request payload size
app.use(express.json({ limit: '128kb' }));

// Gentle global API rate limit
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a minute and try again.',
    code: 'RATE_LIMITED',
  },
});
app.use('/api', apiLimiter);

installWorkspaceRoutes(app);

// Stricter rate limiter for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many AI requests from this client. Please wait a minute and try again.',
    code: 'RATE_LIMITED',
  },
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    checkWorkspaceHealth();
  } catch {
    return res.status(503).json({
      ok: false,
      service: 'tradetwin-ai-backend',
      database: 'unavailable',
    });
  }
  res.json({
    ok: true,
    service: 'tradetwin-ai-backend',
    mode: config.isProduction ? 'production' : 'development',
    geminiConfigured: config.geminiConfigured,
    database: 'sqlite',
    persistentStorage: config.hasExplicitStorage,
    model: config.geminiModel,
    languages: ['en', 'te', 'hi'],
  });
});

function handleError(res, err) {
  const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
  const code = typeof err?.code === 'string' ? err.code : 'INTERNAL_ERROR';

  // Never leak stack traces, internal env vars, or API keys to clients
  const safeMessage =
    status === 503
      ? config.isProduction
        ? 'Gemini AI is not configured on the server. Deterministic analysis remains available.'
        : 'Gemini API is not configured on the server. Set GEMINI_API_KEY in `.env` and restart the backend. Deterministic analysis remains available.'
      : status === 502
        ? 'The AI service returned an unexpected response. Deterministic analysis remains available.'
        : status === 400
          ? err.message
          : status === 429
            ? 'AI rate limit exceeded. Please try again shortly.'
            : 'Unable to complete AI request right now. Deterministic analysis remains available.';

  if (status >= 500 && status !== 503) {
    console.error('[TradeTwin API error]', code);
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json({ error: safeMessage, code });
}

app.post('/api/ai/trust-analysis', aiLimiter, async (req, res) => {
  const parsed = trustAnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid trust analysis request payload.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  try {
    const result = await generateAiTrustAnalysis(parsed.data);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/ai/trading-explanation', aiLimiter, async (req, res) => {
  const parsed = tradingExplainRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid trading explanation request payload.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  try {
    const result = await generateAiTradingExplanation(parsed.data);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/ai/learning-coach', aiLimiter, async (req, res) => {
  const parsed = learningCoachRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid learning coach request payload.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  try {
    const result = await generateAiLearningCoachResponse(parsed.data);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

// Single-origin production frontend and API
const dist = fileURLToPath(new URL('../dist', import.meta.url));
if (existsSync(dist)) {
  app.use(
    '/assets',
    express.static(fileURLToPath(new URL('../dist/assets', import.meta.url)), {
      maxAge: '1y',
      immutable: true,
    }),
  );
  app.use(
    express.static(dist, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }),
  );
  app.get('/{*path}', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: dist });
  });
} else {
  app.get('/{*path}', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.status(503).json({ error: 'Frontend build not found. Run npm run build first.' });
  });
}

// Malformed JSON / CORS error handler
app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON request body.', code: 'BAD_JSON' });
    return;
  }
  if (err && err.message === 'Origin not allowed by CORS policy') {
    res.status(403).json({ error: 'Origin not allowed.', code: 'CORS_FORBIDDEN' });
    return;
  }
  next(err);
});

const server = app.listen(config.port, config.host, () => {
  const displayHost = config.host === '0.0.0.0' ? '0.0.0.0' : config.host;
  console.log(
    `TradeTwin AI backend running at http://${displayHost}:${config.port} (mode: ${config.isProduction ? 'production' : 'development'}, Gemini configured: ${config.geminiConfigured}, model: ${config.geminiModel}, secureCookies: ${config.cookieSecure}, trustProxy: ${config.trustProxy})`,
  );
  if (config.isProduction && !config.cookieSecure) {
    console.warn(
      '[TradeTwin warning] COOKIE_SECURE is false in production mode. Only use this for local HTTP testing.',
    );
  }
  if (config.isProduction && !config.hasExplicitStorage) {
    console.warn(
      '[TradeTwin warning] No TRADETWIN_DB_PATH or DATA_DIR set in production. SQLite is using ephemeral local storage; mount a persistent disk for durable accounts and history.',
    );
  }
});

server.headersTimeout = 30_000;
server.requestTimeout = 35_000;

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[TradeTwin] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    try {
      closeWorkspaceDb();
    } catch {
      // Ignore close errors during teardown
    }
    process.exit(0);
  });
  setTimeout(() => {
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
