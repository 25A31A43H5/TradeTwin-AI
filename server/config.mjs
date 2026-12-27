import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const port = Number.parseInt(process.env.PORT ?? '3001', 10) || 3001;
const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:'+port, 'http://127.0.0.1:'+port];

const rawKey = (process.env.GEMINI_API_KEY ?? '').trim();
const isPlaceholderKey =
  !rawKey ||
  rawKey === 'your_gemini_api_key_here' ||
  rawKey.startsWith('REPLACE_WITH_');

export const config = {
  port,
  geminiApiKey: isPlaceholderKey ? '' : rawKey,
  geminiConfigured: !isPlaceholderKey,
  geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite',
  allowedOrigins: [...new Set([...DEFAULT_ORIGINS, ...(process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)])],
};
