import dotenv from 'dotenv';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultEnvPath = fileURLToPath(new URL('../.env', import.meta.url));
const defaultDbPath = fileURLToPath(new URL('../.data/tradetwin.sqlite', import.meta.url));

function parseBoolean(value) {
  if (value === undefined || value === null) return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return undefined;
}

function parseTrustProxy(value, isProduction) {
  if (value === undefined || String(value).trim() === '') {
    // Behind Render's single TLS-terminating reverse proxy, trust exactly 1 hop.
    return isProduction ? 1 : false;
  }
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === 'off') return false;
  if (normalized === 'true') return 1;
  const hops = Number.parseInt(normalized, 10);
  if (Number.isInteger(hops) && hops >= 0 && hops <= 5) return hops;
  return isProduction ? 1 : false;
}

function normalizeOrigin(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || trimmed === '*') return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Pure configuration resolver so unit tests can verify both local and Render/production defaults
 * without mutating process state or reading real secret files.
 */
export function resolveConfig(env = process.env) {
  const isRender = parseBoolean(env.RENDER) === true;
  const isProduction = env.NODE_ENV === 'production' || isRender;
  const port = Number.parseInt(env.PORT ?? '3001', 10) || 3001;

  const hostInput = (env.HOST ?? '').trim();
  const host = hostInput || (isProduction ? '0.0.0.0' : '127.0.0.1');

  const trustProxy = parseTrustProxy(env.TRUST_PROXY, isProduction);
  const cookieSecureOverride = parseBoolean(env.COOKIE_SECURE);
  const cookieSecure = cookieSecureOverride !== undefined ? cookieSecureOverride : isProduction;
  const enforceHttps =
    parseBoolean(env.ENFORCE_HTTPS) !== undefined
      ? parseBoolean(env.ENFORCE_HTTPS)
      : isProduction;

  const rawKey = (env.GEMINI_API_KEY ?? '').trim();
  const isPlaceholderKey =
    !rawKey ||
    rawKey === 'your_gemini_api_key_here' ||
    rawKey.startsWith('REPLACE_WITH_');

  const localDefaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
  ];

  const configuredOrigins = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const renderExternalOrigin = normalizeOrigin(env.RENDER_EXTERNAL_URL);
  const allowedOrigins = [
    ...new Set([
      ...(isProduction ? [] : localDefaultOrigins),
      ...(renderExternalOrigin ? [renderExternalOrigin] : []),
      ...configuredOrigins,
    ]),
  ];

  const explicitDbPath = (env.TRADETWIN_DB_PATH ?? '').trim();
  const dataDir = (env.DATA_DIR ?? env.RENDER_DISK_PATH ?? '').trim();
  const dbPath = explicitDbPath
    ? resolve(explicitDbPath)
    : dataDir
      ? join(resolve(dataDir), 'tradetwin.sqlite')
      : defaultDbPath;
  const hasExplicitStorage = Boolean(explicitDbPath || dataDir);

  return {
    isProduction,
    isRender,
    port,
    host,
    trustProxy,
    cookieSecure,
    enforceHttps,
    geminiApiKey: isPlaceholderKey ? '' : rawKey,
    geminiConfigured: !isPlaceholderKey,
    geminiModel:
      (env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite',
    allowedOrigins,
    dbPath,
    hasExplicitStorage,
  };
}

// In local dev, load project-root .env silently. On Render, env vars are injected by the platform.
if (process.env.NODE_ENV !== 'production' || process.env.LOAD_DOTENV === 'true') {
  dotenv.config({ path: defaultEnvPath, quiet: true });
}

export const config = resolveConfig(process.env);
