import type {
  ChargeMode,
  MarketScenarioId,
  PortfolioSimulationMetrics,
  PortfolioStepPoint,
  TradingTwinInput,
  TradingTwinRunOutcome,
  TwinComparisonPoint,
  ValidationIssue,
} from '../types';
import { formatCurrency, formatSignedPct } from './format';

export interface ScenarioDefinition {
  id: MarketScenarioId;
  label: string;
  description: string;
  multipliers: number[];
}

/**
 * Clearly fictional, deterministic price multipliers relative to the user's entry price.
 * Used strictly for educational simulation — not derived from live market feeds.
 */
export const MARKET_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'bullish',
    label: 'Bullish (Fictional)',
    description: 'Gradual upward trend with minor pullbacks (+14.5% illustrative move).',
    multipliers: [1.0, 1.024, 1.015, 1.048, 1.062, 1.051, 1.089, 1.114, 1.102, 1.145],
  },
  {
    id: 'bearish',
    label: 'Bearish (Fictional)',
    description: 'Sustained decline with brief relief bounces (-13.8% illustrative move).',
    multipliers: [1.0, 0.985, 0.996, 0.958, 0.934, 0.946, 0.912, 0.884, 0.895, 0.862],
  },
  {
    id: 'sideways',
    label: 'Sideways (Fictional)',
    description: 'Choppy range-bound path ending nearly flat (+0.2% illustrative move).',
    multipliers: [1.0, 1.018, 0.989, 1.012, 0.993, 1.021, 0.986, 1.009, 0.995, 1.002],
  },
  {
    id: 'custom',
    label: 'Custom Price Path',
    description: 'Enter your own comma-separated post-entry INR prices starting after T0.',
    multipliers: [1.0],
  },
];

function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function parseCustomPricePath(
  rawText: string,
  entryPrice: number,
): { ok: true; prices: number[] } | { ok: false; error: string } {
  const cleaned = rawText.trim();
  if (!cleaned) {
    return {
      ok: false,
      error: 'Custom price path is empty. Enter one or more comma-separated INR prices (e.g. 520, 505, 540).',
    };
  }

  const tokens = cleaned
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      ok: false,
      error: 'Enter at least one valid positive post-entry price for the custom scenario.',
    };
  }

  const parsedPrices: number[] = [];
  for (const token of tokens) {
    const normalized = token.replace(/₹/g, '').replace(/,/g, '');
    const num = Number(normalized);
    if (!Number.isFinite(num) || num <= 0) {
      return {
        ok: false,
        error: `Invalid price "${token}" in custom path. Every price must be a positive number.`,
      };
    }
    parsedPrices.push(round2(num));
  }

  if (parsedPrices.length > 30) {
    return {
      ok: false,
      error: 'Custom price path supports up to 30 post-entry price points.',
    };
  }

  return { ok: true, prices: [round2(entryPrice), ...parsedPrices] };
}

function computeCharges(
  entryCost: number,
  exitValue: number,
  quantity: number,
  chargeMode: ChargeMode,
  chargeValue: number,
): { buyCharges: number; sellCharges: number; totalCharges: number } {
  if (quantity === 0 || chargeValue === 0) {
    return { buyCharges: 0, sellCharges: 0, totalCharges: 0 };
  }

  if (chargeMode === 'percent') {
    const rate = chargeValue / 100;
    const buyCharges = round2(entryCost * rate);
    const sellCharges = round2(exitValue * rate);
    return { buyCharges, sellCharges, totalCharges: round2(buyCharges + sellCharges) };
  }

  // Flat INR total round-trip charge split cleanly so buy + sell equals the exact entered fee.
  const buyCharges = round2(chargeValue / 2);
  const sellCharges = round2(chargeValue - buyCharges);
  return { buyCharges, sellCharges, totalCharges: round2(buyCharges + sellCharges) };
}

export function validateTradingTwinInput(
  input: TradingTwinInput,
): { errors: ValidationIssue[]; pricePath: number[] } {
  const errors: ValidationIssue[] = [];

  if (!Number.isFinite(input.startingCapital) || input.startingCapital <= 0) {
    errors.push({
      field: 'startingCapital',
      message: 'Virtual starting capital must be greater than ₹0.',
    });
  }

  if (!Number.isFinite(input.entryPrice) || input.entryPrice <= 0) {
    errors.push({
      field: 'entryPrice',
      message: 'Stock entry price must be greater than ₹0.',
    });
  }

  if (!Number.isInteger(input.originalQty) || input.originalQty < 0) {
    errors.push({
      field: 'originalQty',
      message: 'Original trading quantity must be a non-negative whole number.',
    });
  }

  if (!Number.isInteger(input.alternativeQty) || input.alternativeQty < 0) {
    errors.push({
      field: 'alternativeQty',
      message: 'Digital Twin quantity must be a non-negative whole number.',
    });
  }

  if (!Number.isFinite(input.transactionCharge) || input.transactionCharge < 0) {
    errors.push({
      field: 'transactionCharge',
      message: 'Transaction charges cannot be negative.',
    });
  } else if (input.chargeMode === 'percent' && input.transactionCharge >= 25) {
    errors.push({
      field: 'transactionCharge',
      message: 'Percentage transaction charges per leg must be less than 25%.',
    });
  }

  let pricePath: number[] = [];
  if (input.entryPrice > 0 && Number.isFinite(input.entryPrice)) {
    if (input.scenario === 'custom') {
      const parsed = parseCustomPricePath(input.customPricePathText ?? '', input.entryPrice);
      if (!parsed.ok) {
        errors.push({ field: 'customPricePathText', message: parsed.error });
      } else {
        pricePath = parsed.prices;
      }
    } else {
      const def = MARKET_SCENARIOS.find((s) => s.id === input.scenario) ?? MARKET_SCENARIOS[0];
      pricePath = def.multipliers.map((m) => round2(input.entryPrice * m));
    }
  }

  // Capital adequacy check including buy-side transaction charges.
  const canCheckCapital =
    Number.isFinite(input.startingCapital) &&
    input.startingCapital > 0 &&
    Number.isFinite(input.entryPrice) &&
    input.entryPrice > 0 &&
    Number.isFinite(input.transactionCharge) &&
    input.transactionCharge >= 0;

  if (canCheckCapital) {
    const checkQty = (
      field: 'originalQty' | 'alternativeQty',
      label: string,
      qty: number,
    ) => {
      if (!Number.isInteger(qty) || qty <= 0) return;
      const entryCost = round2(input.entryPrice * qty);
      const { buyCharges } = computeCharges(
        entryCost,
        entryCost,
        qty,
        input.chargeMode,
        input.transactionCharge,
      );
      const required = round2(entryCost + buyCharges);
      if (required > input.startingCapital) {
        const shortfall = round2(required - input.startingCapital);
        errors.push({
          field,
          message: `${label} (${qty} shares) requires ${formatCurrency(required, '₹', 2)} including buy charges, exceeding available capital (${formatCurrency(input.startingCapital, '₹', 2)}) by ${formatCurrency(shortfall, '₹', 2)}.`,
        });
      }
    };

    checkQty('originalQty', 'Original Trader', input.originalQty);
    checkQty('alternativeQty', 'Digital Twin', input.alternativeQty);
  }

  return { errors, pricePath };
}

function simulateSinglePortfolio(
  name: 'Original Trader' | 'Digital Twin',
  quantity: number,
  startingCapital: number,
  pricePath: number[],
  chargeMode: ChargeMode,
  chargeValue: number,
): PortfolioSimulationMetrics {
  const entryPrice = pricePath[0];
  const exitPrice = pricePath[pricePath.length - 1];
  const capitalExposure = round2(entryPrice * quantity);
  const exposurePct = round2((capitalExposure / startingCapital) * 100);
  const exitValue = round2(exitPrice * quantity);

  const { buyCharges, sellCharges, totalCharges } = computeCharges(
    capitalExposure,
    exitValue,
    quantity,
    chargeMode,
    chargeValue,
  );

  const remainingCash = round2(startingCapital - capitalExposure - buyCharges);
  const grossPnl = round2((exitPrice - entryPrice) * quantity);
  const netPnl = round2(grossPnl - totalCharges);
  const returnOnCapitalPct = round2((netPnl / startingCapital) * 100);

  let peak = startingCapital;
  let maxDrawdownAmount = 0;
  let maxDrawdownPct = 0;

  const points: PortfolioStepPoint[] = pricePath.map((price, idx) => {
    const isLast = idx === pricePath.length - 1;
    const rawValue = remainingCash + price * quantity - (isLast ? sellCharges : 0);
    const portfolioValue = round2(rawValue);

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

    const label = idx === 0 ? 'T0 (Entry)' : isLast ? `T${idx} (Exit)` : `T${idx}`;
    return {
      step: idx,
      label,
      price,
      portfolioValue,
      drawdownAmount,
      drawdownPct,
    };
  });

  const finalPortfolioValue = points[points.length - 1]?.portfolioValue ?? startingCapital;

  return {
    name,
    quantity,
    entryPrice,
    exitPrice,
    capitalExposure,
    exposurePct,
    remainingCash,
    grossPnl,
    buyCharges,
    sellCharges,
    totalCharges,
    netPnl,
    returnOnCapitalPct,
    finalPortfolioValue,
    maxDrawdownAmount,
    maxDrawdownPct,
    points,
  };
}

function buildBalancedExplanations(
  original: PortfolioSimulationMetrics,
  twin: PortfolioSimulationMetrics,
  priceChangePct: number,
  chargeMode: ChargeMode,
): { explanations: string[]; tradeoffNote: string } {
  const explanations: string[] = [];
  const netDelta = round2(twin.netPnl - original.netPnl);
  const expDelta = round2(twin.capitalExposure - original.capitalExposure);
  const chargeDelta = round2(twin.totalCharges - original.totalCharges);
  const ddDelta = round2(Math.abs(twin.maxDrawdownPct) - Math.abs(original.maxDrawdownPct));

  if (original.quantity === twin.quantity) {
    explanations.push(
      `Both portfolios used identical quantities (${original.quantity} shares), resulting in the same exposure, charges, and net P&L of ${formatCurrency(original.netPnl, '₹', 2)}.`,
    );
  } else {
    const larger = twin.quantity > original.quantity ? twin : original;
    const smaller = twin.quantity > original.quantity ? original : twin;
    const qtyDiff = larger.quantity - smaller.quantity;

    explanations.push(
      `${larger.name} held ${qtyDiff} more share(s) than ${smaller.name} (${formatCurrency(Math.abs(expDelta), '₹', 2)} difference in capital exposure), leaving ${smaller.name} with more uninvested cash buffer (${formatCurrency(smaller.remainingCash, '₹', 2)} vs ${formatCurrency(larger.remainingCash, '₹', 2)}).`,
    );

    if (priceChangePct > 0) {
      explanations.push(
        `In this rising fictional path (${formatSignedPct(priceChangePct)}), the Net P&L difference between Digital Twin and Original Trader is ${formatCurrency(netDelta, '₹', 2)}. Larger position sizing captured more gross upside while carrying higher peak-to-trough exposure.`,
      );
    } else if (priceChangePct < 0) {
      explanations.push(
        `In this falling fictional path (${formatSignedPct(priceChangePct)}), the Net P&L difference between Digital Twin and Original Trader is ${formatCurrency(netDelta, '₹', 2)}. Smaller position sizing reduced downside loss and preserved more virtual capital.`,
      );
    } else {
      explanations.push(
        `Because entry and exit prices matched (${formatSignedPct(priceChangePct)}), price movement did not separate gross P&L; transaction charges account for the entire net difference.`,
      );
    }
  }

  if (chargeMode === 'percent') {
    explanations.push(
      `Under percentage-based charges, total fee difference (Twin − Original) was ${formatCurrency(chargeDelta, '₹', 2)} because charges scale directly with traded turnover.`,
    );
  } else {
    explanations.push(
      `Under flat round-trip charges, any portfolio with quantity > 0 paid the same fixed fee (${formatCurrency(Math.max(original.totalCharges, twin.totalCharges), '₹', 2)}), which impacts smaller positions proportionally more relative to gross gain.`,
    );
  }

  if (ddDelta !== 0) {
    explanations.push(
      `Maximum simulated drawdown moved from ${original.maxDrawdownPct.toFixed(2)}% (Original) to ${twin.maxDrawdownPct.toFixed(2)}% (Digital Twin).`,
    );
  }

  const tradeoffNote =
    'Neither sizing choice is universally better. Larger quantities amplify both gains and losses (and percentage-based fees), while smaller quantities keep more cash in reserve and narrow drawdowns at the cost of lower participation if prices rise.';

  return { explanations, tradeoffNote };
}

export function runTradingTwinSimulation(input: TradingTwinInput): TradingTwinRunOutcome {
  const { errors, pricePath } = validateTradingTwinInput(input);
  if (errors.length > 0 || pricePath.length < 2) {
    return { ok: false, errors, result: null };
  }

  const original = simulateSinglePortfolio(
    'Original Trader',
    input.originalQty,
    input.startingCapital,
    pricePath,
    input.chargeMode,
    input.transactionCharge,
  );

  const twin = simulateSinglePortfolio(
    'Digital Twin',
    input.alternativeQty,
    input.startingCapital,
    pricePath,
    input.chargeMode,
    input.transactionCharge,
  );

  const entryPrice = pricePath[0];
  const exitPrice = pricePath[pricePath.length - 1];
  const priceChangePct = round2(((exitPrice - entryPrice) / entryPrice) * 100);

  const comparisonSeries: TwinComparisonPoint[] = pricePath.map((price, idx) => {
    const o = original.points[idx];
    const t = twin.points[idx];
    return {
      step: idx,
      label: o.label,
      price,
      originalValue: o.portfolioValue,
      twinValue: t.portfolioValue,
      originalDrawdownPct: o.drawdownPct,
      twinDrawdownPct: t.drawdownPct,
      valueDelta: round2(t.portfolioValue - o.portfolioValue),
    };
  });

  const scenarioDef =
    MARKET_SCENARIOS.find((s) => s.id === input.scenario) ?? MARKET_SCENARIOS[0];
  const { explanations, tradeoffNote } = buildBalancedExplanations(
    original,
    twin,
    priceChangePct,
    input.chargeMode,
  );

  return {
    ok: true,
    errors: [],
    result: {
      scenario: input.scenario,
      scenarioLabel: scenarioDef.label,
      scenarioDisclaimer:
        'Fictional simulated price path for educational comparison only — not live market data or investment advice.',
      chargeMode: input.chargeMode,
      transactionChargeInput: input.transactionCharge,
      startingCapital: round2(input.startingCapital),
      entryPrice,
      exitPrice,
      priceChangePct,
      pricePath: comparisonSeries.map((c) => ({ label: c.label, price: c.price })),
      original,
      twin,
      comparisonSeries,
      netPnlDelta: round2(twin.netPnl - original.netPnl),
      exposureDelta: round2(twin.capitalExposure - original.capitalExposure),
      chargesDelta: round2(twin.totalCharges - original.totalCharges),
      drawdownDeltaPct: round2(twin.maxDrawdownPct - original.maxDrawdownPct),
      explanations,
      tradeoffNote,
    },
  };
}
