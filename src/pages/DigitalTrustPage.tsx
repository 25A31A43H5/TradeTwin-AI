import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Link2,
  Link2Off,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import { useWorkspace } from '../context/WorkspaceContext';
import { trustEntry } from '../utils/history';
import { useSimulationContext } from '../context/SimulationContext';
import { AiApiError, requestAiTrustAnalysis } from '../services/aiClient';
import type {
  AiTrustAnalysisResponse,
  AnalyzerExamplePreset,
  IndicatorCategory,
  IndicatorSeverity,
  TrustAnalysisResult,
  TrustBandLabel,
} from '../types';
import { buildTrustImpactContext } from '../utils/riskSimulatorEngine';
import {
  ANALYZER_EXAMPLE_PRESETS,
  analyzeSuspiciousCommunication,
  formatAnalysisReportText,
  parseAndAssessUrl,
  SEBI_VERIFICATION_LINKS,
} from '../utils/trustAnalyzer';

const CATEGORY_ORDER: { key: IndicatorCategory; label: string }[] = [
  { key: 'guaranteed_returns', label: 'Guaranteed Returns' },
  { key: 'urgent_payment', label: 'Urgent Payment' },
  { key: 'suspicious_links', label: 'Suspicious Links' },
  { key: 'impersonation', label: 'Impersonation' },
  { key: 'sensitive_info', label: 'Sensitive Info' },
];

function bandTone(band: TrustBandLabel): BadgeTone {
  switch (band) {
    case 'Low Pattern Indicators':
      return 'sky';
    case 'Low–Moderate Indicators':
      return 'teal';
    case 'Ambiguous / Elevated Indicators':
      return 'amber';
    case 'High Caution Indicators':
      return 'rose';
  }
}

function severityTone(severity: IndicatorSeverity): BadgeTone {
  switch (severity) {
    case 'high':
      return 'rose';
    case 'medium':
      return 'amber';
    case 'low':
      return 'sky';
  }
}

function barColor(score: number): string {
  if (score >= 60) return 'bg-rose-400';
  if (score >= 30) return 'bg-amber-400';
  if (score > 0) return 'bg-teal-400';
  return 'bg-sky-400';
}

export function DigitalTrustPage() {
  const navigate = useNavigate();
  const {record}=useWorkspace();
  const { language, setLanguage, setLatestTrustResult } = useSimulationContext();
  const [messageInput, setMessageInput] = useState('');
  const [optionalUrl, setOptionalUrl] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [urlFieldWarning, setUrlFieldWarning] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<AnalyzerExamplePreset['id'] | null>(null);
  const [result, setResult] = useState<TrustAnalysisResult | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [aiResult, setAiResult] = useState<AiTrustAnalysisResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const runAnalysis = (rawMsg: string, rawUrl: string) => {
    const trimmedMsg = rawMsg.trim();
    const trimmedUrl = rawUrl.trim();

    if (!trimmedMsg && !trimmedUrl) {
      setValidationError(
        'Please paste a suspicious message or enter a URL to inspect before clicking Analyze.',
      );
      setUrlFieldWarning(null);
      return;
    }

    setValidationError(null);
    setCopyState('idle');

    if (trimmedUrl) {
      const checked = parseAndAssessUrl(trimmedUrl, 'url_field');
      setUrlFieldWarning(checked.isValid ? null : checked.validationError ?? 'Invalid URL format.');
    } else {
      setUrlFieldWarning(null);
    }

    const analysis = analyzeSuspiciousCommunication(trimmedMsg, trimmedUrl);
    setResult(analysis);
    setLatestTrustResult(analysis);
    record(trustEntry(analysis));
    setAiResult(null);
    setAiError(null);
  };

  const handleRunAiAnalysis = async () => {
    if (!result) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await requestAiTrustAnalysis({
        message: messageInput,
        optionalUrl,
        language,
        ruleResult: result,
      });
      setAiResult(response);
    } catch (err) {
      setAiError(
        err instanceof AiApiError
          ? err.message
          : 'Gemini AI analysis is unavailable. Deterministic rule-based results remain shown above.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runAnalysis(messageInput, optionalUrl);
  };

  const handleLoadPreset = (preset: AnalyzerExamplePreset) => {
    setActivePresetId(preset.id);
    setMessageInput(preset.message);
    setOptionalUrl(preset.optionalUrl);
    runAnalysis(preset.message, preset.optionalUrl);
  };

  const handleClear = () => {
    setMessageInput('');
    setOptionalUrl('');
    setValidationError(null);
    setUrlFieldWarning(null);
    setActivePresetId(null);
    setResult(null);
    setLatestTrustResult(null);
    setAiResult(null);
    setAiError(null);
    setCopyState('idle');
  };

  const handleCopyReport = async () => {
    if (!result) return;
    const reportText = formatAnalysisReportText(result);
    try {
      await navigator.clipboard.writeText(reportText);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2200);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = reportText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopyState('copied');
        window.setTimeout(() => setCopyState('idle'), 2200);
      } catch {
        setCopyState('failed');
      }
    }
  };

  const triggeredCategorySet = new Set(result?.indicators.map((i) => i.category) ?? []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital Trust Analyzer"
        description="Analyze suspicious WhatsApp messages, stock tips, and investment offers locally using a deterministic rule-based engine. Links are never visited."
        badgeText="Local Rule-Based Engine"
      />

      <SectionNotice title="Pattern Matching Is Not Verification" tone="warning">
        All checks run locally in your browser with no Gemini API or external calls. Detecting zero
        or few indicators does <strong>not</strong> confirm that a message, sender, link, or offer
        is safe or SEBI-registered.
      </SectionNotice>

      {/* Input & Fictional Test Examples */}
      <Card>
        <CardHeader
          title="Analyze a Suspicious Communication"
          subtitle="Paste message text and/or an optional URL — inspected strictly as plain text"
          action={
            <Badge tone="teal" dot>
              Offline · Never Visits Links
            </Badge>
          }
        />
        <CardBody className="space-y-5">
          {/* Fictional Test Presets */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Load Fictional Test Examples
            </p>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {ANALYZER_EXAMPLE_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                const badgeColor: BadgeTone =
                  preset.id === 'suspicious'
                    ? 'rose'
                    : preset.id === 'ambiguous'
                      ? 'amber'
                      : 'sky';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadPreset(preset)}
                    className={`rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70 ${
                      isActive
                        ? 'border-teal-500/50 bg-teal-500/10'
                        : 'border-navy-700/80 bg-navy-900/50 hover:border-navy-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{preset.label}</span>
                      <Badge tone={badgeColor}>{preset.badgeText}</Badge>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="trust-message-input" className="text-xs font-medium text-ink-primary">
                  Message / Stock Tip / Investment Offer Text
                </label>
                <span className="tabular-nums-mono text-[11px] text-ink-muted">
                  {messageInput.length.toLocaleString('en-IN')} chars
                </span>
              </div>
              <textarea
                id="trust-message-input"
                rows={5}
                value={messageInput}
                onChange={(e) => {
                  setMessageInput(e.target.value);
                  if (activePresetId) setActivePresetId(null);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste a suspicious WhatsApp forward, Telegram stock tip, broker alert, or investment offer here..."
                className="w-full resize-y rounded-xl border border-navy-700 bg-navy-950 px-3.5 py-3 text-sm leading-relaxed text-ink-primary placeholder:text-ink-muted focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="trust-url-input" className="text-xs font-medium text-ink-primary">
                Optional URL to Inspect{' '}
                <span className="text-ink-muted">(parsed safely as text, never opened)</span>
              </label>
              <div className="relative">
                <Link2
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="trust-url-input"
                  type="text"
                  value={optionalUrl}
                  onChange={(e) => {
                    setOptionalUrl(e.target.value);
                    if (activePresetId) setActivePresetId(null);
                    if (validationError) setValidationError(null);
                    if (urlFieldWarning) setUrlFieldWarning(null);
                  }}
                  placeholder="e.g. http://bit.ly/demo-link or hxxps://example-verify.xyz"
                  className="w-full rounded-lg border border-navy-700 bg-navy-950 py-2.5 pl-9 pr-4 font-mono text-xs text-ink-primary placeholder:font-sans placeholder:text-ink-muted focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              {urlFieldWarning && (
                <p className="flex items-center gap-1.5 text-xs text-amber-300" role="alert">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Invalid URL format detected: {urlFieldWarning}
                </p>
              )}
            </div>

            {validationError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                {validationError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button type="submit" variant="primary">
                <ShieldAlert className="h-4 w-4" />
                Analyze
              </Button>
              <Button type="button" variant="secondary" onClick={handleClear}>
                <RotateCcw className="h-4 w-4" />
                Clear
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopyReport}
                disabled={!result}
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-300" />
                    Report Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Report
                  </>
                )}
              </Button>
              {copyState === 'failed' && (
                <span className="text-xs text-amber-300">
                  Clipboard permission blocked — select and copy manually.
                </span>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Results Area */}
      {!result ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center py-10 text-center">
            <ShieldQuestion className="mb-3 h-10 w-10 text-teal-400/70" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink-primary">Ready for Local Analysis</h2>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
              Paste a message above or select one of the three fictional examples (Suspicious,
              Ambiguous, or Low-Indicator) to run deterministic rule-based checks.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Score & Category Overview */}
          <Card>
            <CardHeader
              title="Pattern Indicator Summary"
              subtitle={`Analyzed ${result.analyzedAt} · ${result.inputWordCount} words · Local rule engine`}
              action={
                <Badge tone={bandTone(result.band)} dot>
                  {result.band}
                </Badge>
              }
            />
            <CardBody className="space-y-5">
              <div className="flex flex-col gap-4 rounded-xl border border-navy-700/70 bg-navy-900/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  {result.indicatorScore >= 30 ? (
                    <ShieldAlert
                      className={`h-8 w-8 shrink-0 ${
                        result.indicatorScore >= 60 ? 'text-rose-300' : 'text-amber-300'
                      }`}
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck className="h-8 w-8 shrink-0 text-teal-300" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-ink-muted">
                      Rule-Based Indicator Score (NOT a safety or authenticity score)
                    </p>
                    <p className="tabular-nums-mono mt-0.5 text-2xl font-semibold text-ink-primary">
                      {result.indicatorScore}{' '}
                      <span className="text-sm font-normal text-ink-muted">/ 100</span>
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">{result.bandSummary}</p>
                  </div>
                </div>
                <Badge tone="slate" className="self-start sm:self-center">
                  Not Verified Safe
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-700/70 bg-navy-900/50 px-4 py-3 text-xs">
                <p className="text-ink-secondary">
                  Want to compare a hypothetical fraud-loss scenario against regulated market risk?
                  <span className="ml-1 text-ink-muted">
                    (Indicators remain separate from financial formulas.)
                  </span>
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    navigate('/risk-simulator', {
                      state: { trustContext: buildTrustImpactContext(result) },
                    })
                  }
                >
                  <Activity className="h-3.5 w-3.5" />
                  Simulate Financial Impact
                </Button>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-navy-750">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor(result.indicatorScore)}`}
                  style={{ width: `${Math.max(4, result.indicatorScore)}%` }}
                />
              </div>

              {/* 5 Category Status Chips */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {CATEGORY_ORDER.map((cat) => {
                  const hit = triggeredCategorySet.has(cat.key);
                  return (
                    <div
                      key={cat.key}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                        hit
                          ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                          : 'border-navy-700/70 bg-navy-900/50 text-ink-muted'
                      }`}
                    >
                      <span className="truncate font-medium">{cat.label}</span>
                      <span className="shrink-0 font-mono font-semibold">
                        {hit ? 'FLAG' : '0'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Detected Indicators & Supporting Evidence */}
          <Card>
            <CardHeader
              title={`Detected Indicators (${result.indicators.length})`}
              subtitle="Exact matched text snippets and plain-language explanations"
              action={<Badge tone="slate">Deterministic Rule Engine</Badge>}
            />
            <CardBody className="space-y-3">
              {result.indicators.length === 0 ? (
                <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-4 text-xs leading-relaxed text-ink-secondary">
                  <p className="font-semibold text-sky-300">
                    No deterministic risk indicators matched this input
                  </p>
                  <p className="mt-1">
                    Absence of known red-flag phrases does <strong>not</strong> verify that this
                    communication or offer is safe, legitimate, or authorized by SEBI. Review the
                    &ldquo;Unknown Information&rdquo; and verification steps below.
                  </p>
                </div>
              ) : (
                result.indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="space-y-3 rounded-xl border border-navy-700/80 bg-navy-900/55 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                          {ind.categoryLabel}
                        </p>
                        <h3 className="mt-0.5 text-sm font-semibold text-ink-primary">
                          {ind.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums-mono text-[11px] text-ink-muted">
                          +{ind.weight} wt
                        </span>
                        <Badge tone={severityTone(ind.severity)}>
                          {ind.severity.toUpperCase()}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-ink-secondary">{ind.explanation}</p>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Supporting Text Evidence
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {ind.evidence.map((snippet) => (
                          <code
                            key={snippet}
                            className="break-all rounded border border-navy-600/80 bg-navy-950 px-2 py-1 font-mono text-[11px] text-teal-300"
                          >
                            &ldquo;{snippet}&rdquo;
                          </code>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          {/* Inert URL Inspection Panel */}
          {result.urls.length > 0 && (
            <Card>
              <CardHeader
                title={`Extracted Links (${result.urls.length}) — Inert Text Only`}
                subtitle="Displayed strictly as plain code text. Suspicious links are NEVER visited automatically."
                action={<Badge tone="amber">Not Visited</Badge>}
              />
              <CardBody className="space-y-2.5">
                {result.urls.map((u) => (
                  <div
                    key={`${u.source}-${u.raw}`}
                    className="rounded-lg border border-navy-700/70 bg-navy-950/70 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Link2Off className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                        <code className="break-all font-mono text-ink-primary">{u.raw}</code>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone="slate">
                          {u.source === 'url_field' ? 'URL Field' : 'In Message'}
                        </Badge>
                        <Badge tone={u.isValid ? 'sky' : 'rose'}>
                          {u.isValid ? 'Valid Syntax' : 'Invalid URL'}
                        </Badge>
                      </div>
                    </div>
                    {u.validationError && (
                      <p className="mt-2 text-[11px] text-rose-300">{u.validationError}</p>
                    )}
                    {u.flags.length > 0 && (
                      <ul className="mt-2 space-y-1 text-[11px] text-amber-200">
                        {u.flags.map((flag) => (
                          <li key={flag} className="flex items-start gap-1.5">
                            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-amber-300" />
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {u.isValid && u.flags.length === 0 && (
                      <p className="mt-2 text-[11px] text-ink-muted">
                        No URL syntax/pattern flags triggered. Destination content and ownership are
                        still unverified.
                      </p>
                    )}
                  </div>
                ))}
              </CardBody>
            </Card>
          )}

          {/* 3-Way Distinction: Suspicious Indicators vs Confirmed Facts vs Unknown Information */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader
                title="Suspicious Indicators"
                subtitle="Heuristic patterns found in text"
                action={<AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />}
              />
              <CardBody className="space-y-2 text-xs text-ink-secondary">
                {result.indicators.length === 0 ? (
                  <p className="text-ink-muted">
                    No suspicious patterns matched our deterministic rules in this text.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.indicators.map((i) => (
                      <li key={i.id} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                        <span>
                          <strong className="text-ink-primary">{i.categoryLabel}:</strong> {i.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Confirmed Facts"
                subtitle="Provable from input alone"
                action={<CheckCircle2 className="h-4 w-4 text-teal-300" aria-hidden="true" />}
              />
              <CardBody className="text-xs text-ink-secondary">
                <ul className="space-y-2">
                  {result.confirmedFacts.map((fact) => (
                    <li key={fact} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Unknown / Unverified"
                subtitle="Cannot be proven by text rules"
                action={<HelpCircle className="h-4 w-4 text-sky-300" aria-hidden="true" />}
              />
              <CardBody className="text-xs text-ink-secondary">
                <ul className="space-y-2">
                  {result.unknownInformation.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </div>

          {/* Gemini AI Contextual Analysis (Separate from Deterministic Rules) */}
          <Card className="border-teal-500/35">
            <CardHeader
              title="AI Contextual Trust Analysis (Gemini)"
              subtitle="Optional contextual explanation via server-side @google/genai SDK with sensitive-data redaction"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <LanguageSelector value={language} onChange={setLanguage} disabled={aiLoading} />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleRunAiAnalysis}
                    disabled={aiLoading}
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Run AI Analysis
                      </>
                    )}
                  </Button>
                </div>
              }
            />
            <CardBody className="space-y-4">
              {aiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
                >
                  {aiError}
                </div>
              )}

              {!aiResult && !aiLoading && !aiError && (
                <p className="text-xs leading-relaxed text-ink-muted">
                  Click <strong className="text-ink-secondary">Run AI Analysis</strong> to send a
                  redacted copy of this message (treated as untrusted data) to the backend Gemini
                  service for contextual analysis in English, Telugu, or Hindi. Deterministic
                  rule-based results above always remain available even offline.
                </p>
              )}

              {aiResult && (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="teal" dot>
                      Gemini AI Output · {aiResult.model}
                    </Badge>
                    <Badge tone="sky">Language: {aiResult.language.toUpperCase()}</Badge>
                    {aiResult.redactions.length > 0 && (
                      <Badge tone="amber">
                        Redacted:{' '}
                        {aiResult.redactions.map((r) => `${r.count} ${r.label}`).join(', ')}
                      </Badge>
                    )}
                  </div>

                  <p className="rounded-lg border border-teal-500/25 bg-teal-500/10 p-3.5 text-sm leading-relaxed text-ink-primary">
                    {aiResult.data.contextualSummary}
                  </p>

                  {aiResult.data.indicatorExplanations.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Contextual Indicator Explanations
                      </h3>
                      {aiResult.data.indicatorExplanations.map((item) => (
                        <div
                          key={item.indicator}
                          className="rounded-lg border border-navy-700/70 bg-navy-900/55 p-3"
                        >
                          <p className="font-semibold text-teal-300">{item.indicator}</p>
                          <p className="mt-1 text-ink-secondary">{item.explanation}</p>
                          <p className="mt-1 text-[11px] text-ink-muted">{item.riskContext}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-navy-700/70 bg-navy-900/55 p-3.5">
                      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                        Uncertainties / Unknowns
                      </h3>
                      <ul className="space-y-1.5 text-ink-secondary">
                        {aiResult.data.uncertainties.map((u) => (
                          <li key={u} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-300" />
                            <span>{u}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg border border-navy-700/70 bg-navy-900/55 p-3.5">
                      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        Official Verification Guidance
                      </h3>
                      <ul className="space-y-1.5 text-ink-secondary">
                        {aiResult.data.verificationGuidance.map((g) => (
                          <li key={g} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-300" />
                            <span>{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="rounded-lg border border-navy-700/70 bg-navy-950/70 px-3.5 py-2.5 text-[11px] text-ink-muted">
                    <strong className="text-ink-secondary">SEBI Guidance:</strong>{' '}
                    {aiResult.data.sebiReminder} — {aiResult.data.disclaimer}
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Verification Steps */}
          <Card>
            <CardHeader
              title="Suggested Verification Steps"
              subtitle="Actionable checks to perform independently before transferring funds or sharing details"
            />
            <CardBody>
              <ol className="space-y-2.5 text-xs text-ink-secondary">
                {result.verificationSteps.map((step, idx) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 rounded-lg border border-navy-700/60 bg-navy-900/50 px-3.5 py-2.5"
                  >
                    <span className="tabular-nums-mono flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-[11px] font-semibold text-teal-300">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Official SEBI Investor Verification Links (Always Visible) */}
      <Card>
        <CardHeader
          title="Official SEBI Investor Verification Links"
          subtitle="Use only official government/regulator portals opened directly here or from your own bookmarks"
          action={<Badge tone="emerald">Official Portals</Badge>}
        />
        <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SEBI_VERIFICATION_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start justify-between gap-3 rounded-xl border border-navy-700/70 bg-navy-900/50 p-4 transition-colors hover:border-teal-500/45 hover:bg-navy-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink-primary group-hover:text-teal-300">
                  {link.title}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-teal-300/85">{link.url}</p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                  {link.description}
                </p>
              </div>
              <ExternalLink
                className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted group-hover:text-teal-300"
                aria-hidden="true"
              />
            </a>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
