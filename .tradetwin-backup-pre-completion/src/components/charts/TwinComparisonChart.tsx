import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TwinComparisonPoint } from '../../types';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface TwinComparisonChartProps {
  data: TwinComparisonPoint[];
  height?: number;
}

export function TwinComparisonChart({ data, height = 280 }: TwinComparisonChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 14, left: 6, bottom: 4 }}>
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
            domain={['dataMin - 500', 'dataMax + 500']}
            tickFormatter={(v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`}
            width={72}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#9ab0cc', paddingTop: 8 }} iconType="circle" />
          <Line
            type="monotone"
            dataKey="originalValue"
            name="Original Trader"
            stroke="#38bdf8"
            strokeWidth={2.2}
            dot={{ r: 3, fill: '#38bdf8', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#38bdf8', stroke: '#0a1222', strokeWidth: 2 }}
          />
          <Line
            type="monotone"
            dataKey="twinValue"
            name="Digital Twin"
            stroke="#2dd4bf"
            strokeWidth={2.2}
            dot={{ r: 3, fill: '#2dd4bf', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#2dd4bf', stroke: '#0a1222', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
