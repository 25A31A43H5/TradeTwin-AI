import { Menu, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Badge } from '../ui/Badge';
import { NAV_ITEMS } from './Sidebar';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const { preferences } = usePreferences();
  const { user, storage }=useWorkspace();

  const currentNav =
    NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) ??
    NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-navy-700/70 bg-navy-900/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-navy-700 bg-navy-800 p-2 text-ink-secondary hover:text-ink-primary lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-ink-muted">{preferences.workspaceName}</p>
          <p className="truncate text-sm font-semibold text-ink-primary">{currentNav.label}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <Badge tone={storage==='database'?'emerald':storage==='offline'?'amber':'slate'} className="hidden sm:inline-flex" dot>
          {storage==='database'?'Database online':storage==='offline'?'Offline mode':storage==='saving'?'Saving…':'Connecting…'}
        </Badge>
        <Link to="/login" className="flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-850 px-3 py-2 text-xs font-medium hover:border-teal-500"><UserRound className="h-4 w-4 text-teal-300"/>{user?user.name:'Sign in'}</Link>
      </div>
    </header>
  );
}
