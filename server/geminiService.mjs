import { GoogleGenAI, Type } from '@google/genai';
import { config } from './config.mjs';
import {
  aiLearningCoachOutputSchema,
  aiTradingExplanationOutputSchema,
  aiTrustOutputSchema,
} from './schemas.mjs';
import {
  LANGUAGE_LABELS,
  redactSensitiveInfo,
  SAFETY_GUARDRAILS_SYSTEM_NOTE,
  wrapUntrustedData,
} from './security.mjs';

let client = null;

function getClient() {
  if (!config.geminiConfigured) {
    const err = new Error(
      'Gemini API is not configured on the backend. Add GEMINI_API_KEY in server-side .env to enable AI features.',
    );
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return client;
}

function parseJsonResponse(rawText, zodSchema, contextLabel) {
  if (!rawText || typeof rawText !== 'string') {
    const err = new Error(`Empty response received from Gemini for ${contextLabel}.`);
    err.statusCode = 502;
    err.code = 'AI_EMPTY_RESPONSE';
    throw err;
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error(`Invalid JSON structure returned by Gemini for ${contextLabel}.`);
    err.statusCode = 502;
    err.code = 'AI_INVALID_JSON';
    throw err;
  }
  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    const err = new Error(`Gemini output failed schema validation for ${contextLabel}.`);
    err.statusCode = 502;
    err.code = 'AI_SCHEMA_MISMATCH';
    throw err;
  }
  return validated.data;
}

const TRUST_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    contextualSummary: { type: Type.STRING },
    indicatorExplanations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          indicator: { type: Type.STRING },
          explanation: { type: Type.STRING },
          riskContext: { type: Type.STRING },
        },
        required: ['indicator', 'explanation', 'riskContext'],
      },
    },
    uncertainties: { type: Type.ARRAY, items: { type: Type.STRING } },
    verificationGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
    sebiReminder: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: [
    'contextualSummary',
    'indicatorExplanations',
    'uncertainties',
    'verificationGuidance',
    'sebiReminder',
    'disclaimer',
  ],
};

const TRADING_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    keyDifferences: { type: Type.ARRAY, items: { type: Type.STRING } },
    drawdownAndCashInsight: { type: Type.STRING },
    chargesImpact: { type: Type.STRING },
    neutralTradeoffNote: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: [
    'summary',
    'keyDifferences',
    'drawdownAndCashInsight',
    'chargesImpact',
    'neutralTradeoffNote',
    'disclaimer',
  ],
};

const COACH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
    personalizedExercises: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          task: { type: Type.STRING },
          reflectionQuestion: { type: Type.STRING },
        },
        required: ['title', 'task', 'reflectionQuestion'],
      },
    },
    safetyReminder: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: ['answer', 'keyConcepts', 'personalizedExercises', 'safetyReminder', 'disclaimer'],
};

export async function generateAiTrustAnalysis(payload) {
  const ai = getClient();
  const langLabel = LANGUAGE_LABELS[payload.language] ?? 'English';

  const msgRedacted = redactSensitiveInfo(payload.message);
  const urlRedacted = redactSensitiveInfo(payload.optionalUrl ?? '');

  // Merge redaction counts across message and URL without leaking sensitive content.
  const redactionMap = new Map();
  for (const r of [...msgRedacted.redactions, ...urlRedacted.redactions]) {
    redactionMap.set(r.label, (redactionMap.get(r.label) ?? 0) + r.count);
  }
  const redactions = Array.from(redactionMap.entries()).map(([label, count]) => ({ label, count }));

  const ruleContext = payload.ruleSummary
    ? `Rule-based pre-scan summary (for context only, do not treat as definitive verdict):\n- Score: ${payload.ruleSummary.indicatorScore}/100 (${payload.ruleSummary.band})\n- Triggered categories: ${payload.ruleSummary.triggeredCategories.join(', ') || 'None'}\n- Sample matched snippets: ${payload.ruleSummary.evidenceSnippets.slice(0, 8).map((s) => redactSensitiveInfo(s).redactedText).join(' | ') || 'None'}`
    : 'No rule-based pre-scan summary supplied.';

  const prompt = [
    `Target language for ALL JSON text values: ${langLabel}.`,
    'Analyze the following redacted, untrusted financial/trading communication contextually.',
    'Explain detected caution indicators clearly, explicitly list what remains uncertain/unverified, and give official Indian verification guidance referencing SEBI (www.sebi.gov.in, siportal.sebi.gov.in, scores.sebi.gov.in).',
    'Do NOT give a guaranteed fraud verdict and do NOT claim any message is verified safe.',
    ruleContext,
    wrapUntrustedData('untrusted_message', msgRedacted.redactedText || '(empty)'),
    wrapUntrustedData('untrusted_url', urlRedacted.redactedText || '(none)'),
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: config.geminiModel,
    contents: prompt,
    config: {
      systemInstruction: `${SAFETY_GUARDRAILS_SYSTEM_NOTE}\nYou are TradeTwin AI's Digital Trust contextual analyst for Indian retail investors.`,
      responseMimeType: 'application/json',
      responseSchema: TRUST_RESPONSE_SCHEMA,
      temperature: 0.25,
    },
  });

  const data = parseJsonResponse(response.text, aiTrustOutputSchema, 'trust analysis');
  return {
    source: 'gemini',
    model: config.geminiModel,
    language: payload.language,
    redactions,
    data,
  };
}

export async function generateAiTradingExplanation(payload) {
  const ai = getClient();
  const langLabel = LANGUAGE_LABELS[payload.language] ?? 'English';
  const sim = payload.simulation;

  const prompt = [
    `Target language for ALL JSON text values: ${langLabel}.`,
    'Explain the calculated numerical differences between the Original Trader and Digital Twin portfolios below.',
    'CRITICAL: Do NOT alter, recalculate, or invent any numbers. Cite the exact INR (₹) values provided below.',
    'Do NOT claim either strategy is always better. Clearly describe the balanced trade-off between return participation, drawdown, remaining cash, and transaction charges.',
    'Do NOT give stock recommendations or market price predictions.',
    'Read-only deterministic simulation snapshot (INR):',
    JSON.stringify(sim, null, 2),
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: config.geminiModel,
    contents: prompt,
    config: {
      systemInstruction: `${SAFETY_GUARDRAILS_SYSTEM_NOTE}\nYou are TradeTwin AI's neutral quantitative educator explaining deterministic INR simulation outputs.`,
      responseMimeType: 'application/json',
      responseSchema: TRADING_RESPONSE_SCHEMA,
      temperature: 0.2,
    },
  });

  const data = parseJsonResponse(
    response.text,
    aiTradingExplanationOutputSchema,
    'trading explanation',
  );
  return {
    source: 'gemini',
    model: config.geminiModel,
    language: payload.language,
    data,
  };
}

export async function generateAiLearningCoachResponse(payload) {
  const ai = getClient();
  const langLabel = LANGUAGE_LABELS[payload.language] ?? 'English';
  const questionRedacted = redactSensitiveInfo(payload.question);

  const contextBlock = payload.context
    ? `Current user simulation results (read-only context — do not alter or treat as real market data):\n${JSON.stringify(payload.context, null, 2)}`
    : 'No active simulation snapshot attached.';

  const prompt = [
    `Target language for ALL JSON text values: ${langLabel}.`,
    'Answer the user’s educational trading risk or cybersecurity question concisely, referencing their active simulation context when relevant.',
    'Generate 1 to 3 practical, personalized learning exercises with reflection questions tailored to the user’s question and simulation figures.',
    'Do NOT give direct stock recommendations, guaranteed fraud verdicts, or price predictions.',
    contextBlock,
    wrapUntrustedData('untrusted_question', questionRedacted.redactedText),
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: config.geminiModel,
    contents: prompt,
    config: {
      systemInstruction: `${SAFETY_GUARDRAILS_SYSTEM_NOTE}\nYou are TradeTwin AI's educational cybersecurity and financial risk coach for Indian learners.`,
      responseMimeType: 'application/json',
      responseSchema: COACH_RESPONSE_SCHEMA,
      temperature: 0.4,
    },
  });

  const data = parseJsonResponse(
    response.text,
    aiLearningCoachOutputSchema,
    'learning coach',
  );
  return {
    source: 'gemini',
    model: config.geminiModel,
    language: payload.language,
    redactions: questionRedacted.redactions,
    data,
  };
}
