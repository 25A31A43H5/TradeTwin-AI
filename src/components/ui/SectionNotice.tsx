import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';

type NoticeTone = 'info' | 'warning' | 'neutral';

const TONE_MAP: Record<NoticeTone, { wrapper: string; iconColor: string; Icon: typeof Info }> = {
  info: {
    wrapper: 'border-sky-500/25 bg-sky-500/10 text-ink-secondary',
    iconColor: 'text-sky-300',
    Icon: Info,
  },
  warning: {
    wrapper: 'border-amber-500/30 bg-amber-500/10 text-ink-secondary',
    iconColor: 'text-amber-300',
    Icon: AlertTriangle,
  },
  neutral: {
    wrapper: 'border-navy-600/70 bg-navy-800/70 text-ink-secondary',
    iconColor: 'text-teal-300',
    Icon: ShieldAlert,
  },
};

interface SectionNoticeProps {
  title: string;
  children: ReactNode;
  tone?: NoticeTone;
  className?: string;
}

export function SectionNotice({
  title,
  children,
  tone = 'info',
  className = '',
}: SectionNoticeProps) {
  const { wrapper, iconColor, Icon } = TONE_MAP[tone];
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed ${wrapper} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0">
        <span className="font-semibold text-ink-primary">{title}: </span>
        <span>{children}</span>
      </div>
    </div>
  );
}
