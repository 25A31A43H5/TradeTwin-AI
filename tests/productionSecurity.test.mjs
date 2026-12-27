import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { resolveConfig } from '../server/config.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function freePort() {
  return new Promise((resolve) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

test('resolveConfig preserves safe local defaults and applies hardened Render production defaults', () => {
  const local = resolveConfig({ PORT: '3001' });
  assert.equal(local.isProduction, false);
  assert.equal(local.host, '127.0.0.1');
  assert.equal(local.trustProxy, false);
  assert.equal(local.cookieSecure, false);
  assert.equal(local.enforceHttps, false);
  assert.equal(local.hasExplicitStorage, false);
  assert.ok(local.allowedOrigins.includes('http://127.0.0.1:5173'));

  const render = resolveConfig({
    RENDER: 'true',
    PORT: '10000',
    RENDER_EXTERNAL_URL: 'https://tradetwin-ai.onrender.com/',
    ALLOWED_ORIGINS: '*, https://custom.example.org/, not-a-url',
    DATA_DIR: '/var/data',
  });
  assert.equal(render.isProduction, true);
  assert.equal(render.host, '0.0.0.0');
  assert.equal(render.trustProxy, 1);
  assert.equal(render.cookieSecure, true);
  assert.equal(render.enforceHttps, true);
  assert.equal(render.hasExplicitStorage, true);
  assert.equal(render.dbPath, '/var/data/tradetwin.sqlite');
  assert.deepEqual(render.allowedOrigins, [
    'https://tradetwin-ai.onrender.com',
    'https://custom.example.org',
  ]);
  assert.ok(!render.allowedOrigins.includes('http://127.0.0.1:5173'));
  assert.ok(!render.allowedOrigins.includes('*'));

  const explicitPath = resolveConfig({
    NODE_ENV: 'production',
    DATA_DIR: '/var/data',
    TRADETWIN_DB_PATH: '/custom/db/app.sqlite',
    TRUST_PROXY: '2',
  });
  assert.equal(explicitPath.dbPath, '/custom/db/app.sqlite');
  assert.equal(explicitPath.trustProxy, 2);
});

test('Production server enforces HTTPS, Secure cookies, CSP/HSTS, CSRF origin checks, DATA_DIR persistence, and graceful SIGTERM', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'tradetwin-prod-'));
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const publicOrigin = 'https://tradetwin-test.onrender.com';
  let child;

  async function start() {
    child = spawn(process.execPath, ['server/index.mjs'], {
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: String(port),
        TRUST_PROXY: '1',
        COOKIE_SECURE: 'true',
        ENFORCE_HTTPS: 'true',
        RENDER_EXTERNAL_URL: publicOrigin,
        DATA_DIR: dataDir,
        GEMINI_API_KEY: '',
      },
      stdio: 'ignore',
    });
    for (let i = 0; i < 100; i++) {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) return;
      } catch {}
      await wait(40);
    }
    throw new Error('Production test server failed to start');
  }

  async function stopGraceful() {
    if (child && child.exitCode === null) {
      const code = await new Promise((resolve) => {
        child.once('exit', (exitCode) => resolve(exitCode));
        child.kill('SIGTERM');
      });
      return code;
    }
    return child?.exitCode ?? 0;
  }

  t.after(async () => {
    await stopGraceful();
    rmSync(dataDir, { recursive: true, force: true });
  });

  await start();
  assert.equal(existsSync(join(dataDir, 'tradetwin.sqlite')), true, 'DATA_DIR should contain SQLite DB');

  // 1. Health check stays 200 without leaking filesystem paths or secrets
  const healthRes = await fetch(`${baseUrl}/api/health`, {
    headers: { 'X-Forwarded-Proto': 'https' },
  });
  assert.equal(healthRes.status, 200);
  const healthText = await healthRes.text();
  const health = JSON.parse(healthText);
  assert.equal(health.ok, true);
  assert.equal(health.mode, 'production');
  assert.equal(health.persistentStorage, true);
  assert.ok(!healthText.includes(dataDir), 'Health response must not leak filesystem path');

  // 2. Security headers & HSTS on HTTPS forwarded requests
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(healthRes.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(healthRes.headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.ok(healthRes.headers.get('permissions-policy')?.includes('camera=()'));
  const csp = healthRes.headers.get('content-security-policy') ?? '';
  assert.ok(csp.includes("frame-ancestors 'none'"));
  assert.ok(!csp.includes('unsafe-eval'));
  assert.ok(healthRes.headers.get('strict-transport-security')?.includes('max-age=31536000'));

  // 3. HTTP requests behind proxy redirect GET (308) to trusted HTTPS origin (even against spoofed Host!) and block POST (403)
  const httpGet = await fetch(`${baseUrl}/trust-analyzer`, {
    redirect: 'manual',
    headers: { 'X-Forwarded-Proto': 'http' },
  });
  assert.equal(httpGet.status, 308);
  assert.equal(httpGet.headers.get('location'), `${publicOrigin}/trust-analyzer`);

  const httpPost = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      Host: 'tradetwin-test.onrender.com',
      'X-Forwarded-Proto': 'http',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: 'a@example.invalid', password: 'password123' }),
  });
  assert.equal(httpPost.status, 403);

  // 4. Disallowed Origin and cross-site Sec-Fetch-Site are rejected
  const badOrigin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'X-Forwarded-Proto': 'https',
      Origin: 'https://evil.example',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: 'a@example.invalid', password: 'password123' }),
  });
  assert.equal(badOrigin.status, 403);

  const crossSite = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'X-Forwarded-Proto': 'https',
      Origin: publicOrigin,
      'Sec-Fetch-Site': 'cross-site',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: 'a@example.invalid', password: 'password123' }),
  });
  assert.equal(crossSite.status, 403);

  // 5. Guest & session cookies carry Secure, HttpOnly, SameSite=Strict in production
  const guestRes = await fetch(`${baseUrl}/api/session`, {
    headers: { 'X-Forwarded-Proto': 'https', Origin: publicOrigin },
  });
  const guestCookie = guestRes.headers.getSetCookie().find((c) => c.startsWith('tt_guest='));
  assert.ok(guestCookie, 'Guest cookie should be set');
  assert.match(guestCookie, /;\s*Secure/i);
  assert.match(guestCookie, /;\s*HttpOnly/i);
  assert.match(guestCookie, /;\s*SameSite=Strict/i);

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'X-Forwarded-Proto': 'https',
      Origin: publicOrigin,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Prod Test',
      email: 'prod-check@example.invalid',
      password: 'SecureProdTest2026!',
    }),
  });
  assert.equal(regRes.status, 201);
  const sessionCookie = regRes.headers.getSetCookie().find((c) => c.startsWith('tt_session='));
  assert.ok(sessionCookie, 'Session cookie should be set');
  assert.match(sessionCookie, /;\s*Secure/i);
  assert.match(sessionCookie, /;\s*HttpOnly/i);
  assert.match(sessionCookie, /;\s*SameSite=Strict/i);

  // 6. Unconfigured Gemini in production does not leak `.env` instructions
  const aiRes = await fetch(`${baseUrl}/api/ai/learning-coach`, {
    method: 'POST',
    headers: {
      'X-Forwarded-Proto': 'https',
      Origin: publicOrigin,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question: 'What is volatility?', language: 'en' }),
  });
  assert.equal(aiRes.status, 503);
  const aiBody = await aiRes.json();
  assert.equal(aiBody.code, 'GEMINI_NOT_CONFIGURED');
  assert.ok(!aiBody.error.includes('.env'), 'Production error should not expose local .env instructions');

  // 7. Graceful SIGTERM shutdown and restart preserves account in DATA_DIR
  const exitCode = await stopGraceful();
  assert.equal(exitCode, 0, 'SIGTERM should exit cleanly with code 0');

  await start();
  const cookieHeader = sessionCookie.split(';')[0];
  const afterRestart = await fetch(`${baseUrl}/api/session`, {
    headers: { 'X-Forwarded-Proto': 'https', Cookie: cookieHeader },
  });
  const afterData = await afterRestart.json();
  assert.equal(afterData.user?.email, 'prod-check@example.invalid');
});
