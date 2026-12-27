import type {
  AiHealthStatus,
  AiLearningCoachResponse,
  AiTradingExplanationResponse,
  AiTrustAnalysisResponse,
  SupportedLanguage,
  TradingTwinResult,
  TrustAnalysisResult,
} from '../types';

export class AiApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'AiApiError';
    this.code = code;
    this.status = status;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 25000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiApiError(
        'AI request timed out. Deterministic analysis remains available.',
        'TIMEOUT',
        504,
      );
    }
    throw new AiApiError(
      'Backend API is unreachable. Start the server (`npm run server`) to enable Gemini AI features. Deterministic analysis remains available.',
      'BACKEND_UNREACHABLE',
      0,
    );
  } finally {
    window.clearTimeout(timer);
  }
}

async function parseApiJson<T>(res: Response): Promise<T> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new AiApiError(
      'Received an unreadable response from the backend.',
      'BAD_RESPONSE',
      res.status,
    );
  }

  if (!res.ok) {
    const errObj = body as { error?: string; code?: string };
    throw new AiApiError(
      errObj?.error ?? 'AI request failed. Deterministic analysis remains available.',
      errObj?.code ?? 'API_ERROR',
      res.status,
    );
  }

  return body as T;
}

export async function checkAiBackendHealth(): Promise<AiHealthStatus> {
  const res = await fetchWithTimeout('/api/health', { method: 'GET' }, 5000);
  return parseApiJson<AiHealthStatus>(res);
}

export async function requestAiTrustAnalysis(params: {
  message: string;
  optionalUrl: string;
  language: SupportedLanguage;
  ruleResult: TrustAnalysisResult;
}): Promise<AiTrustAnalysisResponse> {
  const res = await fetchWithTimeout('/api/ai/trust-analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      optionalUrl: params.optionalUrl,
      language: params.language,
      ruleSummary: {
        indicatorScore: params.ruleResult.indicatorScore,
        band: params.ruleResult.band,
        triggeredCategories: params.ruleResult.indicators.map((i) => i.categoryLabel),
        evidenceSnippets: params.ruleResult.indicators.flatMap((i) => i.evidence).slice(0, 12),
      },
    }),
  });
  return parseApiJson<AiTrustAnalysisResponse>(res);
}

export async function requestAiTradingExplanation(params: {
  simulation: TradingTwinResult;
  language: SupportedLanguage;
}): Promise<AiTradingExplanationResponse> {
  const s = params.simulation;
  const res = await fetchWithTimeout('/api/ai/trading-explanation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: params.language,
      simulation: {
        scenarioLabel: s.scenarioLabel,
        startingCapital: s.startingCapital,
        entryPrice: s.entryPrice,
        exitPrice: s.exitPrice,
        priceChangePct: s.priceChangePct,
        chargeMode: s.chargeMode,
        transactionChargeInput: s.transactionChargeInput,
        original: {
          quantity: s.original.quantity,
          capitalExposure: s.original.capitalExposure,
          exposurePct: s.original.exposurePct,
          remainingCash: s.original.remainingCash,
          grossPnl: s.original.grossPnl,
          totalCharges: s.original.totalCharges,
          netPnl: s.original.netPnl,
          returnOnCapitalPct: s.original.returnOnCapitalPct,
          finalPortfolioValue: s.original.finalPortfolioValue,
          maxDrawdownPct: s.original.maxDrawdownPct,
        },
        twin: {
          quantity: s.twin.quantity,
          capitalExposure: s.twin.capitalExposure,
          exposurePct: s.twin.exposurePct,
          remainingCash: s.twin.remainingCash,
          grossPnl: s.twin.grossPnl,
          totalCharges: s.twin.totalCharges,
          netPnl: s.twin.netPnl,
          returnOnCapitalPct: s.twin.returnOnCapitalPct,
          finalPortfolioValue: s.twin.finalPortfolioValue,
          maxDrawdownPct: s.twin.maxDrawdownPct,
        },
      },
    }),
  });
  return parseApiJson<AiTradingExplanationResponse>(res);
}

export async function requestAiLearningCoach(params: {
  question: string;
  language: SupportedLanguage;
  context?: {
    tradingTwin?: {
      scenarioLabel: string;
      originalQty: number;
      twinQty: number;
      originalNetPnl: number;
      twinNetPnl: number;
      originalDrawdownPct: number;
      twinDrawdownPct: number;
    };
    riskSimulator?: {
      marketScenarioLabel: string;
      marketLoss: number;
      marketDrawdownPct: number;
      fraudScenarioLabel: string;
      hypotheticalFraudLoss: number;
      displayedFakeBalance: number;
      accessibleFunds: number;
    };
    trustBand?: string;
  };
}): Promise<AiLearningCoachResponse> {
  const res = await fetchWithTimeout('/api/ai/learning-coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiJson<AiLearningCoachResponse>(res);
}
