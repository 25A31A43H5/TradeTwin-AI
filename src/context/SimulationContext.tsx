import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type {
  IntegratedRiskComparison,
  SupportedLanguage,
  TradingTwinResult,
  TrustAnalysisResult,
} from '../types';

import { useWorkspace } from './WorkspaceContext';

interface SimulationContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  latestTrustResult: TrustAnalysisResult | null;
  setLatestTrustResult: (res: TrustAnalysisResult | null) => void;
  latestTwinResult: TradingTwinResult | null;
  setLatestTwinResult: (res: TradingTwinResult | null) => void;
  latestRiskComparison: IntegratedRiskComparison | null;
  setLatestRiskComparison: (res: IntegratedRiskComparison | null) => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const {user}=useWorkspace();
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [latestTrustResult, setLatestTrustResult] = useState<TrustAnalysisResult | null>(null);
  const [latestTwinResult, setLatestTwinResult] = useState<TradingTwinResult | null>(null);
  const [latestRiskComparison, setLatestRiskComparison] =
    useState<IntegratedRiskComparison | null>(null);

  useEffect(()=>{setLatestTrustResult(null);setLatestTwinResult(null);setLatestRiskComparison(null);},[user?.email]);

  return (
    <SimulationContext.Provider
      value={{
        language,
        setLanguage,
        latestTrustResult,
        setLatestTrustResult,
        latestTwinResult,
        setLatestTwinResult,
        latestRiskComparison,
        setLatestRiskComparison,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulationContext(): SimulationContextValue {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error('useSimulationContext must be used within SimulationProvider');
  }
  return ctx;
}
