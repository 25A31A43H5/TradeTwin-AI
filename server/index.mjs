import cors from 'cors';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { installWorkspaceRoutes } from './workspace.mjs';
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

const app = express();

// Basic security headers without leaking implementation details
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / Vite proxy calls without Origin header
      if (!origin || config.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'PUT'],
    credentials: true,
    allowedHeaders: ['Content-Type'],
  }),
);

// Limit JSON request payload size
app.use(express.json({ limit: '128kb' }));
app.use('/api', (req, res, next) => {
  if (['POST','PUT','DELETE'].includes(req.method) && !req.is('application/json')) return res.status(415).json({error:'JSON required'});
  next();
});
installWorkspaceRoutes(app);

// Rate limiter for AI endpoints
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
  res.json({
    ok: true,
    service: 'tradetwin-ai-backend',
    geminiConfigured: config.geminiConfigured,
    database: 'sqlite',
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
      ? 'Gemini API is not configured on the server. Set GEMINI_API_KEY in `.env` and restart the backend. Deterministic analysis remains available.'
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
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

// One-command local production frontend and API (all traffic stays on loopback).
const dist = fileURLToPath(new URL('../dist', import.meta.url));
app.use(express.static(dist));
app.get('/{*path}', (req,res) => {
  if(req.path.startsWith('/api/')) return res.status(404).json({error:'Not found'});
  res.sendFile('index.html',{root:dist});
});

// Malformed JSON body error handler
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

app.listen(config.port, '127.0.0.1', () => {
  console.log(
    `TradeTwin AI backend running at http://127.0.0.1:${config.port} (Gemini configured: ${config.geminiConfigured}, model: ${config.geminiModel})`,
  );
});
