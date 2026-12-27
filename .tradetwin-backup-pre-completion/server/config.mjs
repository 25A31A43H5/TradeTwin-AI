import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

const rawKey = (process.env.GEMINI_API_KEY ?? '').trim();
const isPlaceholderKey =
  !rawKey ||
  rawKey === 'your_gemini_api_key_here' ||
  rawKey.startsWith('REPLACE_WITH_');

export const config = {
  port: Number.parseInt(process.env.PORT ?? '3001', 10) || 3001,
  geminiApiKey: isPlaceholderKey ? '' : rawKey,
  geminiConfigured: !isPlaceholderKey,
  geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim() || 'gemini-2.5-flash',
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? DEFAULT_ORIGINS.join(','))
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};
