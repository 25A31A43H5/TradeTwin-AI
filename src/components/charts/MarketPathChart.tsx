import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface MarketPathChartProps {
  data: { label: string; price: number }[];
  height?: number;
}

export function MarketPathChart({ data, height = 240 }: MarketPathChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 14, left: 6, bottom: 4 }}>
          <defs>
            <linearGradient id="pricePathGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#818cf8" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#818cf8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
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
            domain={['dataMin - 10', 'dataMax + 10']}
            tickFormatter={(v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`}
            width={62}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(val) => formatCurrency(val, '₹', 2)} />} />
          <Area
            type="monotone"
            dataKey="price"
            name="Fictional Price (₹)"
            stroke="#818cf8"
            strokeWidth={2}
            fill="url(#pricePathGrad)"
            activeDot={{ r: 4, fill: '#818cf8', stroke: '#ffffff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
