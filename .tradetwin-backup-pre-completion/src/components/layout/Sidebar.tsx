import {
  Activity,
  BarChart3,
  BookOpen,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Badge } from '../ui/Badge';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/trust-analyzer', label: 'Digital Trust Analyzer', icon: ShieldCheck, end: false },
  { to: '/trading-twin', label: 'Trading Digital Twin', icon: Activity, end: false },
  { to: '/risk-simulator', label: 'Risk Simulator', icon: BarChart3, end: false },
  { to: '/learning-coach', label: 'AI Learning Coach', icon: BookOpen, end: false },
  { to: '/reports', label: 'Reports', icon: FileText, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
] as const;

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 border-r border-navy-700/70">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-navy-700/60 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/35 bg-gradient-to-br from-teal-500/25 to-navy-800 text-teal-300 shadow-glow">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                TradeTwin
              </span>
              <span className="rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-teal-300">
                AI
              </span>
            </div>
            <p className="text-[11px] text-ink-muted">Trust &amp; Risk Sandbox</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-ink-muted hover:bg-navy-800 hover:text-ink-primary lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          Workspace Modules
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70 ${
                    isActive
                      ? 'border border-teal-500/30 bg-teal-500/15 text-teal-300'
                      : 'border border-transparent text-ink-secondary hover:bg-navy-800/80 hover:text-ink-primary'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-ink-muted group-hover:text-ink-secondary'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Honest sandbox status footer */}
      <div className="shrink-0 border-t border-navy-700/60 p-4">
        <div className="rounded-xl border border-navy-700/80 bg-navy-950/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-ink-primary">Simulation Mode</span>
            <Badge tone="teal" dot>
              Safe Proxy
            </Badge>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
            Fictional market data only. Optional Gemini AI runs securely via backend proxy.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
