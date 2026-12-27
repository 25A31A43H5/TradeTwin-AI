import type {
  ActivityEvent,
  IntegrationItem,
  LearningModule,
  OverviewMetric,
  SampleReport,
  TrustDistributionBucket,
  TrustSampleCase,
  TwinProfile,
  UserPreferences,
} from '../types';

export const DEFAULT_PREFERENCES: UserPreferences = {
  workspaceName: 'GDG Hackathon Sandbox',
  defaultProfile: 'balanced',
  trustAlertThreshold: 65,
  compactTables: false,
  showSimulationBanner: true,
  currencySymbol: '₹',
};

export const OVERVIEW_METRICS: OverviewMetric[] = [
  {
    id: 'sim-equity',
    label: 'Simulated Twin Value',
    value: '₹1,24,860',
    delta: '+6.4% scenario',
    deltaTone: 'positive',
    helper: 'Synthetic 12-month balanced curve',
  },
  {
    id: 'trust-index',
    label: 'Sample Trust Index',
    value: '82 / 100',
    delta: '4 flagged demos',
    deltaTone: 'neutral',
    helper: 'Mean across static fixture cases',
  },
  {
    id: 'stress-dd',
    label: 'Illustrative Max DD',
    value: '-8.7%',
    delta: 'Within 12% limit',
    deltaTone: 'positive',
    helper: 'Formula-based historical proxy',
  },
  {
    id: 'coach-progress',
    label: 'Curriculum Progress',
    value: '2 / 6',
    delta: 'UI preview tracks',
    deltaTone: 'caution',
    helper: 'Static local learning checklist',
  },
];

export const TRUST_DISTRIBUTION: TrustDistributionBucket[] = [
  { band: '80–100 (Low)', count: 14, color: '#2dd4bf' },
  { band: '60–79 (Mod)', count: 9, color: '#38bdf8' },
  { band: '40–59 (Elev)', count: 5, color: '#fbbf24' },
  { band: '0–39 (Crit)', count: 2, color: '#fb7185' },
];

export const RECENT_SIMULATED_EVENTS: ActivityEvent[] = [
  {
    id: 'evt-1',
    timestamp: 'Fixture · 10:42',
    module: 'Digital Trust Analyzer',
    summary: 'Lookalike broker domain sample queued for manual rubric walkthrough.',
    classification: 'Critical',
    isSimulated: true,
  },
  {
    id: 'evt-2',
    timestamp: 'Fixture · 10:15',
    module: 'Trading Digital Twin',
    summary: 'Balanced synthetic curve crossed +5.0% cumulative scenario return.',
    classification: 'Info',
    isSimulated: true,
  },
  {
    id: 'evt-3',
    timestamp: 'Fixture · 09:50',
    module: 'Risk Simulator',
    summary: 'Leverage shock preset (2.0x) exceeded illustrative 10% drawdown band.',
    classification: 'Elevated',
    isSimulated: true,
  },
  {
    id: 'evt-4',
    timestamp: 'Fixture · 09:12',
    module: 'Digital Trust Analyzer',
    summary: 'Sample payment notice fixture matched expected sender header pattern.',
    classification: 'Low Risk',
    isSimulated: true,
  },
  {
    id: 'evt-5',
    timestamp: 'Fixture · 08:30',
    module: 'AI Learning Coach',
    summary: 'Offline lesson "Spotting Urgent Transfer Spoofs" marked ready for review.',
    classification: 'Info',
    isSimulated: true,
  },
];

export const TRUST_SAMPLE_CASES: TrustSampleCase[] = [
  {
    id: 'case-phish-broker',
    label: 'Lookalike Margin Call',
    sourceType: 'Broker Portal',
    identifier: 'secure-margin-verify.example-portal.test',
    excerpt:
      'Urgent action required: Your equity position will be liquidated in 15 minutes unless you re-authenticate and confirm a wire instruction.',
    illustrativeScore: 24,
    level: 'Critical',
    signals: [
      {
        name: 'Domain Structure (Sample Rule)',
        status: 'Flag',
        detail: 'Hyphenated subdomain mimics a brokerage security login path.',
        weight: 35,
      },
      {
        name: 'Urgency / Coercion Language',
        status: 'Flag',
        detail: 'Contains a 15-minute liquidation countdown paired with wire transfer wording.',
        weight: 25,
      },
      {
        name: 'Verification Channel',
        status: 'Flag',
        detail: 'Directs user to an unverified external link rather than an in-app notice.',
        weight: 25,
      },
      {
        name: 'TLS / Signature Check',
        status: 'Review',
        detail: 'Not executed in frontend preview. Requires backend verifier integration.',
        weight: 15,
      },
    ],
    caveat:
      'Pre-authored static fixture for UI demonstration only. No live DNS, WHOIS, TLS, or AI threat analysis was performed.',
  },
  {
    id: 'case-signal-group',
    label: 'Guaranteed Yield DM',
    sourceType: 'Trade Signal',
    identifier: 'alpha-double-weekly.chat.test',
    excerpt:
      'Limited seats: Deposit ₹25,000 into our automated pool for guaranteed 18% weekly returns with zero downside exposure.',
    illustrativeScore: 38,
    level: 'Elevated',
    signals: [
      {
        name: 'Return Realism Check (Rubric)',
        status: 'Flag',
        detail: 'Promises "guaranteed 18% weekly" returns with "zero downside".',
        weight: 40,
      },
      {
        name: 'Custody Transparency',
        status: 'Flag',
        detail: 'Requests off-platform deposit without audited entity disclosures.',
        weight: 30,
      },
      {
        name: 'Pressure Tactic',
        status: 'Review',
        detail: 'Uses scarcity framing ("limited seats") to bypass diligence time.',
        weight: 20,
      },
      {
        name: 'External Registry Lookup',
        status: 'Review',
        detail: 'Not executed — regulatory registry API is not connected.',
        weight: 10,
      },
    ],
    caveat:
      'Pre-authored static fixture for UI demonstration only. Verify real brokers directly through official regulators.',
  },
  {
    id: 'case-api-webhook',
    label: 'Webhook Rotation Notice',
    sourceType: 'API Webhook',
    identifier: 'status.example-exchange.test/hooks',
    excerpt:
      'Scheduled notice: Sandbox signing key v2 rotates on 2027-01-15. Review updated HMAC verification docs inside the developer console.',
    illustrativeScore: 71,
    level: 'Moderate',
    signals: [
      {
        name: 'Action Urgency',
        status: 'Pass',
        detail: 'Provides a scheduled rotation date with no immediate credential request.',
        weight: 25,
      },
      {
        name: 'Credential Exposure',
        status: 'Pass',
        detail: 'Does not ask for secret keys, passwords, or seed phrases.',
        weight: 30,
      },
      {
        name: 'Console Navigation Check',
        status: 'Review',
        detail: 'User should navigate independently to the console rather than clicking links.',
        weight: 25,
      },
      {
        name: 'DKIM / SPF Verification',
        status: 'Review',
        detail: 'Simulated placeholder — mail authentication headers are not parsed here.',
        weight: 20,
      },
    ],
    caveat:
      'Pre-authored static fixture for UI demonstration only. Actual signature checks require a backend mail/API pipeline.',
  },
  {
    id: 'case-invoice-verified',
    label: 'Routine Sandbox Receipt',
    sourceType: 'Payment Notice',
    identifier: 'billing@sandbox-demo.test',
    excerpt:
      'Monthly paper-trading workspace summary is ready. No balance due. Access statement from your saved TradeTwin bookmark.',
    illustrativeScore: 88,
    level: 'Low Risk',
    signals: [
      {
        name: 'Payment Request Check',
        status: 'Pass',
        detail: 'Informational summary only; no funds transfer or credential prompt.',
        weight: 35,
      },
      {
        name: 'Language Pattern',
        status: 'Pass',
        detail: 'Neutral, non-urgent wording without threat or scarcity cues.',
        weight: 25,
      },
      {
        name: 'Bookmark Guidance',
        status: 'Pass',
        detail: 'Encourages opening the workspace via a saved bookmark.',
        weight: 20,
      },
      {
        name: 'Cryptographic Receipt',
        status: 'Review',
        detail: 'Not executed — placeholder for future backend receipt verification.',
        weight: 20,
      },
    ],
    caveat:
      'Pre-authored static fixture for UI demonstration only. Does not verify any real email, sender, or financial transaction.',
  },
];

export const TWIN_PROFILES: TwinProfile[] = [
  {
    id: 'conservative',
    name: 'Conservative Shield',
    description:
      'Synthetic defensive allocation prioritizing strict counterparty trust gates and low volatility exposure.',
    targetAllocation: [
      { label: 'Cash & Short Bills (Sim)', weight: 45, color: '#2dd4bf' },
      { label: 'Investment Grade Bonds (Sim)', weight: 35, color: '#38bdf8' },
      { label: 'Core Equities (Sim)', weight: 20, color: '#818cf8' },
    ],
    annualizedReturnPct: 4.8,
    annualizedVolPct: 4.9,
    maxDrawdownPct: -4.1,
    trustGateThreshold: 82,
    sharpeIllustrative: 0.98,
    series: [
      { period: 'Jan', baseline: 100000, twin: 100000, drawdown: 0 },
      { period: 'Feb', baseline: 100400, twin: 100650, drawdown: -0.2 },
      { period: 'Mar', baseline: 98900, twin: 100200, drawdown: -0.4 },
      { period: 'Apr', baseline: 99800, twin: 101100, drawdown: -0.1 },
      { period: 'May', baseline: 101200, twin: 101900, drawdown: 0 },
      { period: 'Jun', baseline: 100100, twin: 101400, drawdown: -0.5 },
      { period: 'Jul', baseline: 101800, twin: 102500, drawdown: 0 },
      { period: 'Aug', baseline: 97900, twin: 100400, drawdown: -2.1 },
      { period: 'Sep', baseline: 99200, twin: 101800, drawdown: -0.7 },
      { period: 'Oct', baseline: 101500, twin: 103100, drawdown: 0 },
      { period: 'Nov', baseline: 102600, twin: 103950, drawdown: 0 },
      { period: 'Dec', baseline: 103200, twin: 104800, drawdown: 0 },
    ],
  },
  {
    id: 'balanced',
    name: 'Balanced Digital Twin',
    description:
      'Default synthetic baseline pairing diversified mock equity exposure with automated risk-budget guardrails.',
    targetAllocation: [
      { label: 'Core Equities (Sim)', weight: 50, color: '#2dd4bf' },
      { label: 'Fixed Income Proxy (Sim)', weight: 30, color: '#38bdf8' },
      { label: 'Cash Buffer (Sim)', weight: 20, color: '#818cf8' },
    ],
    annualizedReturnPct: 6.4,
    annualizedVolPct: 9.2,
    maxDrawdownPct: -8.7,
    trustGateThreshold: 70,
    sharpeIllustrative: 0.72,
    series: [
      { period: 'Jan', baseline: 100000, twin: 100000, drawdown: 0 },
      { period: 'Feb', baseline: 101800, twin: 102400, drawdown: 0 },
      { period: 'Mar', baseline: 99100, twin: 100900, drawdown: -1.5 },
      { period: 'Apr', baseline: 102600, twin: 104800, drawdown: 0 },
      { period: 'May', baseline: 105400, twin: 107600, drawdown: 0 },
      { period: 'Jun', baseline: 103100, twin: 106200, drawdown: -1.3 },
      { period: 'Jul', baseline: 107900, twin: 111400, drawdown: 0 },
      { period: 'Aug', baseline: 101200, twin: 106500, drawdown: -4.4 },
      { period: 'Sep', baseline: 105000, twin: 110800, drawdown: -0.6 },
      { period: 'Oct', baseline: 111400, twin: 116900, drawdown: 0 },
      { period: 'Nov', baseline: 114600, twin: 120700, drawdown: 0 },
      { period: 'Dec', baseline: 117300, twin: 124860, drawdown: 0 },
    ],
  },
  {
    id: 'growth',
    name: 'Growth Explorer',
    description:
      'Higher-variance synthetic allocation illustrating wider drawdown swings alongside higher simulated upside.',
    targetAllocation: [
      { label: 'Growth Equities (Sim)', weight: 70, color: '#2dd4bf' },
      { label: 'Alternatives Proxy (Sim)', weight: 15, color: '#fbbf24' },
      { label: 'Cash Buffer (Sim)', weight: 15, color: '#38bdf8' },
    ],
    annualizedReturnPct: 11.2,
    annualizedVolPct: 16.8,
    maxDrawdownPct: -15.4,
    trustGateThreshold: 60,
    sharpeIllustrative: 0.67,
    series: [
      { period: 'Jan', baseline: 100000, twin: 100000, drawdown: 0 },
      { period: 'Feb', baseline: 101800, twin: 104100, drawdown: 0 },
      { period: 'Mar', baseline: 99100, twin: 98800, drawdown: -5.1 },
      { period: 'Apr', baseline: 102600, twin: 105900, drawdown: 0 },
      { period: 'May', baseline: 105400, twin: 110800, drawdown: 0 },
      { period: 'Jun', baseline: 103100, twin: 104200, drawdown: -6.0 },
      { period: 'Jul', baseline: 107900, twin: 113600, drawdown: 0 },
      { period: 'Aug', baseline: 101200, twin: 96100, drawdown: -15.4 },
      { period: 'Sep', baseline: 105000, twin: 103400, drawdown: -9.0 },
      { period: 'Oct', baseline: 111400, twin: 112200, drawdown: -1.2 },
      { period: 'Nov', baseline: 114600, twin: 118500, drawdown: 0 },
      { period: 'Dec', baseline: 117300, twin: 128400, drawdown: 0 },
    ],
  },
  {
    id: 'stress',
    name: 'Shock & Spoof Stress',
    description:
      'Synthetic adverse scenario combining elevated market volatility with a simulated counterparty trust failure.',
    targetAllocation: [
      { label: 'Exposed Capital (Sim)', weight: 65, color: '#fb7185' },
      { label: 'Hedged Buffer (Sim)', weight: 20, color: '#fbbf24' },
      { label: 'Cash Reserve (Sim)', weight: 15, color: '#38bdf8' },
    ],
    annualizedReturnPct: -14.6,
    annualizedVolPct: 24.5,
    maxDrawdownPct: -24.2,
    trustGateThreshold: 40,
    sharpeIllustrative: -0.59,
    series: [
      { period: 'Jan', baseline: 100000, twin: 100000, drawdown: 0 },
      { period: 'Feb', baseline: 101800, twin: 99200, drawdown: -0.8 },
      { period: 'Mar', baseline: 99100, twin: 93800, drawdown: -6.2 },
      { period: 'Apr', baseline: 102600, twin: 91200, drawdown: -8.8 },
      { period: 'May', baseline: 105400, twin: 86500, drawdown: -13.5 },
      { period: 'Jun', baseline: 103100, twin: 81400, drawdown: -18.6 },
      { period: 'Jul', baseline: 107900, twin: 84200, drawdown: -15.8 },
      { period: 'Aug', baseline: 101200, twin: 75800, drawdown: -24.2 },
      { period: 'Sep', baseline: 105000, twin: 79100, drawdown: -20.9 },
      { period: 'Oct', baseline: 111400, twin: 82600, drawdown: -17.4 },
      { period: 'Nov', baseline: 114600, twin: 84000, drawdown: -16.0 },
      { period: 'Dec', baseline: 117300, twin: 85400, drawdown: -14.6 },
    ],
  },
];

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mod-phishing',
    title: 'Recognizing Financial Phishing & Lookalike Domains',
    track: 'Cybersecurity',
    duration: '8 min read',
    difficulty: 'Foundation',
    summary:
      'Break down common broker impersonation clues: subdomain tricks, artificial liquidation urgency, and out-of-band wire requests.',
    keyTakeaways: [
      'Always read the registrable root domain right-to-left.',
      'Never authenticate from an email or SMS link under time pressure.',
      'Cross-check margin alerts inside a bookmarked portal or official app.',
    ],
    progressPct: 100,
  },
  {
    id: 'mod-trust-signals',
    title: 'Counterparty & Platform Trust Checklists',
    track: 'Digital Trust',
    duration: '10 min read',
    difficulty: 'Foundation',
    summary:
      'Practical due-diligence steps for verifying regulatory disclosures, custody structure, and API permission scopes before connecting capital.',
    keyTakeaways: [
      'Separate read-only analytics keys from trade-execution permissions.',
      'Skepticism is warranted whenever returns are described as "guaranteed".',
      'Document revocation steps before granting any third-party access.',
    ],
    progressPct: 100,
  },
  {
    id: 'mod-drawdown',
    title: 'Asymmetry of Drawdowns & Recovery Math',
    track: 'Risk Literacy',
    duration: '7 min read',
    difficulty: 'Intermediate',
    summary:
      'Understand why a 25% loss requires a 33% gain to recover, and how exposure sizing interacts with leverage during volatility spikes.',
    keyTakeaways: [
      'Losses compound against you faster than symmetric gains recover.',
      'Leverage multiplies both drawdown depth and margin liquidation risk.',
      'Pre-committed position caps reduce emotional decision fatigue.',
    ],
    progressPct: 45,
  },
  {
    id: 'mod-decision-bias',
    title: 'Mitigating Urgency & Confirmation Bias',
    track: 'Decision Hygiene',
    duration: '9 min read',
    difficulty: 'Intermediate',
    summary:
      'Structured pre-trade checklists that slow down impulsive entries after rapid price moves or social-media signal alerts.',
    keyTakeaways: [
      'Write invalidation criteria before evaluating upside narratives.',
      'Use a cooling-off pause when messaging triggers fear of missing out.',
      'Review simulated misses alongside wins to reduce hindsight bias.',
    ],
    progressPct: 20,
  },
  {
    id: 'mod-api-hygiene',
    title: 'API Keys, Webhooks & HMAC Verification Basics',
    track: 'Cybersecurity',
    duration: '12 min read',
    difficulty: 'Advanced',
    summary:
      'Conceptual overview of secret rotation, IP allowlisting, and cryptographic signature checks for automated financial workflows.',
    keyTakeaways: [
      'Verify webhook signatures against raw request bodies on the backend.',
      'Rotate sandbox and production credentials on independent schedules.',
      'Never commit API secrets into client-side Vite environment bundles.',
    ],
    progressPct: 0,
  },
  {
    id: 'mod-stress-testing',
    title: 'Designing Honest Scenario Stress Tests',
    track: 'Risk Literacy',
    duration: '11 min read',
    difficulty: 'Advanced',
    summary:
      'Learn the difference between deterministic sensitivity formulas, historical replay, and forward uncertainty without over-relying on single scores.',
    keyTakeaways: [
      'Pair single-number risk proxies with qualitative failure modes.',
      'Stress tests illustrate sensitivity — they never predict market timing.',
      'Always label synthetic assumptions clearly for downstream stakeholders.',
    ],
    progressPct: 0,
  },
];

export const SAMPLE_REPORTS: SampleReport[] = [
  {
    id: 'rep-01',
    title: 'Balanced Digital Twin — Monthly Snapshot',
    category: 'Simulation',
    generatedLabel: 'Static Fixture · 12 pts',
    scenario: 'Balanced Digital Twin',
    format: 'CSV',
    records: 12,
    summary: 'Synthetic 12-month equity curve comparing baseline and simulated twin values.',
    status: 'Simulated Snapshot',
  },
  {
    id: 'rep-02',
    title: 'Trust Rubric Fixture Catalog',
    category: 'Trust',
    generatedLabel: 'Static Fixture · 4 cases',
    scenario: 'Mixed Risk Fixtures',
    format: 'JSON',
    records: 4,
    summary: 'Structured preview cases showing illustrative heuristic signals and explicit caveats.',
    status: 'Simulated Snapshot',
  },
  {
    id: 'rep-03',
    title: 'Stress Scenario Matrix Template',
    category: 'Risk',
    generatedLabel: 'Formula Output · 5 shocks',
    scenario: 'Deterministic Stress Lab',
    format: 'CSV',
    records: 5,
    summary: 'Template dataset mapping mild pullback through liquidity-freeze illustrative PnL impacts.',
    status: 'Template',
  },
  {
    id: 'rep-04',
    title: 'Learning Track Progress Snapshot',
    category: 'Learning',
    generatedLabel: 'Local Preview · 6 modules',
    scenario: 'Curriculum Checklist',
    format: 'JSON',
    records: 6,
    summary: 'Offline reading progress structure ready for future user-profile persistence.',
    status: 'Template',
  },
];

export const INTEGRATION_STATUS_ITEMS: IntegrationItem[] = [
  {
    id: 'int-gemini',
    name: 'Gemini AI Analysis & Coach API',
    purpose: 'Natural-language coaching, explanation synthesis, and scenario Q&A.',
    status: 'Not Connected',
    detail: 'Deferred intentionally for this frontend foundation milestone. No API key or mock LLM response is used.',
    plannedLayer: 'Backend Proxy / Server Route',
  },
  {
    id: 'int-market',
    name: 'Live Market Data Provider',
    purpose: 'Real-time prices, historical OHLCV bars, and realized volatility inputs.',
    status: 'Not Connected',
    detail: 'Charts currently display clearly labeled static synthetic series and formula-based stress curves.',
    plannedLayer: 'Market Data Adapter',
  },
  {
    id: 'int-verifier',
    name: 'Cybersecurity & Threat Verification Engine',
    purpose: 'DNS/TLS inspection, domain reputation checks, and webhook header validation.',
    status: 'Not Connected',
    detail: 'Digital Trust Analyzer inspects user-supplied messages using deterministic warning patterns. It does not perform live verification.',
    plannedLayer: 'Security Analysis Service',
  },
  {
    id: 'int-auth',
    name: 'Backend Database & Authentication',
    purpose: 'User accounts, workspace permissions, saved simulations, and audit logs.',
    status: 'Not Connected',
    detail: 'Local SQLite supports guest history, sign up, sign in and account-specific history.',
    plannedLayer: 'Auth + Persistence Layer',
  },
  {
    id: 'int-local',
    name: 'Browser Local Storage Preferences',
    purpose: 'Persists theme density, banner visibility, and default simulation profile locally.',
    status: 'Local Only',
    detail: 'Stored strictly on this device. Resetting preferences clears only this browser key.',
    plannedLayer: 'Client State',
  },
];
