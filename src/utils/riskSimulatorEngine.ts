import type {
  FraudImpactInput,
  FraudImpactResult,
  FraudScenarioId,
  IndicatorCategory,
  IntegratedRiskComparison,
  MarketRiskInput,
  MarketRiskPoint,
  MarketRiskResult,
  MarketRiskScenarioId,
  TrustAnalysisResult,
  TrustImpactContext,
  ValidationIssue,
} from '../types';
import { formatCurrency, formatSignedPct } from './format';

export interface MarketRiskScenarioMeta {
  id: MarketRiskScenarioId;
  label: string;
  description: string;
  /** Hypothetical asset price multipliers relative to 1.00 starting price */
  multipliers: number[];
}

export const MARKET_RISK_SCENARIOS: MarketRiskScenarioMeta[] = [
  {
    id: 'market_crash',
    label: 'Market Crash',
    description: 'Severe broad selloff with brief relief bounce (-28.0% hypothetical asset move).',
    multipliers: [1.0, 0.94, 0.86, 0.89, 0.78, 0.71, 0.75, 0.72],
  },
  {
    id: 'price_gap',
    label: 'Sudden Price Gap',
    description: 'Abrupt overnight gap-down shock followed by choppy drift (-16.0% hypothetical move).',
    multipliers: [1.0, 1.01, 0.84, 0.86, 0.82, 0.85, 0.83, 0.84],
  },
  {
    id: 'high_volatility',
    label: 'High Volatility',
    description: 'Large two-way swings causing steep interim drawdowns (-9.0% ending move).',
    multipliers: [1.0, 1.12, 0.88, 1.08, 0.81, 0.97, 0.84, 0.91],
  },
  {
    id: 'custom',
    label: 'Custom Price Move',
    description: 'Apply your own hypothetical percentage gain or drop to the exposed capital.',
    multipliers: [1.0],
  },
];

export interface FraudScenarioMeta {
  id: FraudScenarioId;
  label: string;
  description: string;
  defaultPhantomGainPct: number;
  defaultAccessiblePct: number;
  defaultExtraFeeRatio: number;
}

export const FRAUD_SCENARIOS: FraudScenarioMeta[] = [
  {
    id: 'fake_app',
    label: 'Fake Trading App',
    description:
      'Hypothetical clone app displaying fabricated balance growth while deposits remain trapped outside regulated rails.',
    defaultPhantomGainPct: 45,
    defaultAccessiblePct: 0,
    defaultExtraFeeRatio: 0,
  },
  {
    id: 'misleading_profits',
    label: 'Misleading Displayed Profits',
    description:
      'Hypothetical screen shows steep "profits" to encourage top-ups; only a small teaser withdrawal succeeds.',
    defaultPhantomGainPct: 80,
    defaultAccessiblePct: 10,
    defaultExtraFeeRatio: 0.1,
  },
  {
    id: 'blocked_withdrawal',
    label: 'Blocked Withdrawal',
    description:
      'Hypothetical platform freezes payouts and demands an upfront "tax/unlock fee" before refusing release.',
    defaultPhantomGainPct: 55,
    defaultAccessiblePct: 0,
    defaultExtraFeeRatio: 0.15,
  },
  {
    id: 'unverified_offer',
    label: 'Unverified Investment Offer',
    description:
      'Hypothetical off-platform transfer with limited transparency and uncertain partial recoverability.',
    defaultPhantomGainPct: 30,
    defaultAccessiblePct: 15,
    defaultExtraFeeRatio: 0,
  },
];

function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function buildCustomMultipliers(movePct: number): number[] {
  const endMult = 1 + movePct / 100;
  // Smooth deterministic path hitting a realistic midpoint overshoot before ending at exact target move.
  const overshoot = movePct < 0 ? movePct * 1.12 : movePct * 0.85;
  const steps = [0, 0.25, 0.15, 0.55, 0.78, overshoot / (movePct || 1), 0.92, 1.0];
  if (movePct === 0) {
    return [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
  }
  return steps.map((fraction, idx) => {
    if (idx === 0) return 1.0;
    if (idx === steps.length - 1) return Math.max(0.01, endMult);
    return Math.max(0.01, 1 + (movePct / 100) * fraction);
  });
}

export function validateMarketRiskInput(input: MarketRiskInput): ValidationIssue[] {
  const errors: ValidationIssue[] = [];
  if (!Number.isFinite(input.startingCapital) || input.startingCapital <= 0) {
    errors.push({ field: 'general', message: 'Simulated starting capital must be greater than ₹0.' });
  }
  if (!Number.isFinite(input.exposurePct) || input.exposurePct < 0 || input.exposurePct > 100) {
    errors.push({ field: 'general', message: 'Capital exposure must be between 0% and 100%.' });
  }
  if (
    input.scenario === 'custom' &&
    (!Number.isFinite(input.customMovePct) || input.customMovePct < -99 || input.customMovePct > 500)
  ) {
    errors.push({
      field: 'general',
      message: 'Custom percentage price movement must be between -99% and +500%.',
    });
  }
  return errors;
}

export function runMarketRiskSimulation(
  input: MarketRiskInput,
): { ok: true; result: MarketRiskResult } | { ok: false; errors: ValidationIssue[] } {
  const errors = validateMarketRiskInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const meta =
    MARKET_RISK_SCENARIOS.find((s) => s.id === input.scenario) ?? MARKET_RISK_SCENARIOS[0];
  const multipliers =
    input.scenario === 'custom' ? buildCustomMultipliers(input.customMovePct) : meta.multipliers;

  const startingCapital = round2(input.startingCapital);
  const capitalExposure = round2(startingCapital * (input.exposurePct / 100));
  const cashReserve = round2(startingCapital - capitalExposure);

  let peak = startingCapital;
  let maxDrawdownAmount = 0;
  let maxDrawdownPct = 0;

  const path: MarketRiskPoint[] = multipliers.map((mult, idx) => {
    const positionValue = capitalExposure * mult;
    const portfolioValue = round2(cashReserve + positionValue);
    if (portfolioValue > peak) {
      peak = portfolioValue;
    }
    const drawdownAmount = round2(portfolioValue - peak);
    const drawdownPct = peak > 0 ? round2((drawdownAmount / peak) * 100) : 0;

    if (drawdownAmount < maxDrawdownAmount) {
      maxDrawdownAmount = drawdownAmount;
    }
    if (drawdownPct < maxDrawdownPct) {
      maxDrawdownPct = drawdownPct;
    }

    const label =
      idx === 0 ? 'Start' : idx === multipliers.length - 1 ? 'End' : `Step ${idx}`;
    return {
      step: idx,
      label,
      portfolioValue,
      drawdownPct,
    };
  });

  const finalPortfolioValue = path[path.length - 1]?.portfolioValue ?? startingCapital;
  const marketPnl = round2(finalPortfolioValue - startingCapital);
  const estimatedLoss = marketPnl < 0 ? round2(Math.abs(marketPnl)) : 0;
  const priceMovePct = round2((multipliers[multipliers.length - 1] - 1) * 100);

  return {
    ok: true,
    result: {
      scenario: input.scenario,
      scenarioLabel: meta.label,
      description: meta.description,
      startingCapital,
      capitalExposure,
      cashReserve,
      exposurePct: round2(input.exposurePct),
      priceMovePct,
      marketPnl,
      estimatedLoss,
      finalPortfolioValue,
      maxDrawdownAmount,
      maxDrawdownPct,
      path,
    },
  };
}

export function validateFraudImpactInput(input: FraudImpactInput): ValidationIssue[] {
  const errors: ValidationIssue[] = [];
  if (!Number.isFinite(input.originalDeposit) || input.originalDeposit <= 0) {
    errors.push({ field: 'general', message: 'Original deposited amount must be greater than ₹0.' });
  }
  if (!Number.isFinite(input.additionalFeePaid) || input.additionalFeePaid < 0) {
    errors.push({ field: 'general', message: 'Additional fee / top-up cannot be negative.' });
  }
  if (!Number.isFinite(input.phantomGainPct) || input.phantomGainPct < 0 || input.phantomGainPct > 1000) {
    errors.push({ field: 'general', message: 'Displayed hypothetical gain must be between 0% and 1000%.' });
  }
  if (
    !Number.isFinite(input.accessibleFundsPct) ||
    input.accessibleFundsPct < 0 ||
    input.accessibleFundsPct > 100
  ) {
    errors.push({ field: 'general', message: 'Hypothetical accessible funds % must be between 0% and 100%.' });
  }
  return errors;
}

export function runFraudImpactSimulation(
  input: FraudImpactInput,
): { ok: true; result: FraudImpactResult } | { ok: false; errors: ValidationIssue[] } {
  const errors = validateFraudImpactInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const meta = FRAUD_SCENARIOS.find((s) => s.id === input.scenario) ?? FRAUD_SCENARIOS[0];
  const originalDeposit = round2(input.originalDeposit);
  const additionalFeePaid = round2(input.additionalFeePaid);
  const totalOutOfPocket = round2(originalDeposit + additionalFeePaid);

  // Displayed fake screen balance reflects inflated phantom return on deposited capital.
  const displayedBalance = round2(originalDeposit * (1 + input.phantomGainPct / 100));
  const accessibleFunds = round2(totalOutOfPocket * (input.accessibleFundsPct / 100));
  const hypotheticalLoss = round2(totalOutOfPocket - accessibleFunds);
  const hypotheticalLossPct =
    totalOutOfPocket > 0 ? round2((hypotheticalLoss / totalOutOfPocket) * 100) : 0;
  const phantomExpectationGap = round2(displayedBalance - accessibleFunds);

  return {
    ok: true,
    result: {
      scenario: input.scenario,
      scenarioLabel: meta.label,
      description: meta.description,
      originalDeposit,
      additionalFeePaid,
      totalOutOfPocket,
      displayedBalance,
      accessibleFunds,
      hypotheticalLoss,
      hypotheticalLossPct,
      phantomExpectationGap,
    },
  };
}

export function buildIntegratedComparison(
  market: MarketRiskResult,
  fraud: FraudImpactResult,
): IntegratedRiskComparison {
  const lossDifference = round2(fraud.hypotheticalLoss - market.estimatedLoss);
  const remainingGap = round2(market.finalPortfolioValue - fraud.accessibleFunds);

  const explanations: string[] = [
    `Market Risk (${market.scenarioLabel}): ${formatSignedPct(market.priceMovePct, 1)} move on ${formatCurrency(market.capitalExposure, '₹', 2)} exposure resulted in ${market.marketPnl < 0 ? `an estimated loss of ${formatCurrency(market.estimatedLoss, '₹', 2)}` : `a simulated gain of ${formatCurrency(market.marketPnl, '₹', 2)}`}, leaving ${formatCurrency(market.finalPortfolioValue, '₹', 2)} in remaining portfolio value (cash + assets).`,
    `Hypothetical Fraud Impact (${fraud.scenarioLabel}): Out of ${formatCurrency(fraud.totalOutOfPocket, '₹', 2)} contributed, the fictional screen displayed ${formatCurrency(fraud.displayedBalance, '₹', 2)}, while only ${formatCurrency(fraud.accessibleFunds, '₹', 2)} remained accessible — a hypothetical loss of ${formatCurrency(fraud.hypotheticalLoss, '₹', 2)} (${fraud.hypotheticalLossPct.toFixed(1)}%).`,
    `Difference in loss magnitude (Fraud − Market): ${formatCurrency(lossDifference, '₹', 2)}. Regulated market losses leave uninvested cash and remaining securities under custody, whereas funds sent to unverified schemes may become illiquid or unrecoverable even while displaying phantom profits.`,
    'Separation note: These two simulations are calculated independently. Text indicators from the Digital Trust Analyzer never modify or inflate financial risk numbers.',
  ];

  return {
    market,
    fraud,
    lossDifference,
    remainingGap,
    chartData: [
      {
        category: 'Market Risk (Regulated)',
        accessibleOrRemaining: market.finalPortfolioValue,
        lossAmount: market.estimatedLoss,
        phantomShown: 0,
      },
      {
        category: 'Fraud Impact (Hypothetical)',
        accessibleOrRemaining: fraud.accessibleFunds,
        lossAmount: fraud.hypotheticalLoss,
        phantomShown: Math.max(0, round2(fraud.displayedBalance - fraud.accessibleFunds)),
      },
    ],
    explanations,
  };
}

/**
 * Maps Digital Trust Analyzer output to a suggested hypothetical fraud preset
 * WITHOUT altering any financial loss formula or claiming confirmed fraud.
 */
export function buildTrustImpactContext(result: TrustAnalysisResult): TrustImpactContext {
  const categories: IndicatorCategory[] = Array.from(
    new Set(result.indicators.map((i) => i.category)),
  );

  let suggestedFraudScenario: FraudScenarioId = 'unverified_offer';
  if (categories.includes('urgent_payment')) {
    suggestedFraudScenario = 'blocked_withdrawal';
  } else if (categories.includes('guaranteed_returns')) {
    suggestedFraudScenario = 'misleading_profits';
  } else if (categories.includes('suspicious_links') || categories.includes('sensitive_info')) {
    suggestedFraudScenario = 'fake_app';
  }

  return {
    sourceBand: result.band,
    indicatorCount: result.indicators.length,
    categories,
    suggestedFraudScenario,
    note:
      'Passed from Digital Trust Analyzer as communication context only. Pattern indicators do NOT confirm actual fraud and are kept strictly separate from financial calculations.',
  };
}
