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
import type { TrustDistributionBucket } from '../../types';
import { ChartTooltip } from './ChartTooltip';

interface TrustDistributionChartProps {
  data: TrustDistributionBucket[];
  height?: number;
}

export function TrustDistributionChart({ data, height = 240 }: TrustDistributionChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#dce6e3" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="band"
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={{ stroke: '#cbd9d5' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.35)' }}
            content={<ChartTooltip valueFormatter={(val) => `${val} demo items`} />}
          />
          <Bar dataKey="count" name="Fixture Count" radius={[6, 6, 0, 0]} maxBarSize={48}>
            {data.map((entry) => (
              <Cell key={entry.band} fill={entry.color} fillOpacity={0.88} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
