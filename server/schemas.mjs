import { z } from 'zod';

export const languageSchema = z.enum(['en', 'te', 'hi']).default('en');

// ---- Request Schemas ----

export const trustAnalyzeRequestSchema = z.object({
  message: z.string().max(6000).default(''),
  optionalUrl: z.string().max(500).optional().default(''),
  language: languageSchema,
  ruleSummary: z
    .object({
      indicatorScore: z.number().min(0).max(100),
      band: z.string().max(120),
      triggeredCategories: z.array(z.string().max(80)).max(10),
      evidenceSnippets: z.array(z.string().max(240)).max(20),
    })
    .optional(),
}).refine((data) => data.message.trim().length > 0 || data.optionalUrl.trim().length > 0, {
  message: 'Provide either a message or an optional URL to analyze.',
});

export const tradingExplainRequestSchema = z.object({
  language: languageSchema,
  simulation: z.object({
    scenarioLabel: z.string().max(120),
    startingCapital: z.number().positive(),
    entryPrice: z.number().positive(),
    exitPrice: z.number().positive(),
    priceChangePct: z.number(),
    chargeMode: z.enum(['percent', 'flat']),
    transactionChargeInput: z.number().min(0),
    original: z.object({
      quantity: z.number().int().min(0),
      capitalExposure: z.number().min(0),
      exposurePct: z.number().min(0).max(100),
      remainingCash: z.number().min(0),
      grossPnl: z.number(),
      totalCharges: z.number().min(0),
      netPnl: z.number(),
      returnOnCapitalPct: z.number(),
      finalPortfolioValue: z.number().min(0),
      maxDrawdownPct: z.number().max(0),
    }),
    twin: z.object({
      quantity: z.number().int().min(0),
      capitalExposure: z.number().min(0),
      exposurePct: z.number().min(0).max(100),
      remainingCash: z.number().min(0),
      grossPnl: z.number(),
      totalCharges: z.number().min(0),
      netPnl: z.number(),
      returnOnCapitalPct: z.number(),
      finalPortfolioValue: z.number().min(0),
      maxDrawdownPct: z.number().max(0),
    }),
  }),
});

export const learningCoachRequestSchema = z.object({
  question: z.string().trim().min(3, 'Question must be at least 3 characters.').max(1500),
  language: languageSchema,
  context: z
    .object({
      tradingTwin: z
        .object({
          scenarioLabel: z.string().max(120),
          originalQty: z.number(),
          twinQty: z.number(),
          originalNetPnl: z.number(),
          twinNetPnl: z.number(),
          originalDrawdownPct: z.number(),
          twinDrawdownPct: z.number(),
        })
        .optional(),
      riskSimulator: z
        .object({
          marketScenarioLabel: z.string().max(120),
          marketLoss: z.number(),
          marketDrawdownPct: z.number(),
          fraudScenarioLabel: z.string().max(120),
          hypotheticalFraudLoss: z.number(),
          displayedFakeBalance: z.number(),
          accessibleFunds: z.number(),
        })
        .optional(),
      trustBand: z.string().max(120).optional(),
    })
    .optional(),
});

// ---- Structured AI Response Schemas ----

export const aiTrustOutputSchema = z.object({
  contextualSummary: z.string().min(1),
  indicatorExplanations: z
    .array(
      z.object({
        indicator: z.string().min(1),
        explanation: z.string().min(1),
        riskContext: z.string().min(1),
      }),
    )
    .max(8),
  uncertainties: z.array(z.string().min(1)).min(1).max(6),
  verificationGuidance: z.array(z.string().min(1)).min(1).max(6),
  sebiReminder: z.string().min(1),
  disclaimer: z.string().min(1),
});

export const aiTradingExplanationOutputSchema = z.object({
  summary: z.string().min(1),
  keyDifferences: z.array(z.string().min(1)).min(1).max(6),
  drawdownAndCashInsight: z.string().min(1),
  chargesImpact: z.string().min(1),
  neutralTradeoffNote: z.string().min(1),
  disclaimer: z.string().min(1),
});

export const aiLearningCoachOutputSchema = z.object({
  answer: z.string().min(1),
  keyConcepts: z.array(z.string().min(1)).min(1).max(5),
  personalizedExercises: z
    .array(
      z.object({
        title: z.string().min(1),
        task: z.string().min(1),
        reflectionQuestion: z.string().min(1),
      }),
    )
    .min(1)
    .max(3),
  safetyReminder: z.string().min(1),
  disclaimer: z.string().min(1),
});
