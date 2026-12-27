import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MarketRiskPoint } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface MarketShockPathChartProps {
  data: MarketRiskPoint[];
  height?: number;
}

export function MarketShockPathChart({ data, height = 250 }: MarketShockPathChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 2 }}>
          <defs>
            <linearGradient id="marketShockGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1e3050" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#9ab0cc', fontSize: 10 }}
            axisLine={{ stroke: '#203559' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            domain={['dataMin - 2000', 'dataMax + 2000']}
            tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
            width={56}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />} />
          <Area
            type="monotone"
            dataKey="portfolioValue"
            name="Portfolio Value (Sim)"
            stroke="#38bdf8"
            strokeWidth={2.2}
            fill="url(#marketShockGrad)"
            activeDot={{ r: 4, fill: '#38bdf8', stroke: '#0a1222', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
