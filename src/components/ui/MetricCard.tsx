import type { LucideIcon } from 'lucide-react';
import { Card } from './Card';

interface MetricCardProps {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'positive' | 'neutral' | 'caution';
  helper?: string;
  icon: LucideIcon;
}

const DELTA_COLOR = {
  positive: 'text-emerald-300',
  neutral: 'text-sky-300',
  caution: 'text-amber-300',
};

export function MetricCard({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  helper,
  icon: Icon,
}: MetricCardProps) {
  return (
    <Card className="p-4 sm:p-5 transition-colors hover:border-navy-600/90">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          {label}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-500/20 bg-teal-500/10 text-teal-300">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
        <span className="tabular-nums-mono text-2xl font-semibold tracking-tight text-ink-primary">
          {value}
        </span>
        {delta && <span className={`text-xs font-medium ${DELTA_COLOR[deltaTone]}`}>{delta}</span>}
      </div>
      {helper && <p className="mt-1.5 text-[11px] text-ink-muted">{helper}</p>}
    </Card>
  );
}
