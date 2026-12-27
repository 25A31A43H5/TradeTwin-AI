import type {
  AnalyzedUrl,
  AnalyzerExamplePreset,
  DetectedIndicator,
  IndicatorCategory,
  IndicatorSeverity,
  SebiResourceLink,
  TrustAnalysisResult,
  TrustBandLabel,
} from '../types';

export const SEBI_VERIFICATION_LINKS: SebiResourceLink[] = [
  {
    id: 'sebi-main',
    title: 'SEBI Official Website',
    url: 'https://www.sebi.gov.in',
    description:
      'Look up registered intermediaries (stock brokers, investment advisers, research analysts) and official circulars.',
  },
  {
    id: 'sebi-siportal',
    title: 'SEBI Intermediary Portal & SEBI Check',
    url: 'https://siportal.sebi.gov.in',
    description:
      'Validate authorized payment handles / UPI IDs and intermediary portal notices before transferring funds.',
  },
  {
    id: 'sebi-scores',
    title: 'SEBI SCORES Complaint Portal',
    url: 'https://scores.sebi.gov.in',
    description:
      'File and track investor grievances against SEBI-registered intermediaries or listed entities.',
  },
  {
    id: 'sebi-investor',
    title: 'SEBI Investor Education Portal',
    url: 'https://investor.sebi.gov.in',
    description:
      'Review official investor awareness alerts, due-diligence checklists, and guidance on spotting market fraud.',
  },
];

export const ANALYZER_EXAMPLE_PRESETS: AnalyzerExamplePreset[] = [
  {
    id: 'suspicious',
    label: 'Suspicious',
    badgeText: 'High Caution Demo',
    description: 'Fictional WhatsApp stock-tip scam with multiple risk patterns.',
    channel: 'WhatsApp Message (Fictional)',
    message:
      'URGENT: SEBI-registered official Zerodha VIP WhatsApp group! Limited seats — join today only for sure-shot F&O calls and guaranteed 25% weekly return with ZERO risk. Pay ₹4,999 processing fee immediately via UPI (demo-vip@upi) or your slot expires in 15 minutes. Complete KYC and share your OTP + PAN + AnyDesk ID for instant demat activation: http://bit.ly/vip-margin-kyc',
    optionalUrl: 'http://zerodha-secure-kyc.xyz/login',
  },
  {
    id: 'ambiguous',
    label: 'Ambiguous',
    badgeText: 'Mixed Signals Demo',
    description: 'Fictional gray-area webinar invite with hype and a group link.',
    channel: 'Telegram / WhatsApp Forward (Fictional)',
    message:
      'Hi traders, hosting a weekend options discipline webinar featuring a claimed SEBI-registered mentor. Few slots left — early attendees get our curated watchlist in the exclusive Telegram group. Join via https://t.me/fictional_demo_study. Past students saw strong consistency (not a formal advisory letter).',
    optionalUrl: '',
  },
  {
    id: 'low-indicator',
    label: 'Low-Indicator',
    badgeText: 'Few Patterns Demo',
    description: 'Calm fictional educational note (still not verified safe!).',
    channel: 'Email / Digest Notice (Fictional)',
    message:
      'Monthly learning note: Equity mutual fund SIPs remain subject to market fluctuations and carry no assured returns. Consider reviewing your asset allocation periodically and always check advisor registrations directly through official regulator portals using your own saved bookmarks.',
    optionalUrl: '',
  },
];

interface PatternRule {
  id: string;
  category: IndicatorCategory;
  categoryLabel: string;
  title: string;
  severity: IndicatorSeverity;
  weight: number;
  patterns: RegExp[];
  ignoreIfPrecededBy?: RegExp;
  explanation: string;
}

const TEXT_RULES: PatternRule[] = [
  // 1. Guaranteed return claims
  {
    id: 'gr-assured',
    category: 'guaranteed_returns',
    categoryLabel: 'Guaranteed Return Claims',
    title: 'Assured or guaranteed profit promise',
    severity: 'high',
    weight: 22,
    patterns: [
      /\bguaranteed\s+(?:\d+%?\s*)?(?:daily|weekly|monthly|annual|yearly|fixed)?\s*(?:return|returns|profit|profits|income|gains|payout)\b/gi,
      /\bassured\s+(?:return|returns|profit|profits|income|payout)\b/gi,
      /\b100%\s+(?:profit|return|returns|safe|accuracy|sure|guaranteed|success)\b/gi,
      /\brisk[- ]?free\b/gi,
      /\bzero\s+(?:risk|loss|downside)\b/gi,
      /\b(?:double|triple)\s+your\s+(?:money|capital|investment|funds)\b/gi,
      /\bsure[- ]?shot\b/gi,
      /\bfixed\s+(?:daily|weekly|monthly|yearly)\s+(?:return|returns|profit|income)\b/gi,
      /\bno\s+loss\s+(?:strategy|guarantee|plan|calls?)\b/gi,
    ],
    ignoreIfPrecededBy: /\b(?:no|not|never|cannot|can't|without|don't\s+expect|aren't|isn't)\s+(?:any\s+)?$/i,
    explanation:
      'Legitimate equity, F&O, and market-linked investments carry market risk and cannot guarantee fixed profits, zero loss, or "sure-shot" returns.',
  },
  {
    id: 'gr-pct-return',
    category: 'guaranteed_returns',
    categoryLabel: 'Guaranteed Return Claims',
    title: 'Extreme short-term percentage return claim',
    severity: 'high',
    weight: 16,
    patterns: [
      /\b\d{1,3}(?:\.\d+)?%\s*(?:daily|per\s+day|weekly|per\s+week|monthly|per\s+month)\s*(?:return|returns|profit|gain|gains|roi)\b/gi,
      /\b(?:return|profit|roi)\s+of\s+\d{1,3}(?:\.\d+)?%\s*(?:daily|weekly|monthly|in\s+\d+\s+(?:days?|weeks?))\b/gi,
    ],
    explanation:
      'Promising high percentage returns on a daily, weekly, or monthly schedule is a classic hallmark of Ponzi, pump-and-dump, or advance-fee scams.',
  },

  // 2. Urgent payment requests
  {
    id: 'up-urgency',
    category: 'urgent_payment',
    categoryLabel: 'Urgent Payment Requests',
    title: 'Time-pressure or scarcity framing',
    severity: 'medium',
    weight: 12,
    patterns: [
      /\b(?:act\s+now|hurry|urgent|urgently|immediately|right\s+now|today\s+only|last\s+chance|final\s+notice)\b/gi,
      /\b(?:limited|few)\s+(?:seats|slots|spots)\b/gi,
      /\bexpires?\s+(?:in\s+\d+\s*(?:min|mins|minutes?|hrs?|hours?)|today|soon)\b/gi,
      /\baccount\s+(?:will\s+be\s+)?(?:blocked|suspended|frozen|deactivated|liquidated)\b/gi,
    ],
    explanation:
      'High-pressure deadlines and scarcity phrases ("limited slots", "expires in 15 minutes") are commonly used to bypass independent verification.',
  },
  {
    id: 'up-payment',
    category: 'urgent_payment',
    categoryLabel: 'Urgent Payment Requests',
    title: 'Direct payment, fee, or UPI transfer request',
    severity: 'high',
    weight: 18,
    patterns: [
      /\b(?:pay|transfer|deposit|send|wire)\s+(?:₹|rs\.?|inr\s*)?[\d,]*(?:\s*(?:now|immediately|today|urgently|asap|right\s+away|fee|via|to|into|within))\b/gi,
      /\b(?:processing|registration|activation|withdrawal|unlock|clearance|vip|joining|membership|margin|tax)\s+fee\b/gi,
      /\b(?:upi|gpay|google\s+pay|phonepe|paytm|neft|rtgs|imps)\b/gi,
      /\b[a-z0-9._-]{2,}@(?:upi|ybl|okaxis|okhdfcbank|okicici|oksbi|ibl|axl|paytm)\b/gi,
    ],
    explanation:
      'Requests for upfront fees, personal UPI transfers, or "unlock/withdrawal" payments via chat messages warrant independent verification via official broker portals and SEBI Check.',
  },

  // 4. Impersonation indicators
  {
    id: 'imp-regulator-brand',
    category: 'impersonation',
    categoryLabel: 'Impersonation Indicators',
    title: 'Regulator or major brokerage affiliation claim',
    severity: 'high',
    weight: 16,
    patterns: [
      /\bsebi[- ]?(?:registered|approved|certified|verified|authorized|authorised|officer|notice|circular|cell)\b/gi,
      /\b(?:nse|bse|rbi|cdsl|nsdl)\s+(?:official|verified|approved|authorized|desk|notice|alert|cell)\b/gi,
      /\b(?:zerodha|groww|angel\s?one|upstox|hdfc\s?sec(?:urities)?|icici\s?direct|kotak\s?sec(?:urities)?|motilal\s?oswal|sharekhan)\s+(?:official|support|vip|desk|team|group|whatsapp|telegram)\b/gi,
    ],
    explanation:
      'Anyone can type "SEBI-registered" or name a well-known broker in a chat message. Registration numbers and official channels must be verified independently on sebi.gov.in.',
  },
  {
    id: 'imp-group-insider',
    category: 'impersonation',
    categoryLabel: 'Impersonation Indicators',
    title: 'VIP group, insider, or institutional tip claim',
    severity: 'medium',
    weight: 12,
    patterns: [
      /\b(?:vip|premium|exclusive|paid|private)\s+(?:whatsapp|telegram|trading|stock|equity|f&o|options?|study)?\s*(?:group|channel|club|calls?|tips?|community)\b/gi,
      /\b(?:operator|insider|institutional|promoter)\s+(?:tip|tips|news|call|calls|quota|allocation|block\s?deal|desk)\b/gi,
      /\bofficial\s+(?:whatsapp|telegram)\s+(?:group|channel|desk)\b/gi,
      /\b(?:chief|senior|lead)\s+(?:analyst|advisor|fund\s+manager|mentor)\b/gi,
    ],
    explanation:
      'Exclusive chat groups claiming "insider" or "institutional" stock tips are frequently used to impersonate professionals and coordinate pump-and-dump schemes.',
  },

  // 5. Requests for sensitive information
  {
    id: 'si-secrets',
    category: 'sensitive_info',
    categoryLabel: 'Sensitive Information Requests',
    title: 'Request for OTP, PIN, password, or crypto keys',
    severity: 'high',
    weight: 26,
    patterns: [
      /\b(?:otp|one[- ]?time\s+password|mpin|tpin|atm\s+pin|upi\s+pin|cvv|cvc)\b/gi,
      /\b(?:share|send|enter|provide|submit|confirm|give)\s+(?:your\s+|the\s+)?(?:password|passcode|pin|otp|login|credentials|card\s+number|account\s+number|bank\s+details|demat\s+(?:id|password|pin))\b/gi,
      /\b(?:seed\s+phrase|recovery\s+phrase|private\s+key|secret\s+key|mnemonic)\b/gi,
    ],
    explanation:
      'Legitimate brokers, banks, and regulators never ask for your OTP, PIN, trading password, CVV, or wallet recovery phrase via WhatsApp, SMS, or email.',
  },
  {
    id: 'si-kyc-remote',
    category: 'sensitive_info',
    categoryLabel: 'Sensitive Information Requests',
    title: 'Identity document or remote screen-access request',
    severity: 'high',
    weight: 22,
    patterns: [
      /\b(?:anydesk|teamviewer|rustdesk|quicksupport|screen[- ]?shar(?:e|ing)|remote\s+access)\b/gi,
      /\b(?:share|send|upload|submit|verify|update)\s+(?:your\s+|the\s+)?(?:pan|aadhaar|aadhar|kyc|id\s+proof)\b/gi,
      /\bcomplete\s+kyc\b/gi,
    ],
    explanation:
      'Remote-access apps (like AnyDesk/TeamViewer) and unverified KYC/PAN/Aadhaar requests can lead directly to account takeover and unauthorized transactions.',
  },
];

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  'ow.ly',
  'goo.gl',
]);

const CHAT_INVITE_HOSTS = new Set([
  'chat.whatsapp.com',
  'wa.me',
  't.me',
  'telegram.me',
  'telegram.dog',
]);

const SUSPICIOUS_TLDS = [
  '.xyz',
  '.top',
  '.click',
  '.loan',
  '.vip',
  '.buzz',
  '.shop',
  '.monster',
  '.icu',
  '.cfd',
  '.sbs',
  '.support',
  '.secure',
  '.zip',
];

const OFFICIAL_BRAND_DOMAINS: Record<string, string[]> = {
  sebi: ['sebi.gov.in'],
  rbi: ['rbi.org.in'],
  nse: ['nseindia.com'],
  bse: ['bseindia.com'],
  zerodha: ['zerodha.com'],
  groww: ['groww.in'],
  upstox: ['upstox.com'],
  angelone: ['angelone.in'],
  angel: ['angelone.in'],
  hdfc: ['hdfcsec.com', 'hdfcbank.com'],
  icici: ['icicidirect.com', 'icicibank.com'],
};

const RISKY_URL_KEYWORDS = ['kyc', 'verify', 'login', 'margin', 'unlock', 'refund', 'claim', 'vip', 'bonus', 'demat'];

function isValidIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function isOfficialForKeyword(hostname: string, keyword: string): boolean {
  const allowed = OFFICIAL_BRAND_DOMAINS[keyword] ?? [];
  return allowed.some((root) => hostname === root || hostname.endsWith(`.${root}`));
}

function extractRawUrlsFromText(text: string): string[] {
  const urlRegex =
    /(?:hxxps?|https?|ftp):\/\/[^\s<>"')\]}]+|\bwww\.[^\s<>"')\]}]+|\b(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd|shorturl\.at|rebrand\.ly|tiny\.cc|ow\.ly|chat\.whatsapp\.com|wa\.me|t\.me|telegram\.me)\/[^\s<>"')\]}]+/gi;
  const matches = text.match(urlRegex) ?? [];
  const cleaned = matches.map((m) => m.replace(/[.,;:!?)'"]+$/g, ''));
  return Array.from(new Set(cleaned));
}

export function parseAndAssessUrl(rawInput: string, source: 'message' | 'url_field'): AnalyzedUrl {
  const raw = rawInput.trim();
  const isDefanged = /^hxxps?:\/\//i.test(raw);
  const normalizedAttempt = raw.replace(/^hxxps?:\/\//i, (m) =>
    m.toLowerCase().startsWith('hxxps') ? 'https://' : 'http://',
  );

  // Reject whitespace inside URL or obvious malformed patterns
  if (/\s/.test(normalizedAttempt)) {
    return {
      raw,
      source,
      isValid: false,
      isDefanged,
      flags: ['Invalid URL format (contains spaces)'],
      validationError: 'URL contains whitespace and cannot be parsed cleanly.',
    };
  }

  let withScheme = normalizedAttempt;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(normalizedAttempt)) {
    withScheme = `https://${normalizedAttempt}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      raw,
      source,
      isValid: false,
      isDefanged,
      flags: ['Invalid or malformed URL syntax'],
      validationError: 'Unable to parse URL structure. Check scheme, hostname, and punctuation.',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    return {
      raw,
      source,
      isValid: false,
      isDefanged,
      protocol,
      hostname: parsed.hostname.toLowerCase(),
      flags: [`Unexpected protocol (${protocol})`],
      validationError: `Unsupported or risky URL scheme "${protocol}". Expected http:// or https://.`,
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const hasDot = hostname.includes('.');
  const hasDoubleDot = hostname.includes('..');
  const isIpv4Candidate = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
  const hasBadChars = !/^[a-z0-9.-]+$/.test(hostname);
  const startsOrEndsBad = hostname.startsWith('-') || hostname.endsWith('-') || hostname.startsWith('.') || hostname.endsWith('.');

  if (!hostname || !hasDot || hasDoubleDot || hasBadChars || startsOrEndsBad || (isIpv4Candidate && !isValidIpv4(hostname))) {
    return {
      raw,
      source,
      isValid: false,
      isDefanged,
      protocol,
      hostname,
      flags: ['Invalid hostname format'],
      validationError: 'Hostname is malformed (missing TLD, invalid IPv4 range, or illegal characters).',
    };
  }

  const flags: string[] = [];

  if (isDefanged) {
    flags.push('Defanged scheme (hxxp/hxxps) detected');
  }
  if (protocol === 'http:') {
    flags.push('Unencrypted HTTP link (no HTTPS)');
  }
  if (isIpv4Candidate) {
    flags.push('Uses raw IPv4 address instead of a domain name');
  }
  if (hostname.includes('xn--')) {
    flags.push('Punycode (xn--) domain — possible homograph lookalike');
  }
  if (SHORTENER_HOSTS.has(hostname) || Array.from(SHORTENER_HOSTS).some((h) => hostname.endsWith(`.${h}`))) {
    flags.push('URL shortener hides the true destination');
  }
  if (CHAT_INVITE_HOSTS.has(hostname) || Array.from(CHAT_INVITE_HOSTS).some((h) => hostname.endsWith(`.${h}`))) {
    flags.push('Messaging group invite redirect (WhatsApp/Telegram)');
  }
  if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
    flags.push('Uncommon / frequently abused top-level domain');
  }
  if (hostname.split('.').length >= 4 && !isIpv4Candidate) {
    flags.push('Deeply nested subdomain structure');
  }
  if ((hostname.match(/-/g) ?? []).length >= 2) {
    flags.push('Multiple hyphens in domain name');
  }

  const matchedBrand = Object.keys(OFFICIAL_BRAND_DOMAINS).find(
    (brand) => hostname.includes(brand) && !isOfficialForKeyword(hostname, brand),
  );
  if (matchedBrand) {
    flags.push(`Contains "${matchedBrand}" on a non-official domain (${hostname})`);
  }

  const lowerFull = `${hostname}${parsed.pathname}`.toLowerCase();
  const riskyWords = RISKY_URL_KEYWORDS.filter((kw) => lowerFull.includes(kw));
  if (riskyWords.length > 0 && !Object.keys(OFFICIAL_BRAND_DOMAINS).some((b) => isOfficialForKeyword(hostname, b))) {
    flags.push(`Sensitive action wording in URL (${riskyWords.slice(0, 3).join(', ')})`);
  }

  return {
    raw,
    source,
    isValid: true,
    isDefanged,
    hostname,
    protocol,
    flags,
  };
}

function collectUniqueMatches(
  text: string,
  patterns: RegExp[],
  ignoreIfPrecededBy?: RegExp,
): string[] {
  const seen = new Set<string>();
  const evidence: string[] = [];

  for (const basePattern of patterns) {
    const flags = basePattern.flags.includes('g') ? basePattern.flags : `${basePattern.flags}g`;
    const regex = new RegExp(basePattern.source, flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (ignoreIfPrecededBy) {
        const prefixWindow = text.slice(Math.max(0, match.index - 24), match.index);
        if (ignoreIfPrecededBy.test(prefixWindow)) {
          continue;
        }
      }
      const value = match[0].trim();
      const key = value.toLowerCase();
      if (value && !seen.has(key)) {
        seen.add(key);
        evidence.push(value);
      }
      if (evidence.length >= 6) return evidence;
    }
  }

  return evidence;
}

function classifyBand(score: number): { band: TrustBandLabel; summary: string } {
  if (score === 0) {
    return {
      band: 'Low Pattern Indicators',
      summary:
        'No deterministic risk patterns matched this text. This does NOT verify the sender, offer, or any link as safe.',
    };
  }
  if (score < 30) {
    return {
      band: 'Low–Moderate Indicators',
      summary:
        'A small number of caution patterns were found. Treat the communication as unverified and confirm independently.',
    };
  }
  if (score < 60) {
    return {
      band: 'Ambiguous / Elevated Indicators',
      summary:
        'Notable or mixed risk patterns were detected. Pause before paying or joining any group and verify with official registries.',
    };
  }
  return {
    band: 'High Caution Indicators',
    summary:
      'Multiple strong caution patterns matched (e.g., guaranteed profits, urgency, suspicious links, impersonation, or sensitive info requests).',
  };
}

export function analyzeSuspiciousCommunication(
  messageInput: string,
  optionalUrlInput = '',
): TrustAnalysisResult {
  const message = messageInput.trim();
  const optionalUrl = optionalUrlInput.trim();
  const combinedWordCount = message ? message.split(/\s+/).filter(Boolean).length : 0;

  // Extract URLs safely without visiting them
  const urls: AnalyzedUrl[] = [];
  const seenUrlKeys = new Set<string>();

  if (optionalUrl) {
    const parsedOpt = parseAndAssessUrl(optionalUrl, 'url_field');
    seenUrlKeys.add(parsedOpt.raw.toLowerCase());
    urls.push(parsedOpt);
  }

  for (const rawUrl of extractRawUrlsFromText(message)) {
    if (seenUrlKeys.has(rawUrl.toLowerCase())) continue;
    seenUrlKeys.add(rawUrl.toLowerCase());
    urls.push(parseAndAssessUrl(rawUrl, 'message'));
  }

  const indicators: DetectedIndicator[] = [];

  // Evaluate text-based deterministic rules
  if (message) {
    for (const rule of TEXT_RULES) {
      const evidence = collectUniqueMatches(message, rule.patterns, rule.ignoreIfPrecededBy);
      if (evidence.length > 0) {
        indicators.push({
          id: rule.id,
          category: rule.category,
          categoryLabel: rule.categoryLabel,
          title: rule.title,
          severity: rule.severity,
          weight: rule.weight,
          evidence,
          explanation: rule.explanation,
        });
      }
    }
  }

  // Evaluate URL-based indicators
  const flaggedUrls = urls.filter((u) => u.flags.length > 0);
  if (flaggedUrls.length > 0) {
    const invalidCount = urls.filter((u) => !u.isValid).length;
    const hasHighRiskFlag = flaggedUrls.some((u) =>
      u.flags.some(
        (f) =>
          f.includes('non-official domain') ||
          f.includes('IPv4') ||
          f.includes('Punycode') ||
          f.includes('shortener') ||
          f.includes('Uncommon / frequently abused'),
      ),
    );
    const allFlags = Array.from(
      new Set(flaggedUrls.flatMap((u) => u.flags.map((f) => `${u.raw} — ${f}`))),
    ).slice(0, 6);

    indicators.push({
      id: 'url-suspicious',
      category: 'suspicious_links',
      categoryLabel: 'Suspicious Links',
      title:
        invalidCount > 0 && flaggedUrls.length === invalidCount
          ? 'Malformed or invalid URL pattern detected'
          : 'Suspicious or unverified link characteristics',
      severity: hasHighRiskFlag ? 'high' : 'medium',
      weight: hasHighRiskFlag ? 20 : 12,
      evidence: allFlags,
      explanation:
        'Links were parsed purely as text and were NOT visited. Shorteners, chat invites, HTTP-only links, unusual TLDs, lookalike domains, or malformed URLs can obscure phishing or impersonation destinations.',
    });
  }

  const rawScore = indicators.reduce((sum, item) => sum + item.weight, 0);
  const indicatorScore = Math.min(100, rawScore);
  const { band, summary } = classifyBand(indicatorScore);

  const triggeredCategories = new Set(indicators.map((i) => i.category));
  const invalidUrlCount = urls.filter((u) => !u.isValid).length;

  const confirmedFacts: string[] = [
    message
      ? `Analyzed ${message.length.toLocaleString('en-IN')} characters (${combinedWordCount.toLocaleString('en-IN')} words) locally using deterministic rules.`
      : 'No message body was provided; only the optional URL input was inspected.',
    urls.length === 0
      ? 'Zero URL patterns were detected in the submitted input.'
      : `Extracted ${urls.length} URL candidate(s) purely as text (${urls.length - invalidUrlCount} valid syntax, ${invalidUrlCount} invalid/malformed).`,
    'No link was visited, fetched, or resolved, and no external API or AI service was contacted.',
    `Triggered ${indicators.length} rule-based indicator(s) across ${triggeredCategories.size} of 5 monitored categories.`,
  ];

  const unknownInformation: string[] = [
    'True identity of the sender, phone number ownership, or whether an account was hacked.',
    'Whether any claimed SEBI registration number, broker tie-up, or advisor credential is genuine.',
    'Whether any extracted link leads to a safe page, phishing form, or malware (links were NOT visited).',
    'Whether any past performance claims, screenshots, or testimonials referenced off-text are real.',
    'Whether an absence of keywords indicates a legitimate offer — subtle scams often use calm language.',
  ];

  const verificationSteps: string[] = [
    'Do not click links from unexpected WhatsApp, Telegram, or SMS messages. Navigate using your own saved bookmarks.',
    'Verify claimed brokers, investment advisers, or research analysts directly on SEBI (www.sebi.gov.in).',
  ];

  if (triggeredCategories.has('urgent_payment')) {
    verificationSteps.push(
      'Pause before transferring money. Cross-check authorized intermediary UPI handles using SEBI Check (siportal.sebi.gov.in).',
    );
  }
  if (triggeredCategories.has('sensitive_info')) {
    verificationSteps.push(
      'Never share OTPs, PINs, passwords, PAN/Aadhaar copies, or remote-access IDs (AnyDesk/TeamViewer) over chat.',
    );
  }
  if (triggeredCategories.has('guaranteed_returns')) {
    verificationSteps.push(
      'Treat any fixed daily/weekly/monthly or "risk-free" market return promise as a major red flag and refuse upfront deposits.',
    );
  }
  if (triggeredCategories.has('impersonation')) {
    verificationSteps.push(
      'Independently call the official customer care number listed on the broker’s verified website — not the number in the message.',
    );
  }
  verificationSteps.push(
    'If you suspect fraud or face a grievance with a registered entity, report it via SEBI SCORES (scores.sebi.gov.in) or official cybercrime channels.',
  );

  return {
    analyzedAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    inputCharCount: message.length,
    inputWordCount: combinedWordCount,
    indicatorScore,
    band,
    bandSummary: summary,
    indicators,
    urls,
    confirmedFacts,
    unknownInformation,
    verificationSteps,
    disclaimer:
      'Rule-based pattern matching only. This tool cannot confirm that any sender, link, or investment offer is verified, legitimate, or safe.',
  };
}

export function formatAnalysisReportText(result: TrustAnalysisResult): string {
  const lines: string[] = [
    'TradeTwin AI — Digital Trust Analyzer Report (Rule-Based)',
    `Generated: ${result.analyzedAt}`,
    `Pattern Indicator Score: ${result.indicatorScore} / 100 (${result.band})`,
    `Summary: ${result.bandSummary}`,
    '',
    '--- DETECTED INDICATORS ---',
  ];

  if (result.indicators.length === 0) {
    lines.push('No deterministic risk indicators matched. (Still NOT verified safe.)');
  } else {
    result.indicators.forEach((ind, idx) => {
      lines.push(
        `${idx + 1}. [${ind.severity.toUpperCase()}] ${ind.categoryLabel} — ${ind.title} (+${ind.weight})`,
      );
      lines.push(`   Evidence: ${ind.evidence.map((e) => `"${e}"`).join('; ')}`);
      lines.push(`   Explanation: ${ind.explanation}`);
    });
  }

  lines.push('', '--- CONFIRMED FACTS (INPUT ONLY) ---');
  result.confirmedFacts.forEach((fact) => lines.push(`- ${fact}`));

  lines.push('', '--- UNKNOWN / UNVERIFIED INFORMATION ---');
  result.unknownInformation.forEach((item) => lines.push(`- ${item}`));

  lines.push('', '--- SUGGESTED VERIFICATION STEPS ---');
  result.verificationSteps.forEach((step, idx) => lines.push(`${idx + 1}. ${step}`));

  lines.push('', '--- OFFICIAL SEBI VERIFICATION LINKS ---');
  SEBI_VERIFICATION_LINKS.forEach((link) => lines.push(`- ${link.title}: ${link.url}`));

  lines.push('', `Disclaimer: ${result.disclaimer}`);
  return lines.join('\n');
}
