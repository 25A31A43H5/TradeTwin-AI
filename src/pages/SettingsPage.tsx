import { Check, PlugZap, RefreshCw, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import { useSimulationContext } from '../context/SimulationContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../context/PreferencesContext';
import { INTEGRATION_STATUS_ITEMS, TWIN_PROFILES } from '../data/simulatedData';
import { checkAiBackendHealth } from '../services/aiClient';
import type { AiHealthStatus, TwinProfileId } from '../types';

export function SettingsPage() {
  const { preferences, updatePreferences, resetPreferences } = usePreferences();
  const { snapshot, clear, storage, refresh }=useWorkspace();
  const sim=useSimulationContext();
  const [confirmClear,setConfirmClear]=useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [health, setHealth] = useState<AiHealthStatus | null>(null);
  const [healthState, setHealthState] = useState<'checking' | 'online' | 'offline'>('checking');

  const refreshHealth = async () => {
    setHealthState('checking');
    try {
      const status = await checkAiBackendHealth();
      setHealth(status);
      setHealthState('online');
    } catch {
      setHealth(null);
      setHealthState('offline');
    }
  };

  useEffect(() => {
    void refreshHealth();
  }, []);

  const handleSaveIndicator = () => {
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage preferences, saved history and local service connections."
        badgeText="Workspace settings"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              resetPreferences();
              handleSaveIndicator();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </Button>
        }
      />

      <SectionNotice title="Private workspace" tone="neutral">Only numeric simulation summaries and warning categories are stored in SQLite. Raw messages, API keys and payment information are not saved in reports or history. Guest mode also has an offline browser fallback.</SectionNotice>
      <Card><CardHeader title="Saved practice history" subtitle={snapshot.entries.length+' runs · '+snapshot.completedIds.length+' completed modules'} /><CardBody className="flex flex-wrap items-center gap-3">
        <Badge tone={storage==='database'?'emerald':'amber'}>{storage==='database'?'SQLite connected':storage==='offline'?'Offline fallback':storage}</Badge>
        <Button size="sm" onClick={()=>void refresh()}>Reconnect</Button>
        {confirmClear?<><span className="text-xs text-ink-secondary">Delete this workspace’s saved history?</span><Button variant="danger" size="sm" onClick={()=>{clear();sim.setLatestTrustResult(null);sim.setLatestTwinResult(null);sim.setLatestRiskComparison(null);setConfirmClear(false);}}>Confirm delete</Button><Button size="sm" onClick={()=>setConfirmClear(false)}>Cancel</Button></>:<Button variant="danger" size="sm" onClick={()=>setConfirmClear(true)}>Clear history</Button>}
      </CardBody></Card>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Local Preferences */}
        <Card className="xl:col-span-6">
          <CardHeader
            title="Workspace Display Preferences"
            subtitle="Changes apply immediately across all routes"
            action={
              savedToast && (
                <Badge tone="emerald">
                  <Check className="h-3 w-3" />
                  Saved locally
                </Badge>
              )
            }
          />
          <CardBody className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="pref-workspace" className="text-xs font-medium text-ink-primary">
                Workspace Label
              </label>
              <input
                id="pref-workspace"
                type="text"
                value={preferences.workspaceName}
                onChange={(e) => {
                  updatePreferences({ workspaceName: e.target.value });
                  handleSaveIndicator();
                }}
                className="w-full rounded-lg border border-navy-700 bg-navy-950 px-3.5 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="pref-profile" className="text-xs font-medium text-ink-primary">
                  Default Twin Profile
                </label>
                <select
                  id="pref-profile"
                  value={preferences.defaultProfile}
                  onChange={(e) => {
                    updatePreferences({ defaultProfile: e.target.value as TwinProfileId });
                    handleSaveIndicator();
                  }}
                  className="w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  {TWIN_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pref-currency" className="text-xs font-medium text-ink-primary">
                  Display Currency Symbol
                </label>
                <select
                  id="pref-currency"
                  value={preferences.currencySymbol}
                  onChange={(e) => {
                    updatePreferences({ currencySymbol: e.target.value });
                    handleSaveIndicator();
                  }}
                  className="w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-ink-primary focus:border-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="₹">INR (₹)</option>
                  <option value="$">USD ($)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 border-t border-navy-700/60 pt-4">
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-navy-700/60 bg-navy-900/50 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-ink-primary">
                    Show Simulation Disclosure Banner
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Display the top reminder strip across pages confirming demo data mode.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.showSimulationBanner}
                  onChange={(e) => {
                    updatePreferences({ showSimulationBanner: e.target.checked });
                    handleSaveIndicator();
                  }}
                  className="h-4 w-4 rounded accent-teal-400"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-navy-700/60 bg-navy-900/50 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-ink-primary">Compact Table Rows</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Tighten vertical padding in event logs and data tables.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.compactTables}
                  onChange={(e) => {
                    updatePreferences({ compactTables: e.target.checked });
                    handleSaveIndicator();
                  }}
                  className="h-4 w-4 rounded accent-teal-400"
                />
              </label>
            </div>
          </CardBody>
        </Card>

        {/* Integration Status Matrix */}
        <Card className="xl:col-span-6">
          <CardHeader
            title="External Integration Status"
            subtitle="Live server health check for Gemini backend (no API keys are ever exposed here)"
            action={
              <Button variant="ghost" size="sm" onClick={() => void refreshHealth()}>
                <RefreshCw
                  className={`h-3.5 w-3.5 ${healthState === 'checking' ? 'animate-spin' : ''}`}
                />
                Refresh
              </Button>
            }
          />
          <CardBody className="space-y-3">
            {INTEGRATION_STATUS_ITEMS.map((item) => {
              const isGemini = item.id === 'int-gemini';
              const isDatabase=item.id==='int-auth';
              const badgeText = isGemini
                ? healthState === 'checking'
                  ? 'Checking...'
                  : healthState === 'offline'
                    ? 'Backend Offline'
                    : health?.geminiConfigured
                      ? `Key configured (${health.model})`
                      : 'Key Not Set in .env'
                : isDatabase ? (storage==='database'?'SQLite connected':storage==='offline'?'Offline fallback':'Connecting') : item.status;
              const badgeTone = isGemini
                ? healthState === 'online' && health?.geminiConfigured
                  ? 'emerald'
                  : 'amber'
                : isDatabase ? (storage==='database'?'emerald':'amber') : item.status === 'Local Only'
                  ? 'teal'
                  : 'slate';
              const detailText = isGemini
                ? healthState === 'offline'
                  ? 'Run `npm run server` to start the Express proxy at http://127.0.0.1:3001. Deterministic modules work offline.'
                  : health?.geminiConfigured
                    ? `Express backend online with @google/genai configured (${health.model}). Supports English, Telugu, and Hindi.`
                    : 'Express backend is online, but GEMINI_API_KEY is not set in server-side `.env` yet.'
                : isDatabase ? 'Local SQLite database with account-specific history and guest mode. No cloud account required.' : item.detail;

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-navy-700/70 bg-navy-900/50 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">{item.name}</span>
                    <Badge tone={badgeTone} dot>
                      {badgeText}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-secondary">{detailText}</p>
                  <p className="mt-1.5 font-mono text-[10px] text-ink-muted">
                    Planned boundary: {item.plannedLayer}
                  </p>
                </div>
              );
            })}
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-ink-muted">
              <PlugZap className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              <span>Security: API keys stay strictly inside server-side `.env` and never enter `VITE_` bundles.</span>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
