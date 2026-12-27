import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PortfolioSimulationMetrics } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface TwinPnlBarChartProps {
  original: PortfolioSimulationMetrics;
  twin: PortfolioSimulationMetrics;
  height?: number;
}

export function TwinPnlBarChart({ original, twin, height = 240 }: TwinPnlBarChartProps) {
  const data = [
    { metric: 'Gross P&L', original: original.grossPnl, twin: twin.grossPnl },
    { metric: 'Charges (Cost)', original: -original.totalCharges, twin: -twin.totalCharges },
    { metric: 'Net P&L', original: original.netPnl, twin: twin.netPnl },
  ];

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 14, left: 6, bottom: 4 }}>
          <CartesianGrid stroke="#1e3050" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="metric"
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={{ stroke: '#203559' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v < 0 ? '-' : ''}₹${Math.abs(Math.round(v)).toLocaleString('en-IN')}`}
            width={68}
          />
          <ReferenceLine y={0} stroke="#2d4a78" />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.3)' }}
            content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#9ab0cc', paddingTop: 8 }} iconType="circle" />
          <Bar dataKey="original" name="Original Trader" fill="#38bdf8" radius={[5, 5, 0, 0]} maxBarSize={38} />
          <Bar dataKey="twin" name="Digital Twin" fill="#2dd4bf" radius={[5, 5, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
