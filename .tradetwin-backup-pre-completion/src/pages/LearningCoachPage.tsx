import { BookOpen, CheckCircle2, Clock, Loader2, Send, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import { useSimulationContext } from '../context/SimulationContext';
import { LEARNING_MODULES } from '../data/simulatedData';
import { AiApiError, requestAiLearningCoach } from '../services/aiClient';
import type { AiLearningCoachResponse, LearningModule } from '../types';

const DIFFICULTY_TONE: Record<LearningModule['difficulty'], BadgeTone> = {
  Foundation: 'emerald',
  Intermediate: 'sky',
  Advanced: 'amber',
};

const TRACKS = ['All', 'Cybersecurity', 'Digital Trust', 'Risk Literacy', 'Decision Hygiene'] as const;

const SUGGESTED_QUESTIONS = [
  'Explain how my Trading Twin drawdown compares to the original quantity.',
  'Why can a fake trading app display profits while blocking withdrawals?',
  'Give me a checklist before trusting a WhatsApp stock tip.',
];

export function LearningCoachPage() {
  const {
    language,
    setLanguage,
    latestTrustResult,
    latestTwinResult,
    latestRiskComparison,
  } = useSimulationContext();

  const [selectedTrack, setSelectedTrack] = useState<(typeof TRACKS)[number]>('All');
  const [activeModuleId, setActiveModuleId] = useState(LEARNING_MODULES[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(
    LEARNING_MODULES.filter((m) => m.progressPct === 100).map((m) => m.id),
  );
  const [promptText, setPromptText] = useState('');
  const [askedQuestion, setAskedQuestion] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<AiLearningCoachResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const filteredModules =
    selectedTrack === 'All'
      ? LEARNING_MODULES
      : LEARNING_MODULES.filter((m) => m.track === selectedTrack);

  const activeModule =
    LEARNING_MODULES.find((m) => m.id === activeModuleId) ?? LEARNING_MODULES[0];

  const toggleComplete = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const askCoach = async (question: string) => {
    const cleaned = question.trim();
    if (cleaned.length < 3) return;
    setAskedQuestion(cleaned);
    setPromptText('');
    setAiLoading(true);
    setAiError(null);

    try {
      const response = await requestAiLearningCoach({
        question: cleaned,
        language,
        context: {
          tradingTwin: latestTwinResult
            ? {
                scenarioLabel: latestTwinResult.scenarioLabel,
                originalQty: latestTwinResult.original.quantity,
                twinQty: latestTwinResult.twin.quantity,
                originalNetPnl: latestTwinResult.original.netPnl,
                twinNetPnl: latestTwinResult.twin.netPnl,
                originalDrawdownPct: latestTwinResult.original.maxDrawdownPct,
                twinDrawdownPct: latestTwinResult.twin.maxDrawdownPct,
              }
            : undefined,
          riskSimulator: latestRiskComparison
            ? {
                marketScenarioLabel: latestRiskComparison.market.scenarioLabel,
                marketLoss: latestRiskComparison.market.estimatedLoss,
                marketDrawdownPct: latestRiskComparison.market.maxDrawdownPct,
                fraudScenarioLabel: latestRiskComparison.fraud.scenarioLabel,
                hypotheticalFraudLoss: latestRiskComparison.fraud.hypotheticalLoss,
                displayedFakeBalance: latestRiskComparison.fraud.displayedBalance,
                accessibleFunds: latestRiskComparison.fraud.accessibleFunds,
              }
            : undefined,
          trustBand: latestTrustResult?.band,
        },
      });
      setAiResponse(response);
    } catch (err) {
      setAiResponse(null);
      setAiError(
        err instanceof AiApiError
          ? err.message
          : 'Unable to reach Gemini AI coach. Offline curriculum notes remain available below.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handlePromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askCoach(promptText);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Learning Coach"
        description="Ask educational trading-risk and cybersecurity questions grounded in your latest simulation outputs, or review the offline curriculum checklist."
        badgeText="Gemini Coach + Offline Curriculum"
      />

      <SectionNotice title="Educational Guidance Only" tone="info">
        AI answers are generated server-side via the official <code>@google/genai</code> SDK in
        English, Telugu, or Hindi. No stock tips, buy/sell recommendations, guaranteed verdicts, or
        price predictions are provided. Static curriculum modules remain available offline.
      </SectionNotice>

      {/* Live Gemini Learning Coach Card */}
      <Card className="border-teal-500/35">
        <CardHeader
          title="Interactive AI Learning Coach"
          subtitle="Sensitive data is redacted before Gemini processing; questions are framed as untrusted data"
          action={
            <LanguageSelector value={language} onChange={setLanguage} disabled={aiLoading} />
          }
        />
        <CardBody className="space-y-4">
          {/* Active Simulation Context Chips */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-medium text-ink-muted">Attached context:</span>
            <Badge tone={latestTwinResult ? 'teal' : 'slate'}>
              {latestTwinResult ? `Twin: ${latestTwinResult.scenarioLabel}` : 'No Twin run yet'}
            </Badge>
            <Badge tone={latestRiskComparison ? 'sky' : 'slate'}>
              {latestRiskComparison
                ? `Risk: ${latestRiskComparison.market.scenarioLabel}`
                : 'No Risk run yet'}
            </Badge>
            <Badge tone={latestTrustResult ? 'amber' : 'slate'}>
              {latestTrustResult ? `Trust: ${latestTrustResult.band}` : 'No Trust scan yet'}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={aiLoading}
                onClick={() => void askCoach(q)}
                className="rounded-lg border border-navy-700 bg-navy-900/60 px-3 py-1.5 text-left text-[11px] text-ink-secondary transition-colors hover:border-teal-500/40 hover:text-teal-300 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handlePromptSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              disabled={aiLoading}
              placeholder="Ask an educational question about risk, drawdowns, charges, or cybersecurity..."
              aria-label="Ask AI learning coach"
              className="flex-1 rounded-lg border border-navy-700 bg-navy-950 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
            />
            <Button type="submit" variant="primary" disabled={aiLoading || promptText.trim().length < 3}>
              {aiLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Thinking...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Ask Coach
                </>
              )}
            </Button>
          </form>

          {askedQuestion && (
            <div className="rounded-lg bg-navy-800 px-3.5 py-2.5 text-xs text-ink-primary">
              <span className="mr-2 text-[10px] font-semibold uppercase text-teal-300">
                Question:
              </span>
              {askedQuestion}
            </div>
          )}

          {aiError && (
            <div
              role="alert"
              className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
            >
              {aiError}
            </div>
          )}

          {aiResponse && (
            <div className="space-y-4 rounded-xl border border-teal-500/25 bg-navy-950/70 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="teal" dot>
                  Gemini AI Output · {aiResponse.model}
                </Badge>
                <Badge tone="sky">Language: {aiResponse.language.toUpperCase()}</Badge>
                {aiResponse.redactions.length > 0 && (
                  <Badge tone="amber">
                    Redacted: {aiResponse.redactions.map((r) => `${r.count} ${r.label}`).join(', ')}
                  </Badge>
                )}
              </div>

              <p className="text-sm leading-relaxed text-ink-primary">{aiResponse.data.answer}</p>

              <div className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Key Concepts
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {aiResponse.data.keyConcepts.map((c) => (
                    <Badge key={c} tone="slate">
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Personalized Learning Exercises
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {aiResponse.data.personalizedExercises.map((ex) => (
                    <div
                      key={ex.title}
                      className="space-y-1.5 rounded-lg border border-navy-700/70 bg-navy-900/60 p-3"
                    >
                      <p className="font-semibold text-ink-primary">{ex.title}</p>
                      <p className="text-ink-secondary">{ex.task}</p>
                      <p className="border-t border-navy-700/60 pt-1.5 text-[11px] text-sky-300">
                        Reflect: {ex.reflectionQuestion}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-ink-muted">
                <strong className="text-ink-secondary">Safety Note:</strong>{' '}
                {aiResponse.data.safetyReminder} — {aiResponse.data.disclaimer}
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Offline Curriculum Section */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap gap-2">
          {TRACKS.map((track) => {
            const active = selectedTrack === track;
            return (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-teal-500/45 bg-teal-500/15 text-teal-300'
                    : 'border-navy-700 bg-navy-850 text-ink-secondary hover:border-navy-600 hover:text-ink-primary'
                }`}
              >
                {track}
              </button>
            );
          })}
        </div>
        <Badge tone="slate">
          Offline Curriculum · {completedIds.length} / {LEARNING_MODULES.length} reviewed
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {filteredModules.map((mod) => {
            const isSelected = mod.id === activeModule.id;
            const isDone = completedIds.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModuleId(mod.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70 ${
                  isSelected
                    ? 'border-teal-500/45 bg-teal-500/10'
                    : 'border-navy-700/80 bg-navy-850/90 hover:border-navy-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-primary">{mod.title}</span>
                  {isDone && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-300"
                      aria-label="Marked reviewed"
                    />
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <Badge tone={DIFFICULTY_TONE[mod.difficulty]}>{mod.difficulty}</Badge>
                  <span className="text-ink-secondary">{mod.track}</span>
                  <span className="flex items-center gap-1 text-ink-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {mod.duration}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <Card className="lg:col-span-7">
          <CardHeader
            title={activeModule.title}
            subtitle={`${activeModule.track} · ${activeModule.duration} · Static Offline Guide`}
            action={
              <Button
                variant={completedIds.includes(activeModule.id) ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => toggleComplete(activeModule.id)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {completedIds.includes(activeModule.id) ? 'Mark Unread' : 'Mark Reviewed'}
              </Button>
            }
          />
          <CardBody className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-secondary">{activeModule.summary}</p>
            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <BookOpen className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                Key Takeaways (Static Guide)
              </h3>
              <ul className="space-y-2">
                {activeModule.keyTakeaways.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 rounded-lg border border-navy-700/60 bg-navy-900/50 px-3.5 py-2.5 text-xs text-ink-secondary"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
