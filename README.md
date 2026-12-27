# TradeTwin AI

A cybersecurity, digital-trust, and financial decision-simulation platform built for a GDG hackathon. All market scenarios are fictional; rule-based warning indicators are not definitive verdicts of fraud or proof of broker legitimacy. No real trades are executed.

## Features

- **Overview & Private Practice History** — Unified dark-navy analytics dashboard displaying actual saved run counts, fixture distributions, and recent simulated events. Supports local accounts (salted `scrypt` password hashes + hashed session tokens) or guest mode backed by SQLite (`.data/tradetwin.sqlite`).
- **Digital Trust Analyzer** — Deterministic rule-based engine analyzing suspicious WhatsApp messages, stock tips, and investment offers across five categories: *Guaranteed Return Claims*, *Urgent Payment Requests*, *Suspicious Links*, *Impersonation Indicators*, and *Sensitive Information Requests*. Displays exact text evidence, inert (never auto-visited) URL parsing, official SEBI verification links, 3 fictional test presets (*Suspicious*, *Ambiguous*, *Low-Indicator*), Copy Report, and a direct handoff button to simulate hypothetical financial impact.
- **Trading Digital Twin Engine** — Compares **Original Trader** vs. **Digital Twin** quantities across identical fictional INR (`₹`) market paths (*Bullish*, *Bearish*, *Sideways*, or *Custom*). Computes gross/net P&L, `%` or flat transaction charges, capital exposure, remaining cash, final portfolio value, and peak-to-trough drawdown, plus **Decision-Lock Mode** and neutral difference explanations.
- **Risk Simulator** — Two independent hypothetical models (*Market Risk*: crash, gap-down, high volatility, custom `%` move; *Digital Fraud Impact*: fake app, misleading profits, blocked withdrawal, unverified offer) with an **Integrated Comparison** keeping communication indicators strictly separate from financial math.
- **AI Learning Coach (Optional Gemini)** — Grounded in active simulation context with structured educational answers, key concepts, personalized exercises, and an offline cybersecurity/risk-literacy curriculum checklist.
- **Multilingual AI Support** — Optional Gemini explanations in **English**, **Telugu (తెలుగు)**, and **Hindi (हिन्दी)** using the official `@google/genai` SDK via a server-side Express proxy.
- **Reports & Exports** — Downloadable CSV/JSON snapshots of clearly labeled simulated datasets and PDF report generation.
- **Security Guardrails** — Server-side `.env` key isolation (never `VITE_*`), pre-AI sensitive-info redaction (OTP/PIN/password/PAN/Aadhaar/UPI/phone/email/card/AnyDesk IDs), XML untrusted-data framing against prompt injection, Zod request & response validation, CORS restrictions, and rate limiting. Deterministic analysis works fully offline when Gemini is unavailable.

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend:** Node.js, Express 5, SQLite (`better-sqlite3`), Zod, `express-rate-limit`, `cors`, `dotenv`
- **AI Integration (Optional):** Official `@google/genai` SDK (server-side proxy only)
- **Testing:** Node.js built-in test runner (`node:test`), `esbuild`, Playwright (smoke test script)

## Setup Instructions

### 1. Install & Run (Single-Origin Local App)

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:3001`. Express serves both the built React app and `/api` on the same origin. SQLite initializes automatically in `.data/tradetwin.sqlite`. Sign up or continue as guest. Only numeric summaries and fixed warning categories are saved; raw suspicious messages, URL contents, and AI prompts are not stored in history. Guest cache works when the backend is unavailable.

### 2. Optional Gemini AI Configuration

1. Copy `.env.example` to `.env` in the project root (never commit `.env` or expose keys in `VITE_*` variables):
   ```bash
   cp .env.example .env
   ```
2. If you previously exposed a key, revoke it at https://aistudio.google.com/apikey and create a replacement.
3. Open `.env` privately and set `GEMINI_API_KEY` to your key.
4. Restart `npm start`; **Settings** reports whether the backend detects a configured key. A configured key does not guarantee a successful upstream API response.

No cloud credentials are required for the local database and login. Local mode binds to `127.0.0.1` by default, uses non-HTTPS cookies for localhost, and stores SQLite data in `.data/tradetwin.sqlite`.

### 3. Production Deployment on Render (Single Node Web Service)

This repository includes a declarative [render.yaml](render.yaml) blueprint for deploying the React build and Express API as one Node web service.

**Required Render Settings:**
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Node Version:** `>= 20.0.0` (declared in `package.json` `engines`)
- **Environment Variables:**
  - `NODE_ENV=production` (enables `0.0.0.0` binding, `TRUST_PROXY=1`, HTTPS redirect/HSTS, `Secure` cookies, and production origin allowlist)
  - `HOST=0.0.0.0`
  - `TRUST_PROXY=1` (trusts Render's single reverse proxy hop for accurate `req.secure` and rate-limit client IPs)
  - `COOKIE_SECURE=true`
  - `ENFORCE_HTTPS=true`
  - `GEMINI_API_KEY=<set privately in Render dashboard — never commit>`
  - `GEMINI_MODEL=gemini-3.5-flash-lite`
  - `TRADETWIN_DB_PATH=/var/data/tradetwin.sqlite` (or `DATA_DIR=/var/data`)
  - Optional: `ALLOWED_ORIGINS=https://your-custom-domain.example` (comma-separated, no wildcards)
- **Persistent Storage:** Attach a Render Persistent Disk mounted at `/var/data` (1 GB minimum) so SQLite accounts, sessions, and practice history survive redeploys and restarts.

**Production Limitations to Review:**
- **Single-instance SQLite:** SQLite supports one web service instance cleanly (do not horizontally autoscale to multiple instances sharing a disk).
- **Render free tier ephemeral disk:** Without a mounted persistent disk (which requires a paid Render plan), SQLite data resets on every redeploy/restart.
- **In-memory rate limiting:** Express rate limits reset on restart and are per-instance.
- **Auth scope:** Local email/password auth uses salted `scrypt` hashes and hashed opaque cookies (`HttpOnly`, `SameSite=Strict`, `Secure` in production), but does not include email verification, password reset flows, or MFA yet.
- **External fonts:** `index.html` loads `Inter` and `JetBrains Mono` from Google Fonts (allowed by CSP).

### 4. Development Mode (Hot Reload)

Run in two terminals:

```bash
# Terminal 1 — Express backend (port 3001)
npm run server

# Terminal 2 — Vite frontend (port 5173, proxies /api to port 3001)
npm run dev
```

Open `http://127.0.0.1:5173`.

### 5. Tests & Verification

```bash
npm test      # Deterministic math, validation, redaction, SQLite API, and production security tests
npm run lint  # TypeScript check
npm run build # Production type-check + Vite build
```

## Judge Demo Flow

1. Continue as guest or sign in. Analyze a fictional suspicious trading message in **Digital Trust Analyzer** and note that warning patterns are not definitive verdicts.
2. Click **Simulate Financial Impact** to compare hypothetical fraud losses against regulated market risk in **Risk Simulator**.
3. Run a **Trading Digital Twin** comparison with two quantities under identical fictional INR price paths (try **Decision-Lock Mode**).
4. Complete a learning module or ask an educational question in **AI Learning Coach** if Gemini is configured.
5. Return to **Overview** to confirm saved run counts updated, then download a report from **Reports**.
