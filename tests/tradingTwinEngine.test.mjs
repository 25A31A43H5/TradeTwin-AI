import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runTradingTwinSimulation } from '/tmp/tradingTwinEngine.testbundle.mjs';

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function assertAccountingIdentities(portfolio, startingCapital) {
  assert.equal(
    portfolio.grossPnl,
    round2((portfolio.exitPrice - portfolio.entryPrice) * portfolio.quantity),
    'grossPnl identity mismatch',
  );
  assert.equal(
    portfolio.totalCharges,
    round2(portfolio.buyCharges + portfolio.sellCharges),
    'totalCharges identity mismatch',
  );
  assert.equal(
    portfolio.netPnl,
    round2(portfolio.grossPnl - portfolio.totalCharges),
    'netPnl identity mismatch',
  );
  assert.equal(
    portfolio.finalPortfolioValue,
    round2(startingCapital + portfolio.netPnl),
    'finalPortfolioValue identity mismatch',
  );
  assert.equal(
    portfolio.remainingCash,
    round2(startingCapital - portfolio.capitalExposure - portfolio.buyCharges),
    'remainingCash identity mismatch',
  );
  assert.ok(portfolio.maxDrawdownAmount <= 0, 'maxDrawdownAmount should be <= 0');
  assert.ok(portfolio.maxDrawdownPct <= 0, 'maxDrawdownPct should be <= 0');
}

test('Rising (bullish) market produces accurate P&L, exposure, and drawdown', () => {
  const outcome = runTradingTwinSimulation({
    startingCapital: 100000,
    entryPrice: 500,
    originalQty: 120,
    alternativeQty: 60,
    chargeMode: 'percent',
    transactionCharge: 0.1,
    scenario: 'bullish',
  });

  assert.equal(outcome.ok, true);
  const res = outcome.result;
  assert.ok(res);
  assert.ok(res.priceChangePct > 0, 'Bullish priceChangePct should be positive');
  assertAccountingIdentities(res.original, 100000);
  assertAccountingIdentities(res.twin, 100000);

  // Larger position captures more gross/net profit, pays higher % fees, leaves less cash
  assert.ok(res.original.grossPnl > res.twin.grossPnl);
  assert.ok(res.original.netPnl > res.twin.netPnl);
  assert.ok(res.original.totalCharges > res.twin.totalCharges);
  assert.ok(res.original.remainingCash < res.twin.remainingCash);
  assert.ok(res.original.maxDrawdownPct < res.twin.maxDrawdownPct, 'Larger size should have deeper % drawdown');

  // Verify neutral tradeoff note never claims one strategy is always better
  assert.match(res.tradeoffNote, /neither sizing choice is universally better/i);
});

test('Falling (bearish) market magnifies loss for larger quantity', () => {
  const outcome = runTradingTwinSimulation({
    startingCapital: 100000,
    entryPrice: 500,
    originalQty: 100,
    alternativeQty: 40,
    chargeMode: 'percent',
    transactionCharge: 0.15,
    scenario: 'bearish',
  });

  assert.equal(outcome.ok, true);
  const res = outcome.result;
  assert.ok(res);
  assert.ok(res.priceChangePct < 0, 'Bearish priceChangePct should be negative');
  assertAccountingIdentities(res.original, 100000);
  assertAccountingIdentities(res.twin, 100000);

  assert.ok(res.original.netPnl < res.twin.netPnl, 'Smaller qty should lose less in a falling market');
  assert.ok(res.twin.finalPortfolioValue > res.original.finalPortfolioValue);
  assert.ok(res.twin.maxDrawdownPct > res.original.maxDrawdownPct, 'Smaller qty should have shallower % drawdown');
});

test('Transaction charges: flat round-trip fee splits cleanly and drags flat custom path', () => {
  const outcome = runTradingTwinSimulation({
    startingCapital: 50000,
    entryPrice: 100,
    originalQty: 200,
    alternativeQty: 0,
    chargeMode: 'flat',
    transactionCharge: 50.01,
    scenario: 'custom',
    customPricePathText: '105, 95, 100',
  });

  assert.equal(outcome.ok, true);
  const res = outcome.result;
  assert.ok(res);
  assertAccountingIdentities(res.original, 50000);
  assertAccountingIdentities(res.twin, 50000);

  // Flat odd charge splits cleanly to exact total for active trade
  assert.equal(res.original.totalCharges, 50.01);
  assert.equal(res.original.grossPnl, 0);
  assert.equal(res.original.netPnl, -50.01);

  // Peak was 51,000 - 25 = 50,975 at T1 (price 105); trough was 49,000 - 25 = 48,975 at T2 (price 95)
  // Drawdown from peak 50,975 to 48,975 = -2,000
  assert.equal(res.original.maxDrawdownAmount, -2000);

  // Zero-quantity portfolio incurs zero charges and zero drawdown
  assert.equal(res.twin.totalCharges, 0);
  assert.equal(res.twin.netPnl, 0);
  assert.equal(res.twin.maxDrawdownPct, 0);
  assert.equal(res.twin.finalPortfolioValue, 50000);
});

test('Transaction charges: percent per leg scales with turnover on sideways market', () => {
  const outcome = runTradingTwinSimulation({
    startingCapital: 100000,
    entryPrice: 200,
    originalQty: 300,
    alternativeQty: 150,
    chargeMode: 'percent',
    transactionCharge: 0.2,
    scenario: 'sideways',
  });

  assert.equal(outcome.ok, true);
  const res = outcome.result;
  assert.ok(res);
  assertAccountingIdentities(res.original, 100000);
  assertAccountingIdentities(res.twin, 100000);

  // Original has 2x qty, so total charges are exactly 2x Twin charges
  assert.equal(res.original.totalCharges, round2(res.twin.totalCharges * 2));
});

test('Invalid inputs are rejected clearly', () => {
  const badCapital = runTradingTwinSimulation({
    startingCapital: 0,
    entryPrice: 500,
    originalQty: 10,
    alternativeQty: 5,
    chargeMode: 'flat',
    transactionCharge: 20,
    scenario: 'bullish',
  });
  assert.equal(badCapital.ok, false);
  assert.ok(badCapital.errors.some((e) => e.field === 'startingCapital'));

  const badPrice = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: -50,
    originalQty: 10,
    alternativeQty: 5,
    chargeMode: 'flat',
    transactionCharge: 20,
    scenario: 'bullish',
  });
  assert.equal(badPrice.ok, false);
  assert.ok(badPrice.errors.some((e) => e.field === 'entryPrice'));

  const fractionalQty = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: 100,
    originalQty: 10.5,
    alternativeQty: -2,
    chargeMode: 'flat',
    transactionCharge: 20,
    scenario: 'bullish',
  });
  assert.equal(fractionalQty.ok, false);
  assert.ok(fractionalQty.errors.some((e) => e.field === 'originalQty'));
  assert.ok(fractionalQty.errors.some((e) => e.field === 'alternativeQty'));

  const badCharges = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: 100,
    originalQty: 10,
    alternativeQty: 5,
    chargeMode: 'percent',
    transactionCharge: 30,
    scenario: 'bullish',
  });
  assert.equal(badCharges.ok, false);
  assert.ok(badCharges.errors.some((e) => e.field === 'transactionCharge'));

  // Trade exceeds available virtual capital solely due to buy-side charges!
  const overWithCharges = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: 100,
    originalQty: 100, // exact ₹10,000 exposure, buy charge pushes over ₹10,000
    alternativeQty: 50,
    chargeMode: 'percent',
    transactionCharge: 0.5,
    scenario: 'bullish',
  });
  assert.equal(overWithCharges.ok, false);
  assert.ok(overWithCharges.errors.some((e) => e.field === 'originalQty' && e.message.includes('exceeding available capital')));

  // Bad custom price path
  const badCustom = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: 100,
    originalQty: 10,
    alternativeQty: 5,
    chargeMode: 'flat',
    transactionCharge: 0,
    scenario: 'custom',
    customPricePathText: '110, abc, -20',
  });
  assert.equal(badCustom.ok, false);
  assert.ok(badCustom.errors.some((e) => e.field === 'customPricePathText'));

  const emptyCustom = runTradingTwinSimulation({
    startingCapital: 10000,
    entryPrice: 100,
    originalQty: 10,
    alternativeQty: 5,
    chargeMode: 'flat',
    transactionCharge: 0,
    scenario: 'custom',
    customPricePathText: '   ',
  });
  assert.equal(emptyCustom.ok, false);
  assert.ok(emptyCustom.errors.some((e) => e.field === 'customPricePathText'));
});
