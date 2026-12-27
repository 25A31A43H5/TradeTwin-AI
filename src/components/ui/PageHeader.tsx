import type { ReactNode } from 'react';
import { Badge } from './Badge';

interface PageHeaderProps {
  title: string;
  description: string;
  badgeText?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  badgeText = 'Simulated Data Preview',
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-navy-700/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <div className="mb-2 flex items-center gap-2">
          <Badge tone="teal" dot>
            {badgeText}
          </Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-[26px]">
          {title}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
