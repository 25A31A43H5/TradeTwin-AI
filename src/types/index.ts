export type TrustLevel = 'Low Risk' | 'Moderate' | 'Elevated' | 'Critical';

export type TwinProfileId = 'conservative' | 'balanced' | 'growth' | 'stress';

export type ReportCategory = 'Trust' | 'Simulation' | 'Risk' | 'Learning';

export type IntegrationState = 'Not Connected' | 'Local Only';

export interface OverviewMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaTone: 'positive' | 'neutral' | 'caution';
  helper: string;
}

export interface EquityPoint {
  period: string;
  baseline: number;
  twin: number;
  drawdown: number;
}

export interface TrustDistributionBucket {
  band: string;
  count: number;
  color: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  module: string;
  summary: string;
  classification: TrustLevel | 'Info';
  isSimulated: true;
}

export interface TrustSampleCase {
  id: string;
  label: string;
  sourceType: 'Broker Portal' | 'Payment Notice' | 'API Webhook' | 'Trade Signal';
  identifier: string;
  excerpt: string;
  illustrativeScore: number;
  level: TrustLevel;
  signals: {
    name: string;
    status: 'Pass' | 'Review' | 'Flag';
    detail: string;
    weight: number;
  }[];
  caveat: string;
}

export interface TwinProfile {
  id: TwinProfileId;
  name: string;
  description: string;
  targetAllocation: { label: string; weight: number; color: string }[];
  annualizedReturnPct: number;
  annualizedVolPct: number;
  maxDrawdownPct: number;
  trustGateThreshold: number;
  sharpeIllustrative: number;
  series: EquityPoint[];
}

export interface RiskParameters {
  initialCapital: number;
  exposurePct: number;
  leverage: number;
  volatilityShockPct: number;
  trustThreshold: number;
  stopLossPct: number;
}

export interface RiskSimulationResult {
  estimatedVar95: number;
  estimatedStressLoss: number;
  adjustedDrawdownPct: number;
  counterpartyPenaltyPct: number;
  riskIndex: number;
  riskBand: TrustLevel;
  radarMetrics: { axis: string; score: number; baseline: number }[];
  scenarioBars: { scenario: string; projectedPnl: number; benchmarkPnl: number }[];
}

export interface LearningModule {
  id: string;
  title: string;
  track: 'Cybersecurity' | 'Digital Trust' | 'Risk Literacy' | 'Decision Hygiene';
  duration: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  summary: string;
  keyTakeaways: string[];
  progressPct: number;
}

export interface SampleReport {
  id: string;
  title: string;
  category: ReportCategory;
  generatedLabel: string;
  scenario: string;
  format: 'CSV' | 'JSON';
  records: number;
  summary: string;
  status: 'Simulated Snapshot' | 'Template';
}

export interface UserPreferences {
  workspaceName: string;
  defaultProfile: TwinProfileId;
  trustAlertThreshold: number;
  compactTables: boolean;
  showSimulationBanner: boolean;
  currencySymbol: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  purpose: string;
  status: IntegrationState;
  detail: string;
  plannedLayer: string;
}

export type IndicatorCategory =
  | 'guaranteed_returns'
  | 'urgent_payment'
  | 'suspicious_links'
  | 'impersonation'
  | 'sensitive_info';

export type IndicatorSeverity = 'low' | 'medium' | 'high';

export type TrustBandLabel =
  | 'Low Pattern Indicators'
  | 'Low–Moderate Indicators'
  | 'Ambiguous / Elevated Indicators'
  | 'High Caution Indicators';

export interface AnalyzedUrl {
  raw: string;
  source: 'message' | 'url_field';
  isValid: boolean;
  isDefanged: boolean;
  hostname?: string;
  protocol?: string;
  flags: string[];
  validationError?: string;
}

export interface DetectedIndicator {
  id: string;
  category: IndicatorCategory;
  categoryLabel: string;
  title: string;
  severity: IndicatorSeverity;
  weight: number;
  evidence: string[];
  explanation: string;
}

export interface TrustAnalysisResult {
  analyzedAt: string;
  inputCharCount: number;
  inputWordCount: number;
  indicatorScore: number;
  band: TrustBandLabel;
  bandSummary: string;
  indicators: DetectedIndicator[];
  urls: AnalyzedUrl[];
  confirmedFacts: string[];
  unknownInformation: string[];
  verificationSteps: string[];
  disclaimer: string;
}

export interface AnalyzerExamplePreset {
  id: 'suspicious' | 'ambiguous' | 'low-indicator';
  label: string;
  badgeText: string;
  description: string;
  channel: string;
  message: string;
  optionalUrl: string;
}

export interface SebiResourceLink {
  id: string;
  title: string;
  url: string;
  description: string;
}

export type MarketScenarioId = 'bullish' | 'bearish' | 'sideways' | 'custom';

export type ChargeMode = 'percent' | 'flat';

export interface TradingTwinInput {
  startingCapital: number;
  entryPrice: number;
  originalQty: number;
  alternativeQty: number;
  chargeMode: ChargeMode;
  transactionCharge: number;
  scenario: MarketScenarioId;
  customPricePathText?: string;
}

export interface ValidationIssue {
  field: keyof TradingTwinInput | 'general';
  message: string;
}

export interface PortfolioStepPoint {
  step: number;
  label: string;
  price: number;
  portfolioValue: number;
  drawdownAmount: number;
  drawdownPct: number;
}

export interface PortfolioSimulationMetrics {
  name: 'Original Trader' | 'Digital Twin';
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  capitalExposure: number;
  exposurePct: number;
  remainingCash: number;
  grossPnl: number;
  buyCharges: number;
  sellCharges: number;
  totalCharges: number;
  netPnl: number;
  returnOnCapitalPct: number;
  finalPortfolioValue: number;
  maxDrawdownAmount: number;
  maxDrawdownPct: number;
  points: PortfolioStepPoint[];
}

export interface TwinComparisonPoint {
  step: number;
  label: string;
  price: number;
  originalValue: number;
  twinValue: number;
  originalDrawdownPct: number;
  twinDrawdownPct: number;
  valueDelta: number;
}

export interface TradingTwinResult {
  scenario: MarketScenarioId;
  scenarioLabel: string;
  scenarioDisclaimer: string;
  chargeMode: ChargeMode;
  transactionChargeInput: number;
  startingCapital: number;
  entryPrice: number;
  exitPrice: number;
  priceChangePct: number;
  pricePath: { label: string; price: number }[];
  original: PortfolioSimulationMetrics;
  twin: PortfolioSimulationMetrics;
  comparisonSeries: TwinComparisonPoint[];
  netPnlDelta: number;
  exposureDelta: number;
  chargesDelta: number;
  drawdownDeltaPct: number;
  explanations: string[];
  tradeoffNote: string;
}

export interface TradingTwinRunOutcome {
  ok: boolean;
  errors: ValidationIssue[];
  result: TradingTwinResult | null;
}

export interface LockedDecisionRecord {
  lockedAt: string;
  input: TradingTwinInput;
  rationale: string;
}

export type MarketRiskScenarioId = 'market_crash' | 'price_gap' | 'high_volatility' | 'custom';

export interface MarketRiskInput {
  startingCapital: number;
  exposurePct: number;
  scenario: MarketRiskScenarioId;
  customMovePct: number;
}

export interface MarketRiskPoint {
  step: number;
  label: string;
  portfolioValue: number;
  drawdownPct: number;
}

export interface MarketRiskResult {
  scenario: MarketRiskScenarioId;
  scenarioLabel: string;
  description: string;
  startingCapital: number;
  capitalExposure: number;
  cashReserve: number;
  exposurePct: number;
  priceMovePct: number;
  marketPnl: number;
  estimatedLoss: number;
  finalPortfolioValue: number;
  maxDrawdownAmount: number;
  maxDrawdownPct: number;
  path: MarketRiskPoint[];
}

export type FraudScenarioId =
  | 'fake_app'
  | 'misleading_profits'
  | 'blocked_withdrawal'
  | 'unverified_offer';

export interface FraudImpactInput {
  originalDeposit: number;
  additionalFeePaid: number;
  scenario: FraudScenarioId;
  phantomGainPct: number;
  accessibleFundsPct: number;
}

export interface FraudImpactResult {
  scenario: FraudScenarioId;
  scenarioLabel: string;
  description: string;
  originalDeposit: number;
  additionalFeePaid: number;
  totalOutOfPocket: number;
  displayedBalance: number;
  accessibleFunds: number;
  hypotheticalLoss: number;
  hypotheticalLossPct: number;
  phantomExpectationGap: number;
}

export interface IntegratedRiskComparison {
  market: MarketRiskResult;
  fraud: FraudImpactResult;
  lossDifference: number;
  remainingGap: number;
  chartData: {
    category: string;
    accessibleOrRemaining: number;
    lossAmount: number;
    phantomShown: number;
  }[];
  explanations: string[];
}

export interface TrustImpactContext {
  sourceBand: TrustBandLabel;
  indicatorCount: number;
  categories: IndicatorCategory[];
  suggestedFraudScenario: FraudScenarioId;
  note: string;
}

export type SupportedLanguage = 'en' | 'te' | 'hi';

export interface AiRedactionItem {
  label: string;
  count: number;
}

export interface AiHealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
  languages: SupportedLanguage[];
}

export interface AiTrustAnalysisResponse {
  source: 'gemini';
  model: string;
  language: SupportedLanguage;
  redactions: AiRedactionItem[];
  data: {
    contextualSummary: string;
    indicatorExplanations: {
      indicator: string;
      explanation: string;
      riskContext: string;
    }[];
    uncertainties: string[];
    verificationGuidance: string[];
    sebiReminder: string;
    disclaimer: string;
  };
}

export interface AiTradingExplanationResponse {
  source: 'gemini';
  model: string;
  language: SupportedLanguage;
  data: {
    summary: string;
    keyDifferences: string[];
    drawdownAndCashInsight: string;
    chargesImpact: string;
    neutralTradeoffNote: string;
    disclaimer: string;
  };
}

export interface AiLearningCoachResponse {
  source: 'gemini';
  model: string;
  language: SupportedLanguage;
  redactions: AiRedactionItem[];
  data: {
    answer: string;
    keyConcepts: string[];
    personalizedExercises: {
      title: string;
      task: string;
      reflectionQuestion: string;
    }[];
    safetyReminder: string;
    disclaimer: string;
  };
}




