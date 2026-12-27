import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildIntegratedComparison,
  buildTrustImpactContext,
  runFraudImpactSimulation,
  runMarketRiskSimulation,
} from '/tmp/riskSimulatorEngine.testbundle.mjs';

test('Market Risk scenarios compute exposure, loss, value, and drawdown accurately', () => {
  const crash = runMarketRiskSimulation({
    startingCapital: 100000,
    exposurePct: 80,
    scenario: 'market_crash',
    customMovePct: 0,
  });
  assert.equal(crash.ok, true);
  assert.equal(crash.result.capitalExposure, 80000);
  assert.equal(crash.result.cashReserve, 20000);
  // -28% of ₹80,000 exposure = -₹22,400 loss -> final ₹77,600
  assert.equal(crash.result.estimatedLoss, 22400);
  assert.equal(crash.result.finalPortfolioValue, 77600);
  // Path troughs at 0.71 -> ₹20,000 + ₹56,800 = ₹76,800 -> drawdown -₹23,200 (-23.2%)
  assert.equal(crash.result.maxDrawdownAmount, -23200);
  assert.equal(crash.result.maxDrawdownPct, -23.2);

  const gap = runMarketRiskSimulation({
    startingCapital: 100000,
    exposurePct: 50,
    scenario: 'price_gap',
    customMovePct: 0,
  });
  assert.equal(gap.ok, true);
  assert.equal(gap.result.estimatedLoss, 8000); // -16% on ₹50,000

  const vol = runMarketRiskSimulation({
    startingCapital: 100000,
    exposurePct: 100,
    scenario: 'high_volatility',
    customMovePct: 0,
  });
  assert.equal(vol.ok, true);
  assert.ok(vol.result.maxDrawdownPct < -20, 'High volatility peak-to-trough should exceed -20%');

  const customGain = runMarketRiskSimulation({
    startingCapital: 50000,
    exposurePct: 60,
    scenario: 'custom',
    customMovePct: 20,
  });
  assert.equal(customGain.ok, true);
  assert.equal(customGain.result.estimatedLoss, 0);
  assert.equal(customGain.result.marketPnl, 6000);
  assert.equal(customGain.result.finalPortfolioValue, 56000);
});

test('Digital Fraud Impact calculates deposit, fake balance, accessible funds, and loss', () => {
  const blocked = runFraudImpactSimulation({
    originalDeposit: 100000,
    additionalFeePaid: 15000,
    scenario: 'blocked_withdrawal',
    phantomGainPct: 55,
    accessibleFundsPct: 0,
  });
  assert.equal(blocked.ok, true);
  assert.equal(blocked.result.totalOutOfPocket, 115000);
  assert.equal(blocked.result.displayedBalance, 155000);
  assert.equal(blocked.result.accessibleFunds, 0);
  assert.equal(blocked.result.hypotheticalLoss, 115000);
  assert.equal(blocked.result.hypotheticalLossPct, 100);
  assert.equal(blocked.result.phantomExpectationGap, 155000);

  const partial = runFraudImpactSimulation({
    originalDeposit: 50000,
    additionalFeePaid: 0,
    scenario: 'misleading_profits',
    phantomGainPct: 80,
    accessibleFundsPct: 10,
  });
  assert.equal(partial.ok, true);
  assert.equal(partial.result.displayedBalance, 90000);
  assert.equal(partial.result.accessibleFunds, 5000);
  assert.equal(partial.result.hypotheticalLoss, 45000);
  assert.equal(partial.result.phantomExpectationGap, 85000);
});

test('Integrated comparison keeps market and fraud losses independent', () => {
  const market = runMarketRiskSimulation({
    startingCapital: 100000,
    exposurePct: 80,
    scenario: 'market_crash',
    customMovePct: 0,
  });
  const fraud = runFraudImpactSimulation({
    originalDeposit: 100000,
    additionalFeePaid: 10000,
    scenario: 'fake_app',
    phantomGainPct: 45,
    accessibleFundsPct: 0,
  });
  assert.equal(market.ok, true);
  assert.equal(fraud.ok, true);

  const cmp = buildIntegratedComparison(market.result, fraud.result);
  assert.equal(cmp.lossDifference, 87600); // 110,000 - 22,400
  assert.equal(cmp.remainingGap, 77600); // 77,600 - 0
  assert.equal(cmp.chartData.length, 2);
  assert.equal(cmp.chartData[0].phantomShown, 0);
  assert.equal(cmp.chartData[1].phantomShown, 145000);
});

test('Trust context maps indicator categories to suggested scenario without affecting math', () => {
  const ctx = buildTrustImpactContext({
    analyzedAt: 'now',
    inputCharCount: 120,
    inputWordCount: 20,
    indicatorScore: 70,
    band: 'High Caution Indicators',
    bandSummary: 'test',
    indicators: [
      {
        id: 'gr-assured',
        category: 'guaranteed_returns',
        categoryLabel: 'Guaranteed Return Claims',
        title: 'Assured return',
        severity: 'high',
        weight: 22,
        evidence: ['guaranteed return'],
        explanation: 'test',
      },
    ],
    urls: [],
    confirmedFacts: [],
    unknownInformation: [],
    verificationSteps: [],
    disclaimer: 'test',
  });
  assert.equal(ctx.suggestedFraudScenario, 'misleading_profits');
  assert.match(ctx.note, /separate from financial calculations/i);
});

test('Invalid inputs are rejected for both Market Risk and Fraud Impact', () => {
  assert.equal(
    runMarketRiskSimulation({
      startingCapital: -100,
      exposurePct: 50,
      scenario: 'market_crash',
      customMovePct: 0,
    }).ok,
    false,
  );
  assert.equal(
    runMarketRiskSimulation({
      startingCapital: 10000,
      exposurePct: 120,
      scenario: 'market_crash',
      customMovePct: 0,
    }).ok,
    false,
  );
  assert.equal(
    runMarketRiskSimulation({
      startingCapital: 10000,
      exposurePct: 50,
      scenario: 'custom',
      customMovePct: -100,
    }).ok,
    false,
  );
  assert.equal(
    runFraudImpactSimulation({
      originalDeposit: 0,
      additionalFeePaid: 0,
      scenario: 'fake_app',
      phantomGainPct: 20,
      accessibleFundsPct: 0,
    }).ok,
    false,
  );
  assert.equal(
    runFraudImpactSimulation({
      originalDeposit: 10000,
      additionalFeePaid: -500,
      scenario: 'fake_app',
      phantomGainPct: 20,
      accessibleFundsPct: 0,
    }).ok,
    false,
  );
  assert.equal(
    runFraudImpactSimulation({
      originalDeposit: 10000,
      additionalFeePaid: 0,
      scenario: 'fake_app',
      phantomGainPct: 20,
      accessibleFundsPct: 150,
    }).ok,
    false,
  );
});
