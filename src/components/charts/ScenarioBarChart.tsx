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
import { formatCurrency } from '../../utils/format';
import { ChartTooltip } from './ChartTooltip';

interface ScenarioBarItem {
  scenario: string;
  projectedPnl: number;
  benchmarkPnl: number;
}

interface ScenarioBarChartProps {
  data: ScenarioBarItem[];
  currencySymbol?: string;
  height?: number;
}

export function ScenarioBarChart({
  data,
  currencySymbol = '₹',
  height = 280,
}: ScenarioBarChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 6, bottom: 4 }}>
          <CartesianGrid stroke="#dce6e3" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="scenario"
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={{ stroke: '#cbd9d5' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#566e6d', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v < 0 ? '-' : ''}${currencySymbol}${Math.abs(Math.round(v / 1000))}k`}
            width={54}
          />
          <ReferenceLine y={0} stroke="#2d4a78" />
          <Tooltip
            cursor={{ fill: 'rgba(32, 53, 89, 0.3)' }}
            content={
              <ChartTooltip valueFormatter={(val) => formatCurrency(val, currencySymbol)} />
            }
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: '#566e6d', paddingTop: 8 }}
            iconType="circle"
          />
          <Bar
            dataKey="projectedPnl"
            name="Your Sim Config"
            fill="#14b8a6"
            radius={[5, 5, 0, 0]}
            maxBarSize={32}
          />
          <Bar
            dataKey="benchmarkPnl"
            name="Static Reference"
            fill="#3c87a9"
            fillOpacity={0.7}
            radius={[5, 5, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
