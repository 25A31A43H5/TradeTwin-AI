import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FraudImpactResult } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface FraudImpactChartProps {
  result: FraudImpactResult;
  height?: number;
}

export function FraudImpactChart({ result, height = 250 }: FraudImpactChartProps) {
  const data = [
    { label: 'Deposited + Fee', value: result.totalOutOfPocket, color: '#3c87a9' },
    { label: 'Fake Displayed', value: result.displayedBalance, color: '#b77c19' },
    { label: 'Accessible', value: result.accessibleFunds, color: '#168879' },
    { label: 'Hypoth. Loss', value: result.hypotheticalLoss, color: '#ca5069' },
  ];

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 2 }}>
          <CartesianGrid stroke="#dce6e3" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#566e6d', fontSize: 10 }}
            axisLine={{ stroke: '#cbd9d5' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
            width={56}
          />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.3)' }}
            content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />}
          />
          <Bar dataKey="value" name="Hypothetical INR" radius={[6, 6, 0, 0]} maxBarSize={46}>
            {data.map((entry) => (
              <Cell key={entry.label} fill={entry.color} fillOpacity={0.9} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
