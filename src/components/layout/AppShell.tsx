import { Link, useLocation } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { usePreferences } from '../../context/PreferencesContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { preferences } = usePreferences();
  const {pathname}=useLocation();
  const flow=[['/trust-analyzer','Trust check'],['/risk-simulator','Risk'],['/trading-twin','Twin'],['/learning-coach','Learn'],['/reports','Report']];
  const inFlow=flow.some(([path])=>path===pathname);

  return (
    <div className="min-h-screen bg-navy-950 text-ink-primary">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />

        {preferences.showSimulationBanner && (
          <div className="border-b border-teal-500/20 bg-teal-500/10 px-4 py-2 text-xs text-ink-secondary sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-teal-300">Simulation Sandbox:</strong>{' '}
                Market data and risk scenarios are fictional. Deterministic analysis works offline;
                optional Gemini AI runs through the local backend proxy with key isolation.
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            {inFlow&&<nav aria-label="Demo workflow" className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-navy-700 bg-navy-850 p-2 text-xs sm:p-3">
              <span className="px-2 font-semibold text-ink-muted">Demo path</span>
              {flow.map(([path,label],i)=><Link key={path} to={path} aria-current={pathname===path?'step':undefined} className={`rounded-md px-3 py-2 font-medium ${pathname===path?'bg-teal-500/15 text-teal-300':'text-ink-secondary hover:bg-navy-800'}`}>{i+1}. {label}</Link>)}
            </nav>}
            {children}
          </div>
        </main>

        <footer className="border-t border-navy-700/60 px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>TradeTwin AI · Student project · GDG Hackathon</span>
            <span>Simulated data only — not financial advice or live security verification.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
