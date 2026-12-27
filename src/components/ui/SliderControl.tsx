interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  prefix?: string;
  description?: string;
  onChange: (value: number) => void;
}

export function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  prefix = '',
  description,
  onChange,
}: SliderControlProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-ink-primary">
          {label}
        </label>
        <span className="tabular-nums-mono rounded border border-navy-700 bg-navy-900 px-2 py-0.5 text-xs font-medium text-teal-300">
          {prefix}
          {value.toLocaleString('en-IN')}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-navy-700 accent-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60"
      />
      <div className="flex items-center justify-between text-[11px] text-ink-muted">
        <span>
          {prefix}
          {min.toLocaleString('en-IN')}
          {unit}
        </span>
        {description && <span className="truncate px-2">{description}</span>}
        <span>
          {prefix}
          {max.toLocaleString('en-IN')}
          {unit}
        </span>
      </div>
    </div>
  );
}
