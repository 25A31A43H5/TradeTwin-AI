import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Play,
  RotateCcw,
  ShieldAlert,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext';
import { riskEntry } from '../utils/history';
import { useSimulationContext } from '../context/SimulationContext';
import { FraudImpactChart } from '../components/charts/FraudImpactChart';
import { IntegratedRiskChart } from '../components/charts/IntegratedRiskChart';
import { MarketShockPathChart } from '../components/charts/MarketShockPathChart';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import { SliderControl } from '../components/ui/SliderControl';
import type {
  FraudImpactInput,
  FraudImpactResult,
  FraudScenarioId,
  MarketRiskInput,
  MarketRiskResult,
  MarketRiskScenarioId,
  TrustImpactContext,
  ValidationIssue,
} from '../types';
import { formatCurrency, formatSignedPct } from '../utils/format';
import {
  buildIntegratedComparison,
  FRAUD_SCENARIOS,
  MARKET_RISK_SCENARIOS,
  runFraudImpactSimulation,
  runMarketRiskSimulation,
} from '../utils/riskSimulatorEngine';

const DEFAULT_MARKET_INPUT: MarketRiskInput = {
  startingCapital: 100000,
  exposurePct: 80,
  scenario: 'market_crash',
  customMovePct: -20,
};

function createFraudInputForScenario(
  scenarioId: FraudScenarioId,
  originalDeposit = 100000,
): FraudImpactInput {
  const meta = FRAUD_SCENARIOS.find((s) => s.id === scenarioId) ?? FRAUD_SCENARIOS[0];
  return {
    originalDeposit,
    additionalFeePaid: Math.round(originalDeposit * meta.defaultExtraFeeRatio),
    scenario: meta.id,
    phantomGainPct: meta.defaultPhantomGainPct,
    accessibleFundsPct: meta.defaultAccessiblePct,
  };
}

type SimulatorView = 'all' | 'market' | 'fraud' | 'compare';

export function RiskSimulatorPage() {
  const location = useLocation();
  const { setLatestRiskComparison } = useSimulationContext();
  const {record}=useWorkspace();
  const initialState = location.state as { trustContext?: TrustImpactContext } | null;
  const [trustContext, setTrustContext] = useState<TrustImpactContext | null>(
    initialState?.trustContext ?? null,
  );
  const [activeView, setActiveView] = useState<SimulatorView>('all');

  // Market Risk State
  const [marketInput, setMarketInput] = useState<MarketRiskInput>(DEFAULT_MARKET_INPUT);
  const [marketErrors, setMarketErrors] = useState<ValidationIssue[]>([]);
  const [marketResult, setMarketResult] = useState<MarketRiskResult>(() => {
    const res = runMarketRiskSimulation(DEFAULT_MARKET_INPUT);
    if (!res.ok) throw new Error('Default market risk input should be valid');
    return res.result;
  });

  // Digital Fraud Impact State (independent from Market Risk)
  const initialFraudScenario = initialState?.trustContext?.suggestedFraudScenario ?? 'blocked_withdrawal';
  const [fraudInput, setFraudInput] = useState<FraudImpactInput>(() =>
    createFraudInputForScenario(initialFraudScenario, 100000),
  );
  const [fraudErrors, setFraudErrors] = useState<ValidationIssue[]>([]);
  const [fraudResult, setFraudResult] = useState<FraudImpactResult>(() => {
    const res = runFraudImpactSimulation(createFraudInputForScenario(initialFraudScenario, 100000));
    if (!res.ok) throw new Error('Default fraud impact input should be valid');
    return res.result;
  });

  const integrated = useMemo(
    () => buildIntegratedComparison(marketResult, fraudResult),
    [marketResult, fraudResult],
  );

  const handleRunMarket = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const outcome = runMarketRiskSimulation(marketInput);
    if (!outcome.ok) {
      setMarketErrors(outcome.errors);
      return;
    }
    setMarketErrors([]);
    setMarketResult(outcome.result);
    const comparison=buildIntegratedComparison(outcome.result,fraudResult);
    setLatestRiskComparison(comparison);
    record(riskEntry(comparison));
  };

  const handleRunFraud = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const outcome = runFraudImpactSimulation(fraudInput);
    if (!outcome.ok) {
      setFraudErrors(outcome.errors);
      return;
    }
    setFraudErrors([]);
    setFraudResult(outcome.result);
    const comparison=buildIntegratedComparison(marketResult,outcome.result);
    setLatestRiskComparison(comparison);
    record(riskEntry(comparison));
  };

  const handleSelectFraudScenario = (scenarioId: FraudScenarioId) => {
    const next = createFraudInputForScenario(
      scenarioId,
      Number.isFinite(fraudInput.originalDeposit) && fraudInput.originalDeposit > 0
        ? fraudInput.originalDeposit
        : 100000,
    );
    setFraudInput(next);
    const outcome = runFraudImpactSimulation(next);
    if (outcome.ok) {
      setFraudErrors([]);
      setFraudResult(outcome.result);
    }
  };

  const handleSelectMarketScenario = (scenarioId: MarketRiskScenarioId) => {
    const next = { ...marketInput, scenario: scenarioId };
    setMarketInput(next);
    const outcome = runMarketRiskSimulation(next);
    if (outcome.ok) {
      setMarketErrors([]);
      setMarketResult(outcome.result);
    }
  };

  const handleResetAll = () => {
    setMarketInput(DEFAULT_MARKET_INPUT);
    setMarketErrors([]);
    const mRes = runMarketRiskSimulation(DEFAULT_MARKET_INPUT);
    if (mRes.ok) setMarketResult(mRes.result);

    const fDefault = createFraudInputForScenario('blocked_withdrawal', 100000);
    setFraudInput(fDefault);
    setFraudErrors([]);
    const fRes = runFraudImpactSimulation(fDefault);
    if (fRes.ok) setFraudResult(fRes.result);
  };

  const showMarket = activeView === 'all' || activeView === 'market';
  const showFraud = activeView === 'all' || activeView === 'fraud';
  const showCompare = activeView === 'all' || activeView === 'compare';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Simulator"
        description="Run independent Market Risk and hypothetical Digital Fraud Impact simulations, then compare their liquidity and loss mechanics side by side."
        badgeText="Deterministic Hypothetical Models"
        actions={
          <Button variant="secondary" size="sm" onClick={handleResetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Scenarios
          </Button>
        }
      />

      <SectionNotice title="Hypothetical Scenarios Only" tone="info">
        All calculations use deterministic TypeScript formulas on clearly labeled hypothetical INR
        scenarios. This tool does <strong>not</strong> predict real market outcomes, detect actual
        fraud, or report real financial losses.
      </SectionNotice>

      {/* Imported Digital Trust Analyzer Context (kept strictly separate from math) */}
      {trustContext && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span className="font-semibold text-amber-200">
                Imported Digital Trust Analyzer Context (Separate from Financial Math)
              </span>
              <Badge tone="amber">{trustContext.sourceBand}</Badge>
              <Badge tone="slate">{trustContext.indicatorCount} indicator(s)</Badge>
            </div>
            <p className="leading-relaxed text-ink-secondary">{trustContext.note}</p>
            <p className="text-[11px] text-ink-muted">
              Pre-selected hypothetical fraud scenario:{' '}
              <strong className="text-ink-primary">
                {(FRAUD_SCENARIOS.find((s) => s.id === trustContext.suggestedFraudScenario) ?? FRAUD_SCENARIOS[0]).label}
              </strong>
              {trustContext.categories.length > 0 && (
                <> · Flagged categories: {trustContext.categories.join(', ').replace(/_/g, ' ')}</>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTrustContext(null)}
            aria-label="Dismiss imported trust context"
            className="self-start rounded-lg p-1 text-ink-muted hover:bg-navy-800 hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* View Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'All Sections' },
            { id: 'market', label: '1. Market Risk' },
            { id: 'fraud', label: '2. Digital Fraud Impact' },
            { id: 'compare', label: '3. Integrated Comparison' },
          ] as { id: SimulatorView; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveView(tab.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeView === tab.id
                ? 'border-teal-500/45 bg-teal-500/15 text-teal-300'
                : 'border-navy-700 bg-navy-850 text-ink-secondary hover:border-navy-600 hover:text-ink-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* 1. MARKET RISK SIMULATION                                         */}
      {/* ================================================================= */}
      {showMarket && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-ink-primary">
                1. Market Risk Simulation
              </h2>
              <p className="text-xs text-ink-muted">
                Hypothetical price shocks inside regulated market custody (independent from fraud scenarios)
              </p>
            </div>
            <Badge tone="sky">Regulated Market Model</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Final Portfolio Value"
              value={formatCurrency(marketResult.finalPortfolioValue, '₹', 2)}
              delta={formatSignedPct(marketResult.priceMovePct, 1) + ' asset move'}
              deltaTone={marketResult.marketPnl >= 0 ? 'positive' : 'caution'}
              helper={`Start: ${formatCurrency(marketResult.startingCapital, '₹', 0)}`}
              icon={Wallet}
            />
            <MetricCard
              label="Estimated Financial Loss"
              value={
                marketResult.estimatedLoss > 0
                  ? formatCurrency(-marketResult.estimatedLoss, '₹', 2)
                  : formatCurrency(marketResult.marketPnl, '₹', 2)
              }
              delta={marketResult.estimatedLoss > 0 ? 'Market loss' : 'Simulated gain'}
              deltaTone={marketResult.estimatedLoss > 0 ? 'caution' : 'positive'}
              helper="Applied to exposed capital only"
              icon={TrendingDown}
            />
            <MetricCard
              label="Capital Exposure"
              value={formatCurrency(marketResult.capitalExposure, '₹', 2)}
              delta={`${marketResult.exposurePct.toFixed(0)}% deployed`}
              deltaTone="neutral"
              helper={`Cash reserve: ${formatCurrency(marketResult.cashReserve, '₹', 2)}`}
              icon={Activity}
            />
            <MetricCard
              label="Peak-to-Trough Drawdown"
              value={`${marketResult.maxDrawdownPct.toFixed(2)}%`}
              delta={formatCurrency(marketResult.maxDrawdownAmount, '₹', 2)}
              deltaTone={marketResult.maxDrawdownPct < -15 ? 'caution' : 'neutral'}
              helper="Across hypothetical path"
              icon={AlertTriangle}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-5">
              <CardHeader
                title="Market Shock Controls"
                subtitle="Adjust capital, exposure %, and market scenario"
              />
              <CardBody>
                <form onSubmit={handleRunMarket} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="mr-capital" className="text-xs font-medium text-ink-primary">
                      Simulated Starting Capital (₹)
                    </label>
                    <input
                      id="mr-capital"
                      type="number"
                      min={1}
                      step="any"
                      value={Number.isNaN(marketInput.startingCapital) ? '' : marketInput.startingCapital}
                      onChange={(e) =>
                        setMarketInput((prev) => ({ ...prev, startingCapital: e.target.valueAsNumber }))
                      }
                      className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <SliderControl
                    id="mr-exposure"
                    label="Capital Exposure"
                    value={marketInput.exposurePct}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    description="Remaining stays cash"
                    onChange={(v) => setMarketInput((prev) => ({ ...prev, exposurePct: v }))}
                  />

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-ink-primary">Market Scenario</span>
                    <div className="grid grid-cols-2 gap-2">
                      {MARKET_RISK_SCENARIOS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectMarketScenario(s.id)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            marketInput.scenario === s.id
                              ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                              : 'border-navy-700 bg-navy-950 text-ink-secondary hover:border-navy-600'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {marketInput.scenario === 'custom' && (
                    <div className="space-y-1.5">
                      <label htmlFor="mr-custom-move" className="text-xs font-medium text-ink-primary">
                        Custom Percentage Price Movement (%)
                      </label>
                      <input
                        id="mr-custom-move"
                        type="number"
                        step="any"
                        value={Number.isNaN(marketInput.customMovePct) ? '' : marketInput.customMovePct}
                        onChange={(e) =>
                          setMarketInput((prev) => ({ ...prev, customMovePct: e.target.valueAsNumber }))
                        }
                        className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                  )}

                  {marketErrors.length > 0 && (
                    <p role="alert" className="text-xs text-rose-300">
                      {marketErrors[0].message}
                    </p>
                  )}

                  <Button type="submit" variant="primary" size="sm">
                    <Play className="h-3.5 w-3.5" />
                    Run Market Risk Scenario
                  </Button>
                </form>
              </CardBody>
            </Card>

            <Card className="xl:col-span-7">
              <CardHeader
                title={`Market Path — ${marketResult.scenarioLabel}`}
                subtitle={marketResult.description}
                action={<Badge tone="sky">Hypothetical Path</Badge>}
              />
              <CardBody>
                <MarketShockPathChart data={marketResult.path} height={265} />
              </CardBody>
            </Card>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 2. DIGITAL FRAUD IMPACT SIMULATION                                */}
      {/* ================================================================= */}
      {showFraud && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-ink-primary">
                2. Digital Fraud Impact Simulation
              </h2>
              <p className="text-xs text-ink-muted">
                Hypothetical off-platform loss scenarios comparing displayed fake balances vs accessible funds
              </p>
            </div>
            <Badge tone="amber">Hypothetical Fraud Model</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Original Deposited + Fee"
              value={formatCurrency(fraudResult.totalOutOfPocket, '₹', 2)}
              delta={`Deposit: ${formatCurrency(fraudResult.originalDeposit, '₹', 0)}`}
              deltaTone="neutral"
              helper={`Extra fee paid: ${formatCurrency(fraudResult.additionalFeePaid, '₹', 0)}`}
              icon={Banknote}
            />
            <MetricCard
              label="Displayed Fake Balance"
              value={formatCurrency(fraudResult.displayedBalance, '₹', 2)}
              delta="Unbacked screen value"
              deltaTone="neutral"
              helper="Illustrative fabricated gain"
              icon={Activity}
            />
            <MetricCard
              label="Accessible Funds"
              value={formatCurrency(fraudResult.accessibleFunds, '₹', 2)}
              delta={`${fraudInput.accessibleFundsPct}% recoverable`}
              deltaTone={fraudResult.accessibleFunds > 0 ? 'positive' : 'caution'}
              helper="Hypothetical withdrawable cash"
              icon={Wallet}
            />
            <MetricCard
              label="Hypothetical Financial Loss"
              value={formatCurrency(-fraudResult.hypotheticalLoss, '₹', 2)}
              delta={`${fraudResult.hypotheticalLossPct.toFixed(1)}% of outlay`}
              deltaTone="caution"
              helper={`Expectation gap: ${formatCurrency(fraudResult.phantomExpectationGap, '₹', 0)}`}
              icon={ShieldAlert}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-5">
              <CardHeader
                title="Fraud Impact Controls"
                subtitle="Configure hypothetical deposit, extra fees, phantom gains & access"
              />
              <CardBody>
                <form onSubmit={handleRunFraud} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="fr-deposit" className="text-xs font-medium text-ink-primary">
                        Original Deposit (₹)
                      </label>
                      <input
                        id="fr-deposit"
                        type="number"
                        min={1}
                        step="any"
                        value={Number.isNaN(fraudInput.originalDeposit) ? '' : fraudInput.originalDeposit}
                        onChange={(e) =>
                          setFraudInput((prev) => ({ ...prev, originalDeposit: e.target.valueAsNumber }))
                        }
                        className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="fr-fee" className="text-xs font-medium text-ink-primary">
                        Extra Unlock Fee (₹)
                      </label>
                      <input
                        id="fr-fee"
                        type="number"
                        min={0}
                        step="any"
                        value={Number.isNaN(fraudInput.additionalFeePaid) ? '' : fraudInput.additionalFeePaid}
                        onChange={(e) =>
                          setFraudInput((prev) => ({ ...prev, additionalFeePaid: e.target.valueAsNumber }))
                        }
                        className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-ink-primary">Hypothetical Fraud Scenario</span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {FRAUD_SCENARIOS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectFraudScenario(s.id)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            fraudInput.scenario === s.id
                              ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                              : 'border-navy-700 bg-navy-950 text-ink-secondary hover:border-navy-600'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SliderControl
                    id="fr-phantom"
                    label="Misleading Displayed Gain"
                    value={fraudInput.phantomGainPct}
                    min={0}
                    max={250}
                    step={5}
                    unit="%"
                    description="Fake screen balance"
                    onChange={(v) => setFraudInput((prev) => ({ ...prev, phantomGainPct: v }))}
                  />

                  <SliderControl
                    id="fr-accessible"
                    label="Hypothetical Accessible Funds"
                    value={fraudInput.accessibleFundsPct}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    description="Withdrawable share"
                    onChange={(v) => setFraudInput((prev) => ({ ...prev, accessibleFundsPct: v }))}
                  />

                  {fraudErrors.length > 0 && (
                    <p role="alert" className="text-xs text-rose-300">
                      {fraudErrors[0].message}
                    </p>
                  )}

                  <Button type="submit" variant="primary" size="sm">
                    <Play className="h-3.5 w-3.5" />
                    Run Fraud Impact Scenario
                  </Button>
                </form>
              </CardBody>
            </Card>

            <Card className="xl:col-span-7">
              <CardHeader
                title={`Fraud Impact Breakdown — ${fraudResult.scenarioLabel}`}
                subtitle={fraudResult.description}
                action={<Badge tone="amber">Hypothetical Only</Badge>}
              />
              <CardBody>
                <FraudImpactChart result={fraudResult} height={265} />
              </CardBody>
            </Card>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 3. INTEGRATED COMPARISON                                          */}
      {/* ================================================================= */}
      {showCompare && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-ink-primary">
                3. Integrated Comparison — Market Risk vs. Hypothetical Fraud
              </h2>
              <p className="text-xs text-ink-muted">
                Side-by-side comparison keeping fraud communication indicators strictly separate from market math
              </p>
            </div>
            <Badge tone="teal">
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              Independent Calculations
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-7">
              <CardHeader
                title="Remaining / Accessible vs. Loss Comparison"
                subtitle="Compares regulated residual value against hypothetical trapped funds and unbacked screen profit"
              />
              <CardBody>
                <IntegratedRiskChart data={integrated.chartData} height={280} />
              </CardBody>
            </Card>

            <Card className="xl:col-span-5">
              <CardHeader
                title="Side-by-Side Comparison Summary"
                subtitle="Independent hypothetical totals (INR)"
              />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-navy-700/60 bg-navy-900/50 text-[11px] uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="px-4 py-2.5">Metric</th>
                      <th className="px-4 py-2.5 text-right text-sky-300">Market Risk</th>
                      <th className="px-4 py-2.5 text-right text-amber-300">Fraud Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-700/50">
                    <tr>
                      <td className="px-4 py-2.5 text-ink-secondary">Capital Committed</td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-ink-primary">
                        {formatCurrency(marketResult.startingCapital, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-ink-primary">
                        {formatCurrency(fraudResult.totalOutOfPocket, '₹', 2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-ink-secondary">Displayed / Paper Balance</td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-ink-primary">
                        {formatCurrency(marketResult.finalPortfolioValue, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-amber-300">
                        {formatCurrency(fraudResult.displayedBalance, '₹', 2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-ink-secondary">Remaining / Accessible</td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-teal-300">
                        {formatCurrency(marketResult.finalPortfolioValue, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-teal-300">
                        {formatCurrency(fraudResult.accessibleFunds, '₹', 2)}
                      </td>
                    </tr>
                    <tr className="bg-navy-800/45 font-semibold">
                      <td className="px-4 py-2.5 text-ink-primary">Estimated / Hypoth. Loss</td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-rose-300">
                        {formatCurrency(-marketResult.estimatedLoss, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5 text-right text-rose-300">
                        {formatCurrency(-fraudResult.hypotheticalLoss, '₹', 2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-ink-secondary">Custody / Exit Mechanic</td>
                      <td className="px-4 py-2.5 text-right text-ink-muted">Regulated Market</td>
                      <td className="px-4 py-2.5 text-right text-ink-muted">Unverified Rail</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Key Structural Differences"
              subtitle="Deterministic explanation generated from your current Market Risk and Fraud Impact inputs"
            />
            <CardBody>
              <ul className="space-y-2 text-xs leading-relaxed text-ink-secondary">
                {integrated.explanations.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 rounded-lg border border-navy-700/60 bg-navy-900/50 px-3.5 py-2.5"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </section>
      )}
    </div>
  );
}
