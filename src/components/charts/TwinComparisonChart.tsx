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
            domain={['dataMin - 500', 'dataMax + 500']}
            tickFormatter={(v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`}
            width={72}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#566e6d', paddingTop: 8 }} iconType="circle" />
          <Line
            type="monotone"
            dataKey="originalValue"
            name="Original Trader"
            stroke="#3c87a9"
            strokeWidth={2.2}
            dot={{ r: 3, fill: '#3c87a9', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#3c87a9', stroke: '#ffffff', strokeWidth: 2 }}
          />
          <Line
            type="monotone"
            dataKey="twinValue"
            name="Digital Twin"
            stroke="#168879"
            strokeWidth={2.2}
            dot={{ r: 3, fill: '#168879', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#168879', stroke: '#ffffff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
