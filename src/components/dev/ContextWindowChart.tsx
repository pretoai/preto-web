import {
  LineChart,
  Line,
  YAxis,
  ReferenceLine,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { DevTurnDetail } from '@/types/developer';

interface ContextWindowChartProps {
  turns: DevTurnDetail[];
  peakContextTokens: number;
}

interface ChartDataPoint {
  turn: number;
  pct: number;
  input_tokens: number;
  output_tokens: number;
  files_count: number;
  is_compaction: boolean;
}

function CustomDot(props: {
  cx?: number;
  cy?: number;
  payload?: ChartDataPoint;
}) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload) return null;

  if (payload.is_compaction) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill="#f97316"
        stroke="#fff"
        strokeWidth={1.5}
      />
    );
  }
  return <circle cx={cx} cy={cy} r={2.5} fill="hsl(var(--primary))" />;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartDataPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <p className="font-medium mb-0.5">Turn {d.turn}</p>
      <p className="text-muted-foreground">Context: {d.pct.toFixed(1)}%</p>
      <p className="text-muted-foreground">
        In: {d.input_tokens.toLocaleString()} / Out: {d.output_tokens.toLocaleString()}
      </p>
      {d.files_count > 0 && (
        <p className="text-muted-foreground">Files read: {d.files_count}</p>
      )}
      {d.is_compaction && (
        <p className="text-orange-600 font-medium">⬡ Compaction</p>
      )}
    </div>
  );
}

export default function ContextWindowChart({
  turns,
  peakContextTokens,
}: ContextWindowChartProps) {
  if (turns.length === 0 || peakContextTokens === 0) {
    return (
      <p className="text-xs text-muted-foreground py-2">No turn data available</p>
    );
  }

  const data: ChartDataPoint[] = turns.map((t) => ({
    turn: t.turn_number,
    pct: Math.min(100, (t.context_tokens_at_turn / peakContextTokens) * 100),
    input_tokens: t.input_tokens,
    output_tokens: t.output_tokens,
    files_count: t.files_read.length,
    is_compaction: t.is_compaction,
  }));

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">Context window usage</p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <YAxis
            width={36}
            tickFormatter={(v) => `${v}%`}
            domain={[0, 100]}
            tick={{ fontSize: 10 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={80}
            stroke="#ef4444"
            strokeDasharray="4 2"
            label={{
              value: '80% threshold',
              position: 'insideTopRight',
              fontSize: 10,
              fill: '#ef4444',
            }}
          />
          <Line
            type="monotone"
            dataKey="pct"
            stroke="hsl(var(--primary))"
            strokeWidth={1.5}
            dot={<CustomDot />}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
