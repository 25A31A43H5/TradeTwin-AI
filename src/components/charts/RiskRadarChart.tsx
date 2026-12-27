import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ChartTooltip } from './ChartTooltip';

interface RiskRadarItem {
  axis: string;
  score: number;
  baseline: number;
}

interface RiskRadarChartProps {
  data: RiskRadarItem[];
  height?: number;
}

export function RiskRadarChart({ data, height = 270 }: RiskRadarChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#cbd9d5" />
          <PolarAngleAxis dataKey="axis" tick={{ fill: '#566e6d', fontSize: 11 }} />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: '#728784', fontSize: 10 }}
            axisLine={false}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v} / 100`} />} />
          <Radar
            name="Baseline"
            dataKey="baseline"
            stroke="#3c87a9"
            fill="#3c87a9"
            fillOpacity={0.14}
            strokeDasharray="3 3"
          />
          <Radar
            name="Simulated Profile"
            dataKey="score"
            stroke="#168879"
            fill="#14b8a6"
            fillOpacity={0.28}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
