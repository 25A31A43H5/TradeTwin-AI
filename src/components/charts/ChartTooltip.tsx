interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipPayloadItem[];
  valueFormatter?: (value: number, name: string) => string;
}

export function ChartTooltip({ active, label, payload, valueFormatter }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-navy-600/80 bg-navy-900/95 px-3 py-2.5 text-xs shadow-panel backdrop-blur-md">
      {label && <p className="mb-1.5 font-semibold text-ink-primary">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const name = String(entry.name ?? 'Series');
          const numericVal = typeof entry.value === 'number' ? entry.value : Number(entry.value ?? 0);
          const display = valueFormatter
            ? valueFormatter(numericVal, name)
            : numericVal.toLocaleString('en-IN');

          return (
            <div key={`${name}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-secondary">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color ?? '#168879' }}
                />
                {name}
              </span>
              <span className="tabular-nums-mono font-medium text-ink-primary">{display}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 border-t border-navy-700/70 pt-1 text-[10px] text-ink-muted">
        Simulated demo series
      </p>
    </div>
  );
}
