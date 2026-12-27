import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EquityPoint } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface EquityCurveChartProps {
  data: EquityPoint[];
  currencySymbol?: string;
  height?: number;
  showBaseline?: boolean;
}

export function EquityCurveChart({
  data,
  currencySymbol = '₹',
  height = 280,
  showBaseline = true,
}: EquityCurveChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="twinAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="baselineAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.14} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1e3050" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="period"
            stroke="#697f9f"
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={{ stroke: '#203559' }}
            tickLine={false}
          />
          <YAxis
            stroke="#697f9f"
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            domain={['dataMin - 2500', 'dataMax + 2500']}
            tickFormatter={(v: number) => `${currencySymbol}${Math.round(v / 1000)}k`}
            width={52}
          />
          <Tooltip
            content={
              <ChartTooltip valueFormatter={(val) => formatCurrency(val, currencySymbol)} />
            }
          />
          {showBaseline && (
            <Area
              type="monotone"
              dataKey="baseline"
              name="Baseline (Sim)"
              stroke="#38bdf8"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              fill="url(#baselineAreaGrad)"
              activeDot={{ r: 4, fill: '#38bdf8', stroke: '#0a1222', strokeWidth: 2 }}
            />
          )}
          <Area
            type="monotone"
            dataKey="twin"
            name="Digital Twin (Sim)"
            stroke="#2dd4bf"
            strokeWidth={2.25}
            fill="url(#twinAreaGrad)"
            activeDot={{ r: 5, fill: '#2dd4bf', stroke: '#0a1222', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
