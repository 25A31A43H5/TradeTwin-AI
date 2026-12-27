import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IntegratedRiskComparison } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface IntegratedRiskChartProps {
  data: IntegratedRiskComparison['chartData'];
  height?: number;
}

export function IntegratedRiskChart({ data, height = 270 }: IntegratedRiskChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 14, left: 6, bottom: 4 }}>
          <CartesianGrid stroke="#1e3050" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="category"
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={{ stroke: '#203559' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#9ab0cc', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
            width={58}
          />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.3)' }}
            content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#9ab0cc', paddingTop: 8 }} iconType="circle" />
          <Bar
            dataKey="accessibleOrRemaining"
            name="Remaining / Accessible"
            fill="#2dd4bf"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="lossAmount"
            name="Estimated / Hypoth. Loss"
            fill="#fb7185"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="phantomShown"
            name="Unbacked Displayed Gap"
            fill="#fbbf24"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
