import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { PreferencesProvider } from './context/PreferencesContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { LoginPage } from './pages/LoginPage';
import { SimulationProvider } from './context/SimulationContext';
import { DigitalTrustPage } from './pages/DigitalTrustPage';
import { LearningCoachPage } from './pages/LearningCoachPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { RiskSimulatorPage } from './pages/RiskSimulatorPage';
import { SettingsPage } from './pages/SettingsPage';
import { TradingTwinPage } from './pages/TradingTwinPage';

export function App() {
  return (
    <PreferencesProvider>
      <WorkspaceProvider>
      <SimulationProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<OverviewPage />} />
              <Route path="/trust-analyzer" element={<DigitalTrustPage />} />
              <Route path="/trading-twin" element={<TradingTwinPage />} />
              <Route path="/risk-simulator" element={<RiskSimulatorPage />} />
              <Route path="/learning-coach" element={<LearningCoachPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </SimulationProvider>
      </WorkspaceProvider>
    </PreferencesProvider>
  );
}

export default App;
