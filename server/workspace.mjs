import Database from 'better-sqlite3';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { accessSync, chmodSync, constants, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.mjs';

export const emptySnapshot = () => ({ entries: [], completedIds: [] });
const num = z.number().finite().min(-1e12).max(1e12);
const base = { id: z.uuid(), at: z.iso.datetime() };
const category = z.enum(['guaranteed_returns', 'urgent_payment', 'suspicious_links', 'impersonation', 'sensitive_info']);
export const entrySchema = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('trust'), score: z.number().int().min(0).max(100), band: z.enum(['Low Pattern Indicators', 'Low–Moderate Indicators', 'Ambiguous / Elevated Indicators', 'High Caution Indicators']), categories: z.array(category).max(5), count: z.number().int().min(0).max(100) }).strict(),
  z.object({ ...base, kind: z.literal('twin'), scenario: z.enum(['bullish', 'bearish', 'sideways', 'custom']), capital: num, originalQty: num, twinQty: num, originalPnl: num, twinPnl: num, originalDrawdown: num, twinDrawdown: num, originalCharges: num, twinCharges: num }).strict(),
  z.object({ ...base, kind: z.literal('risk'), market: z.enum(['market_crash', 'price_gap', 'high_volatility', 'custom']), fraud: z.enum(['fake_app', 'misleading_profits', 'blocked_withdrawal', 'unverified_offer']), capital: num, marketLoss: num, marketValue: num, deposit: num, extraFee: num, displayed: num, accessible: num, fraudLoss: num }).strict(),
]);
export const snapshotSchema = z.object({
  entries: z.array(entrySchema).max(100),
  completedIds: z.array(z.enum(['mod-phishing', 'mod-trust-signals', 'mod-drawdown', 'mod-decision-bias', 'mod-api-hygiene', 'mod-stress-testing'])).max(6),
}).strict();

const dbPath = resolve(config.dbPath);
const dbDir = dirname(dbPath);
mkdirSync(dbDir, { recursive: true, mode: 0o700 });
try {
  accessSync(dbDir, constants.R_OK | constants.W_OK);
} catch {
  throw new Error('Configured SQLite storage directory is not readable/writable.');
}

const db = new Database(dbPath);
try {
  chmodSync(dbPath, 0o600);
} catch {
  // Mounted volumes may restrict chmod; ignore safely.
}
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL, updated_at INTEGER NOT NULL);
`);

// Prune expired sessions on startup.
db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());

export function checkWorkspaceHealth() {
  db.prepare('SELECT 1').get();
  return true;
}

export function closeWorkspaceDb() {
  if (db.open) {
    db.close();
  }
}

const hash = (x) => createHash('sha256').update(x).digest('hex');
const token = () => randomBytes(32).toString('hex');
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const GUEST_MS = 365 * 24 * 60 * 60 * 1000;
const tokenPattern = /^[a-f0-9]{64}$/;

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.cookieSecure,
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

function cookies(req) {
  return Object.fromEntries(
    (req.headers.cookie ?? '')
      .split(';')
      .map((s) => {
        const idx = s.indexOf('=');
        if (idx === -1) return null;
        return [s.slice(0, idx).trim(), s.slice(idx + 1).trim()];
      })
      .filter(Boolean),
  );
}

function session(req, res) {
  const c = cookies(req);
  if (tokenPattern.test(c.tt_session ?? '')) {
    const user = db
      .prepare('SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?')
      .get(hash(c.tt_session), Date.now());
    if (user) return { user, id: 'u:' + user.id };
  }
  let guest = c.tt_guest;
  if (!tokenPattern.test(guest ?? '')) {
    guest = token();
    res.cookie('tt_guest', guest, cookieOptions(GUEST_MS));
  }
  return { user: null, id: 'g:' + hash(guest) };
}

function readSnapshot(id) {
  const row = db.prepare('SELECT snapshot,updated_at FROM workspaces WHERE id=?').get(id);
  if (!row) return { snapshot: emptySnapshot(), updatedAt: null };
  const parsed = snapshotSchema.safeParse(JSON.parse(row.snapshot));
  return { snapshot: parsed.success ? parsed.data : emptySnapshot(), updatedAt: row.updated_at };
}

function response(req, res) {
  const scope = session(req, res);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ user: scope.user ? { name: scope.user.name, email: scope.user.email } : null, ...readSnapshot(scope.id) });
}

const credential = z.object({ email: z.email().max(254), password: z.string().min(8).max(128) }).strict();
const signup = credential.extend({ name: z.string().trim().min(2).max(60) });
const authLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in a minute.' },
});
const workspaceWriteLimit = rateLimit({
  windowMs: 60_000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many save requests. Please pause briefly.' },
});

function setSession(res, id, req) {
  const previous = cookies(req).tt_session;
  if (tokenPattern.test(previous ?? '')) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(previous));
  db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());
  const t = token();
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(t), id, Date.now() + SESSION_MS);
  res.cookie('tt_session', t, cookieOptions(SESSION_MS));
}

const passwordHash = (password, salt) => scryptSync(password, salt, 64).toString('hex');
const fakeSalt = randomBytes(16).toString('hex');

export function installWorkspaceRoutes(app) {
  app.get('/api/session', response);

  app.post('/api/auth/register', authLimit, (req, res) => {
    const parsed = signup.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a name, valid email and a password with at least 8 characters.' });
    }
    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    if (db.prepare('SELECT id FROM users WHERE email=?').get(email)) {
      return res.status(409).json({ error: 'Unable to create this account. Try signing in.' });
    }
    const id = randomUUID();
    const salt = randomBytes(16).toString('hex');
    db.prepare('INSERT INTO users VALUES (?,?,?,?,?,?)').run(id, email, name, passwordHash(password, salt), salt, Date.now());
    setSession(res, id, req);
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json({ user: { email, name }, snapshot: emptySnapshot(), updatedAt: null });
  });

  app.post('/api/auth/login', authLimit, (req, res) => {
    const parsed = credential.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a valid email and password.' });
    }
    const email = parsed.data.email.toLowerCase();
    const row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
    const got = passwordHash(parsed.data.password, row?.salt ?? fakeSalt);
    const target = row?.password_hash ?? '0'.repeat(128);
    if (!timingSafeEqual(Buffer.from(got, 'hex'), Buffer.from(target, 'hex')) || !row) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    setSession(res, row.id, req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ user: { email: row.email, name: row.name }, ...readSnapshot('u:' + row.id) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const t = cookies(req).tt_session;
    if (tokenPattern.test(t ?? '')) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(t));
    res.clearCookie('tt_session', cookieOptions());
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.put('/api/workspace', workspaceWriteLimit, (req, res) => {
    const parsed = snapshotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid saved workspace. Only redacted simulation summaries are accepted.' });
    }
    const scope = session(req, res);
    const now = Date.now();
    db.prepare('INSERT INTO workspaces(id,snapshot,updated_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot,updated_at=excluded.updated_at').run(scope.id, JSON.stringify(parsed.data), now);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, updatedAt: now });
  });
}
