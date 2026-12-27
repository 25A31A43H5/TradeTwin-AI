import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Scale,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { MarketPathChart } from '../components/charts/MarketPathChart';
import { TwinComparisonChart } from '../components/charts/TwinComparisonChart';
import { TwinPnlBarChart } from '../components/charts/TwinPnlBarChart';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { MetricCard } from '../components/ui/MetricCard';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import { useWorkspace } from '../context/WorkspaceContext';
import { twinEntry } from '../utils/history';
import { useSimulationContext } from '../context/SimulationContext';
import { AiApiError, requestAiTradingExplanation } from '../services/aiClient';
import type {
  AiTradingExplanationResponse,
  ChargeMode,
  LockedDecisionRecord,
  MarketScenarioId,
  TradingTwinInput,
  TradingTwinResult,
  ValidationIssue,
} from '../types';
import { formatCurrency, formatSignedPct } from '../utils/format';
import { MARKET_SCENARIOS, runTradingTwinSimulation } from '../utils/tradingTwinEngine';

const DEFAULT_INPUT: TradingTwinInput = {
  startingCapital: 100000,
  entryPrice: 500,
  originalQty: 120,
  alternativeQty: 60,
  chargeMode: 'percent',
  transactionCharge: 0.1,
  scenario: 'bullish',
  customPricePathText: '515, 498, 532, 524, 558',
};

function signedCurrency(value: number): string {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${formatCurrency(value, '₹', 2)}`;
}

export function TradingTwinPage() {
  const { language, setLanguage, setLatestTwinResult } = useSimulationContext();
  const {record}=useWorkspace();
  const [formInput, setFormInput] = useState<TradingTwinInput>(DEFAULT_INPUT);
  const [decisionLockEnabled, setDecisionLockEnabled] = useState(false);
  const [rationaleInput, setRationaleInput] = useState('');
  const [lockedRecord, setLockedRecord] = useState<LockedDecisionRecord | null>(null);
  const [errors, setErrors] = useState<ValidationIssue[]>([]);
  const [result, setResult] = useState<TradingTwinResult | null>(() => {
    const initial = runTradingTwinSimulation(DEFAULT_INPUT);
    return initial.ok ? initial.result : null;
  });
  const [lastRunSnapshot, setLastRunSnapshot] = useState<string>(JSON.stringify(DEFAULT_INPUT));
  const [aiExplain, setAiExplain] = useState<AiTradingExplanationResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setAiExplain(null);
    setAiError(null);
  }, [result]);

  const handleRequestAiExplanation = async () => {
    if (!result) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await requestAiTradingExplanation({ simulation: result, language });
      setAiExplain(response);
    } catch (err) {
      setAiError(
        err instanceof AiApiError
          ? err.message
          : 'Gemini AI explanation is unavailable. Deterministic formula explanation remains shown above.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const isDirty = result !== null && JSON.stringify(formInput) !== lastRunSnapshot;
  const fieldError = (field: ValidationIssue['field']) =>
    errors.find((err) => err.field === field)?.message;

  const updateField = <K extends keyof TradingTwinInput>(key: K, value: TradingTwinInput[K]) => {
    setFormInput((prev) => ({ ...prev, [key]: value }));
    setErrors([]);
  };

  const handleToggleLockMode = (enabled: boolean) => {
    setDecisionLockEnabled(enabled);
    setErrors([]);
    if (enabled) {
      // Hide outcomes until the user explicitly locks their initial decision.
      setLockedRecord(null);
      setResult(null);
    } else {
      setLockedRecord(null);
      const rerun = runTradingTwinSimulation(formInput);
      if (rerun.ok && rerun.result) {
        setResult(rerun.result);
        setLastRunSnapshot(JSON.stringify(formInput));
      } else {
        setErrors(rerun.errors);
      }
    }
  };

  const handleRunSimulation = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const outcome = runTradingTwinSimulation(formInput);
    if (!outcome.ok || !outcome.result) {
      setErrors(outcome.errors);
      return;
    }

    setErrors([]);
    setResult(outcome.result);
    setLatestTwinResult(outcome.result);
    record(twinEntry(outcome.result));
    setLastRunSnapshot(JSON.stringify(formInput));

    if (decisionLockEnabled && !lockedRecord) {
      setLockedRecord({
        lockedAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        input: { ...formInput },
        rationale: rationaleInput.trim(),
      });
    }
  };

  const handleReset = () => {
    setFormInput(DEFAULT_INPUT);
    setRationaleInput('');
    setLockedRecord(null);
    setErrors([]);
    if (decisionLockEnabled) {
      setResult(null);
    } else {
      const outcome = runTradingTwinSimulation(DEFAULT_INPUT);
      setResult(outcome.ok ? outcome.result : null);
      setLastRunSnapshot(JSON.stringify(DEFAULT_INPUT));
    }
  };

  const handleUnlockAndEdit = () => {
    setDecisionLockEnabled(false);
    setLockedRecord(null);
  };

  const showOutcomes = result !== null && (!decisionLockEnabled || lockedRecord !== null);

  const summaryRows = result
    ? [
        {
          label: 'Trading Quantity',
          original: `${result.original.quantity.toLocaleString('en-IN')} shares`,
          twin: `${result.twin.quantity.toLocaleString('en-IN')} shares`,
          delta: `${result.twin.quantity - result.original.quantity > 0 ? '+' : ''}${(result.twin.quantity - result.original.quantity).toLocaleString('en-IN')} shares`,
        },
        {
          label: 'Capital Exposure (Entry)',
          original: formatCurrency(result.original.capitalExposure, '₹', 2),
          twin: formatCurrency(result.twin.capitalExposure, '₹', 2),
          delta: signedCurrency(result.exposureDelta),
        },
        {
          label: 'Exposure % of Capital',
          original: `${result.original.exposurePct.toFixed(2)}%`,
          twin: `${result.twin.exposurePct.toFixed(2)}%`,
          delta: formatSignedPct(result.twin.exposurePct - result.original.exposurePct, 2),
        },
        {
          label: 'Remaining Cash (During Trade)',
          original: formatCurrency(result.original.remainingCash, '₹', 2),
          twin: formatCurrency(result.twin.remainingCash, '₹', 2),
          delta: signedCurrency(result.twin.remainingCash - result.original.remainingCash),
        },
        {
          label: 'Gross Profit / Loss',
          original: signedCurrency(result.original.grossPnl),
          twin: signedCurrency(result.twin.grossPnl),
          delta: signedCurrency(result.twin.grossPnl - result.original.grossPnl),
        },
        {
          label: 'Buy Charges',
          original: formatCurrency(result.original.buyCharges, '₹', 2),
          twin: formatCurrency(result.twin.buyCharges, '₹', 2),
          delta: signedCurrency(result.twin.buyCharges - result.original.buyCharges),
        },
        {
          label: 'Sell Charges',
          original: formatCurrency(result.original.sellCharges, '₹', 2),
          twin: formatCurrency(result.twin.sellCharges, '₹', 2),
          delta: signedCurrency(result.twin.sellCharges - result.original.sellCharges),
        },
        {
          label: 'Total Transaction Charges',
          original: formatCurrency(result.original.totalCharges, '₹', 2),
          twin: formatCurrency(result.twin.totalCharges, '₹', 2),
          delta: signedCurrency(result.chargesDelta),
        },
        {
          label: 'Net Profit / Loss',
          original: signedCurrency(result.original.netPnl),
          twin: signedCurrency(result.twin.netPnl),
          delta: signedCurrency(result.netPnlDelta),
          highlight: true,
        },
        {
          label: 'Return on Starting Capital',
          original: formatSignedPct(result.original.returnOnCapitalPct, 2),
          twin: formatSignedPct(result.twin.returnOnCapitalPct, 2),
          delta: formatSignedPct(
            result.twin.returnOnCapitalPct - result.original.returnOnCapitalPct,
            2,
          ),
        },
        {
          label: 'Final Portfolio Value',
          original: formatCurrency(result.original.finalPortfolioValue, '₹', 2),
          twin: formatCurrency(result.twin.finalPortfolioValue, '₹', 2),
          delta: signedCurrency(
            result.twin.finalPortfolioValue - result.original.finalPortfolioValue,
          ),
          highlight: true,
        },
        {
          label: 'Maximum Drawdown (₹ / %)',
          original: `${formatCurrency(result.original.maxDrawdownAmount, '₹', 2)} (${result.original.maxDrawdownPct.toFixed(2)}%)`,
          twin: `${formatCurrency(result.twin.maxDrawdownAmount, '₹', 2)} (${result.twin.maxDrawdownPct.toFixed(2)}%)`,
          delta: formatSignedPct(result.drawdownDeltaPct, 2),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trading Digital Twin"
        description="Compare an Original Trader position against an alternative Digital Twin quantity on the exact same fictional INR market price path."
        badgeText="Deterministic Engine · Fictional Market Data"
        actions={
          <Button variant="secondary" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </Button>
        }
      />

      <SectionNotice title="Fictional Market Simulation" tone="info">
        All calculations use deterministic TypeScript arithmetic in{' '}
        <code className="font-mono text-ink-primary">src/utils/tradingTwinEngine.ts</code> with no
        AI-generated math or live market prices. Neither sizing choice is claimed to be universally
        better.
      </SectionNotice>

      {/* Parameter & Decision-Lock Form */}
      <Card>
        <CardHeader
          title="Simulation Parameters"
          subtitle="Adjust INR capital, entry price, quantities, transaction charges, and market path"
          action={
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-navy-600/80 bg-navy-900/70 px-3 py-1.5 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={decisionLockEnabled}
                onChange={(e) => handleToggleLockMode(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-teal-400"
              />
              {decisionLockEnabled ? (
                <Lock className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              ) : (
                <Unlock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              )}
              <span className="font-medium text-ink-primary">Decision-Lock Mode</span>
            </label>
          }
        />
        <CardBody>
          <form onSubmit={handleRunSimulation} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-1.5">
                <label htmlFor="dt-capital" className="text-xs font-medium text-ink-primary">
                  Virtual Starting Capital (₹)
                </label>
                <input
                  id="dt-capital"
                  type="number"
                  min={1}
                  step="any"
                  value={Number.isNaN(formInput.startingCapital) ? '' : formInput.startingCapital}
                  onChange={(e) => updateField('startingCapital', e.target.valueAsNumber)}
                  disabled={decisionLockEnabled && lockedRecord !== null}
                  className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                />
                {fieldError('startingCapital') && (
                  <p className="text-[11px] text-rose-300">{fieldError('startingCapital')}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dt-entry" className="text-xs font-medium text-ink-primary">
                  Stock Entry Price (₹)
                </label>
                <input
                  id="dt-entry"
                  type="number"
                  min={0.01}
                  step="any"
                  value={Number.isNaN(formInput.entryPrice) ? '' : formInput.entryPrice}
                  onChange={(e) => updateField('entryPrice', e.target.valueAsNumber)}
                  disabled={decisionLockEnabled && lockedRecord !== null}
                  className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                />
                {fieldError('entryPrice') && (
                  <p className="text-[11px] text-rose-300">{fieldError('entryPrice')}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dt-orig-qty" className="text-xs font-medium text-sky-300">
                  Original Trader Qty (Shares)
                </label>
                <input
                  id="dt-orig-qty"
                  type="number"
                  min={0}
                  step={1}
                  value={Number.isNaN(formInput.originalQty) ? '' : formInput.originalQty}
                  onChange={(e) => updateField('originalQty', e.target.valueAsNumber)}
                  disabled={decisionLockEnabled && lockedRecord !== null}
                  className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20 disabled:opacity-60"
                />
                {fieldError('originalQty') && (
                  <p className="text-[11px] text-rose-300">{fieldError('originalQty')}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dt-alt-qty" className="text-xs font-medium text-teal-300">
                  Digital Twin Qty (Shares)
                </label>
                <input
                  id="dt-alt-qty"
                  type="number"
                  min={0}
                  step={1}
                  value={Number.isNaN(formInput.alternativeQty) ? '' : formInput.alternativeQty}
                  onChange={(e) => updateField('alternativeQty', e.target.valueAsNumber)}
                  disabled={decisionLockEnabled && lockedRecord !== null}
                  className="tabular-nums-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                />
                {fieldError('alternativeQty') && (
                  <p className="text-[11px] text-rose-300">{fieldError('alternativeQty')}</p>
                )}
              </div>
            </div>

            {/* Transaction Charges + Scenario */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-1.5 lg:col-span-4">
                <label htmlFor="dt-charge" className="text-xs font-medium text-ink-primary">
                  Transaction Charges
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Transaction charge mode"
                    value={formInput.chargeMode}
                    onChange={(e) => updateField('chargeMode', e.target.value as ChargeMode)}
                    disabled={decisionLockEnabled && lockedRecord !== null}
                    className="rounded-lg border border-navy-700 bg-navy-950 px-2.5 py-2 text-xs text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                  >
                    <option value="percent">% / leg</option>
                    <option value="flat">₹ round-trip</option>
                  </select>
                  <input
                    id="dt-charge"
                    type="number"
                    min={0}
                    step="any"
                    value={Number.isNaN(formInput.transactionCharge) ? '' : formInput.transactionCharge}
                    onChange={(e) => updateField('transactionCharge', e.target.valueAsNumber)}
                    disabled={decisionLockEnabled && lockedRecord !== null}
                    className="tabular-nums-mono min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                  />
                </div>
                <p className="text-[11px] text-ink-muted">
                  {formInput.chargeMode === 'percent'
                    ? 'Applied separately to buy value and sell value.'
                    : 'Split 50/50 across buy and sell when quantity > 0.'}
                </p>
                {fieldError('transactionCharge') && (
                  <p className="text-[11px] text-rose-300">{fieldError('transactionCharge')}</p>
                )}
              </div>

              <div className="space-y-1.5 lg:col-span-8">
                <span className="text-xs font-medium text-ink-primary">Market Scenario</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MARKET_SCENARIOS.map((s) => {
                    const active = formInput.scenario === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={decisionLockEnabled && lockedRecord !== null}
                        onClick={() => updateField('scenario', s.id as MarketScenarioId)}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70 disabled:cursor-not-allowed disabled:opacity-60 ${
                          active
                            ? 'border-teal-500/50 bg-teal-500/15 text-teal-300'
                            : 'border-navy-700 bg-navy-950 text-ink-secondary hover:border-navy-600 hover:text-ink-primary'
                        }`}
                      >
                        <span className="block font-semibold">
                          {s.id.charAt(0).toUpperCase() + s.id.slice(1)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-ink-muted">
                  {(MARKET_SCENARIOS.find((s) => s.id === formInput.scenario) ?? MARKET_SCENARIOS[0]).description}
                </p>
              </div>
            </div>

            {formInput.scenario === 'custom' && (
              <div className="space-y-1.5">
                <label htmlFor="dt-custom-path" className="text-xs font-medium text-ink-primary">
                  Custom Post-Entry Prices in ₹{' '}
                  <span className="text-ink-muted">
                    (comma-separated; T0 automatically starts at entry price{' '}
                    {Number.isFinite(formInput.entryPrice) && formInput.entryPrice > 0
                      ? formatCurrency(formInput.entryPrice, '₹', 2)
                      : '₹0'}
                    )
                  </span>
                </label>
                <input
                  id="dt-custom-path"
                  type="text"
                  value={formInput.customPricePathText ?? ''}
                  onChange={(e) => updateField('customPricePathText', e.target.value)}
                  disabled={decisionLockEnabled && lockedRecord !== null}
                  placeholder="e.g. 515, 498, 532, 524, 558"
                  className="font-mono w-full rounded-lg border border-navy-700 bg-navy-950 px-3.5 py-2.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                />
                {fieldError('customPricePathText') && (
                  <p className="text-[11px] text-rose-300">{fieldError('customPricePathText')}</p>
                )}
              </div>
            )}

            {/* Decision-Lock rationale input (shown before locking) */}
            {decisionLockEnabled && !lockedRecord && (
              <div className="space-y-1.5 rounded-xl border border-teal-500/25 bg-teal-500/10 p-4">
                <label htmlFor="dt-rationale" className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Record Your Initial Decision Rationale (Optional)
                </label>
                <p className="text-[11px] text-ink-secondary">
                  Outcomes stay hidden until you lock these parameters so you can compare your
                  original intuition against deterministic results.
                </p>
                <textarea
                  id="dt-rationale"
                  rows={2}
                  value={rationaleInput}
                  onChange={(e) => setRationaleInput(e.target.value)}
                  placeholder="e.g. Choosing a smaller Digital Twin size to keep more cash reserve in case the price pulls back..."
                  className="mt-1 w-full resize-none rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            )}

            {/* General Validation Errors Summary */}
            {errors.length > 0 && (
              <div
                role="alert"
                className="space-y-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
              >
                <p className="flex items-center gap-2 font-semibold text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Simulation blocked — fix the following input issues:
                </p>
                <ul className="list-disc pl-6 space-y-0.5">
                  {errors.map((err, i) => (
                    <li key={`${err.field}-${i}`}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {decisionLockEnabled && lockedRecord ? (
                <Button type="button" variant="secondary" onClick={handleUnlockAndEdit}>
                  <Unlock className="h-4 w-4 text-teal-300" />
                  Unlock &amp; Run Another Scenario
                </Button>
              ) : (
                <Button type="submit" variant="primary">
                  {decisionLockEnabled ? (
                    <>
                      <Lock className="h-4 w-4" />
                      Lock Decision &amp; Reveal Outcomes
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Run Simulation
                    </>
                  )}
                </Button>
              )}
              {isDirty && !decisionLockEnabled && (
                <Badge tone="amber" dot>
                  Parameters changed — click Run Simulation to update
                </Badge>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Locked Initial Decision Snapshot */}
      {lockedRecord && (
        <Card className="border-teal-500/40 bg-teal-500/10">
          <CardHeader
            title="Locked Initial Decision Record"
            subtitle={`Recorded before outcome reveal · ${lockedRecord.lockedAt}`}
            action={<Badge tone="teal" dot>Locked Snapshot</Badge>}
          />
          <CardBody className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-[11px] text-ink-muted">Capital</p>
              <p className="tabular-nums-mono font-semibold text-ink-primary">
                {formatCurrency(lockedRecord.input.startingCapital, '₹', 0)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Entry Price</p>
              <p className="tabular-nums-mono font-semibold text-ink-primary">
                {formatCurrency(lockedRecord.input.entryPrice, '₹', 2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Original Qty</p>
              <p className="tabular-nums-mono font-semibold text-sky-300">
                {lockedRecord.input.originalQty} shares
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Digital Twin Qty</p>
              <p className="tabular-nums-mono font-semibold text-teal-300">
                {lockedRecord.input.alternativeQty} shares
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Charges</p>
              <p className="tabular-nums-mono font-semibold text-ink-primary">
                {lockedRecord.input.chargeMode === 'percent'
                  ? `${lockedRecord.input.transactionCharge}% / leg`
                  : `${formatCurrency(lockedRecord.input.transactionCharge, '₹', 2)} flat`}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">Scenario</p>
              <p className="font-semibold capitalize text-ink-primary">
                {lockedRecord.input.scenario}
              </p>
            </div>
            {lockedRecord.rationale && (
              <p className="col-span-full border-t border-teal-500/20 pt-2.5 text-ink-secondary">
                <strong className="text-teal-300">Recorded Rationale:</strong>{' '}
                &ldquo;{lockedRecord.rationale}&rdquo;
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* Hidden Outcomes Placeholder when Decision-Lock Mode is waiting */}
      {!showOutcomes ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center py-10 text-center">
            <Lock className="mb-3 h-9 w-9 text-teal-400/75" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink-primary">
              Outcomes Hidden Until Decision Is Locked
            </h2>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
              Review your quantities, charges, and market scenario above, then click{' '}
              <strong className="text-ink-secondary">Lock Decision &amp; Reveal Outcomes</strong> to
              record your initial choice and inspect the simulated comparison.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Simulated Price Move"
              value={formatSignedPct(result.priceChangePct, 2)}
              delta={`${formatCurrency(result.entryPrice, '₹', 2)} → ${formatCurrency(result.exitPrice, '₹', 2)}`}
              deltaTone={result.priceChangePct >= 0 ? 'positive' : 'caution'}
              helper={result.scenarioLabel}
              icon={result.priceChangePct >= 0 ? TrendingUp : TrendingDown}
            />
            <MetricCard
              label="Original Trader Net P&L"
              value={signedCurrency(result.original.netPnl)}
              delta={formatSignedPct(result.original.returnOnCapitalPct, 2)}
              deltaTone={result.original.netPnl >= 0 ? 'positive' : 'caution'}
              helper={`${result.original.quantity} shares · DD ${result.original.maxDrawdownPct.toFixed(2)}%`}
              icon={Activity}
            />
            <MetricCard
              label="Digital Twin Net P&L"
              value={signedCurrency(result.twin.netPnl)}
              delta={formatSignedPct(result.twin.returnOnCapitalPct, 2)}
              deltaTone={result.twin.netPnl >= 0 ? 'positive' : 'caution'}
              helper={`${result.twin.quantity} shares · DD ${result.twin.maxDrawdownPct.toFixed(2)}%`}
              icon={Scale}
            />
            <MetricCard
              label="Net P&L Difference"
              value={signedCurrency(result.netPnlDelta)}
              delta={`Exposure Δ ${signedCurrency(result.exposureDelta)}`}
              deltaTone="neutral"
              helper="Digital Twin minus Original Trader"
              icon={ArrowLeftRight}
            />
          </div>

          {/* Primary Comparison Chart */}
          <Card>
            <CardHeader
              title="Portfolio Value Comparison — Identical Fictional Market Path"
              subtitle={result.scenarioDisclaimer}
              action={<Badge tone="teal">{result.scenarioLabel}</Badge>}
            />
            <CardBody>
              <TwinComparisonChart data={result.comparisonSeries} height={300} />
            </CardBody>
          </Card>

          {/* Side-by-Side Secondary Charts */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Fictional Market Price Path"
                subtitle="Exact price sequence experienced by both virtual portfolios"
                action={<Badge tone="slate">{result.pricePath.length} Points</Badge>}
              />
              <CardBody>
                <MarketPathChart data={result.pricePath} height={250} />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Gross P&L, Charges & Net P&L"
                subtitle="Side-by-side breakdown (charges shown as negative cost drag)"
                action={<Badge tone="slate">INR (₹)</Badge>}
              />
              <CardBody>
                <TwinPnlBarChart
                  original={result.original}
                  twin={result.twin}
                  height={250}
                />
              </CardBody>
            </Card>
          </div>

          {/* Balanced Numerical Explanation */}
          <Card>
            <CardHeader
              title="Numerical Difference Explanation"
              subtitle="Deterministic breakdown comparing both portfolios without declaring one universally superior"
              action={<Badge tone="sky">Formula-Based Explanation</Badge>}
            />
            <CardBody className="space-y-3 text-xs leading-relaxed text-ink-secondary">
              <ul className="space-y-2">
                {result.explanations.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 rounded-lg border border-navy-700/60 bg-navy-900/50 px-3.5 py-2.5"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="rounded-lg border border-navy-600/70 bg-navy-950/70 px-3.5 py-2.5 text-[11px] text-ink-muted">
                <strong className="text-ink-secondary">Balanced Trade-Off Note:</strong>{' '}
                {result.tradeoffNote}
              </p>
            </CardBody>
          </Card>

          {/* Gemini AI Narrative Explanation (Read-Only Over Exact Numbers) */}
          <Card className="border-teal-500/35">
            <CardHeader
              title="AI Trading Explanation (Gemini)"
              subtitle="Multilingual narrative over the exact read-only calculated figures above (does not alter numbers)"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <LanguageSelector value={language} onChange={setLanguage} disabled={aiLoading} />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleRequestAiExplanation}
                    disabled={aiLoading}
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Explaining...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Explain with AI
                      </>
                    )}
                  </Button>
                </div>
              }
            />
            <CardBody className="space-y-3 text-xs">
              {aiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-amber-200"
                >
                  {aiError}
                </div>
              )}

              {!aiExplain && !aiLoading && !aiError && (
                <p className="text-ink-muted">
                  Click <strong className="text-ink-secondary">Explain with AI</strong> to generate
                  a balanced explanation in English, Telugu, or Hindi without changing any
                  calculated INR numbers.
                </p>
              )}

              {aiExplain && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="teal" dot>
                      Gemini AI Output · {aiExplain.model}
                    </Badge>
                    <Badge tone="sky">Language: {aiExplain.language.toUpperCase()}</Badge>
                  </div>
                  <p className="rounded-lg border border-teal-500/25 bg-teal-500/10 p-3.5 text-sm leading-relaxed text-ink-primary">
                    {aiExplain.data.summary}
                  </p>
                  <ul className="space-y-2 text-ink-secondary">
                    {aiExplain.data.keyDifferences.map((diff) => (
                      <li
                        key={diff}
                        className="flex items-start gap-2 rounded-lg border border-navy-700/60 bg-navy-900/50 px-3 py-2"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                        <span>{diff}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-navy-700/70 bg-navy-900/55 p-3">
                      <p className="font-semibold text-sky-300">Drawdown &amp; Cash Insight</p>
                      <p className="mt-1 text-ink-secondary">
                        {aiExplain.data.drawdownAndCashInsight}
                      </p>
                    </div>
                    <div className="rounded-lg border border-navy-700/70 bg-navy-900/55 p-3">
                      <p className="font-semibold text-amber-300">Charges Impact</p>
                      <p className="mt-1 text-ink-secondary">{aiExplain.data.chargesImpact}</p>
                    </div>
                  </div>
                  <p className="rounded-lg border border-navy-700/70 bg-navy-950/70 px-3.5 py-2.5 text-[11px] text-ink-muted">
                    <strong className="text-ink-secondary">Trade-Off:</strong>{' '}
                    {aiExplain.data.neutralTradeoffNote} — {aiExplain.data.disclaimer}
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Detailed Summary Comparison Table */}
          <Card>
            <CardHeader
              title="Side-by-Side Results Table"
              subtitle="Complete accounting comparison across both virtual portfolios"
              action={<Badge tone="teal">Verified Identities</Badge>}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead className="border-b border-navy-700/60 bg-navy-900/50 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Metric</th>
                    <th className="px-5 py-3 text-right text-sky-300">Original Trader</th>
                    <th className="px-5 py-3 text-right text-teal-300">Digital Twin</th>
                    <th className="px-5 py-3 text-right">Delta (Twin − Orig)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-700/50">
                  {summaryRows.map((row) => (
                    <tr
                      key={row.label}
                      className={row.highlight ? 'bg-navy-800/45 font-semibold' : 'hover:bg-navy-800/35'}
                    >
                      <td className="px-5 py-2.5 text-ink-primary">{row.label}</td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-secondary">
                        {row.original}
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-primary">
                        {row.twin}
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-teal-300">
                        {row.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Step-by-Step Mark-to-Market Ledger */}
          <Card>
            <CardHeader
              title="Step-by-Step Mark-to-Market Ledger"
              subtitle="Portfolio values and peak-to-trough drawdowns along the simulated price path"
              action={<Badge tone="slate">{result.comparisonSeries.length} Steps</Badge>}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-navy-700/60 bg-navy-900/50 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Step</th>
                    <th className="px-5 py-3 text-right">Fictional Price</th>
                    <th className="px-5 py-3 text-right">Original Value</th>
                    <th className="px-5 py-3 text-right">Orig DD</th>
                    <th className="px-5 py-3 text-right">Twin Value</th>
                    <th className="px-5 py-3 text-right">Twin DD</th>
                    <th className="px-5 py-3 text-right">Value Δ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-700/50">
                  {result.comparisonSeries.map((pt) => (
                    <tr key={pt.step} className="hover:bg-navy-800/45">
                      <td className="px-5 py-2.5 font-medium text-ink-primary">{pt.label}</td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-secondary">
                        {formatCurrency(pt.price, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-sky-300">
                        {formatCurrency(pt.originalValue, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-muted">
                        {pt.originalDrawdownPct.toFixed(2)}%
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-teal-300">
                        {formatCurrency(pt.twinValue, '₹', 2)}
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-muted">
                        {pt.twinDrawdownPct.toFixed(2)}%
                      </td>
                      <td className="tabular-nums-mono px-5 py-2.5 text-right text-ink-primary">
                        {signedCurrency(pt.valueDelta)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
