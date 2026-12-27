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
          <CartesianGrid stroke="#dce6e3" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="category"
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={{ stroke: '#cbd9d5' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
            width={58}
          />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.3)' }}
            content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#566e6d', paddingTop: 8 }} iconType="circle" />
          <Bar
            dataKey="accessibleOrRemaining"
            name="Remaining / Accessible"
            fill="#168879"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="lossAmount"
            name="Estimated / Hypoth. Loss"
            fill="#ca5069"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="phantomShown"
            name="Unbacked Displayed Gap"
            fill="#b77c19"
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
