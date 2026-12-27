import type { RiskParameters, RiskSimulationResult, TrustLevel } from '../types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function classifyRiskIndex(index: number): TrustLevel {
  if (index < 32) return 'Low Risk';
  if (index < 55) return 'Moderate';
  if (index < 76) return 'Elevated';
  return 'Critical';
}

/**
 * Transparent, deterministic, client-side formula used strictly for UI simulation preview.
 * Not predictive financial advice, not VaR from live market history.
 */
export function runDeterministicRiskSimulation(params: RiskParameters): RiskSimulationResult {
  const exposureFraction = params.exposurePct / 100;
  const effectiveCapitalAtRisk = params.initialCapital * exposureFraction * params.leverage;
  const volFactor = params.volatilityShockPct / 100;

  // Lower trust threshold allows weaker counterparties, applying an illustrative penalty.
  const trustGap = Math.max(0, 80 - params.trustThreshold);
  const counterpartyPenaltyPct = Number((trustGap * 0.14).toFixed(1));

  // Illustrative parametric loss estimates (1.65 sigma proxy + stop-loss dampening).
  const stopDampening = clamp(0.45 + params.stopLossPct / 40, 0.55, 1.0);
  const estimatedVar95 = Math.round(effectiveCapitalAtRisk * volFactor * 0.62 * stopDampening);
  const estimatedStressLoss = Math.round(
    effectiveCapitalAtRisk * (volFactor * 1.15 + counterpartyPenaltyPct / 100),
  );

  const adjustedDrawdownPct = Number(
    clamp((estimatedStressLoss / Math.max(1, params.initialCapital)) * 100, 1, 95).toFixed(1),
  );

  const riskIndex = Math.round(
    clamp(
      params.exposurePct * 0.34 +
        (params.leverage - 1) * 14 +
        params.volatilityShockPct * 0.72 +
        trustGap * 0.45 -
        (25 - params.stopLossPct) * 0.25,
      8,
      98,
    ),
  );

  const scenarioBars = [
    {
      scenario: 'Mild Pullback',
      projectedPnl: Math.round(-estimatedVar95 * 0.38),
      benchmarkPnl: Math.round(-params.initialCapital * 0.045),
    },
    {
      scenario: 'Vol Spike (+15%)',
      projectedPnl: Math.round(-estimatedVar95 * 0.85),
      benchmarkPnl: Math.round(-params.initialCapital * 0.095),
    },
    {
      scenario: 'Spoof Alert',
      projectedPnl: Math.round(-estimatedVar95 * (0.55 + trustGap / 100)),
      benchmarkPnl: Math.round(-params.initialCapital * 0.06),
    },
    {
      scenario: 'Liquidity Freeze',
      projectedPnl: Math.round(-estimatedStressLoss * 0.92),
      benchmarkPnl: Math.round(-params.initialCapital * 0.16),
    },
    {
      scenario: 'Recovery Drift',
      projectedPnl: Math.round(effectiveCapitalAtRisk * 0.065 * (1 - volFactor * 0.5)),
      benchmarkPnl: Math.round(params.initialCapital * 0.055),
    },
  ];

  const radarMetrics = [
    {
      axis: 'Market',
      score: Math.round(clamp(100 - params.volatilityShockPct * 1.45, 18, 95)),
      baseline: 72,
    },
    {
      axis: 'Leverage',
      score: Math.round(clamp(100 - (params.leverage - 1) * 20, 15, 96)),
      baseline: 78,
    },
    {
      axis: 'Trust Gate',
      score: Math.round(clamp(params.trustThreshold, 20, 98)),
      baseline: 75,
    },
    {
      axis: 'Liquidity',
      score: Math.round(clamp(100 - params.exposurePct * 0.55, 22, 92)),
      baseline: 68,
    },
    {
      axis: 'Stop Control',
      score: Math.round(clamp(100 - params.stopLossPct * 2.1, 20, 94)),
      baseline: 74,
    },
  ];

  return {
    estimatedVar95,
    estimatedStressLoss,
    adjustedDrawdownPct,
    counterpartyPenaltyPct,
    riskIndex,
    riskBand: classifyRiskIndex(riskIndex),
    radarMetrics,
    scenarioBars,
  };
}
