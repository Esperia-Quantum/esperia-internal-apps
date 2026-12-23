import { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Count } from '@esperia/shared';
import { cn } from '@esperia/shared-ux';

// Categories take these hues in a fixed order; anything past the fifth folds into "Other" rather
// than inventing a new hue. Single-series charts use the brand primary.
const SLOTS = ['var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)', 'var(--cat-5)'];
const OTHER = 'var(--cat-other)';

function fold(items: Count[], max = SLOTS.length): (Count & { color: string })[] {
  const rows = items.filter((i) => i.value > 0);
  if (rows.length <= max) return rows.map((r, i) => ({ ...r, color: SLOTS[i]! }));
  const head = rows.slice(0, max - 1).map((r, i) => ({ ...r, color: SLOTS[i]! }));
  const rest = rows.slice(max - 1).reduce((sum, r) => sum + r.value, 0);
  return [...head, { name: 'Other', value: rest, color: OTHER }];
}

const total = (items: Count[]) => items.reduce((sum, i) => sum + i.value, 0);
const describe = (items: Count[]) => items.map((i) => `${i.name} ${i.value}`).join(', ');
const tooltipStyle = {
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    fontSize: 12,
    color: 'var(--popover-foreground)',
  },
  itemStyle: { color: 'var(--popover-foreground)' },
};

function NoData() {
  return <p className="text-muted-foreground py-10 text-center text-sm">No data yet</p>;
}

/** Part-to-whole. The legend always lists the numbers, so colour is never the only cue. */
export function DonutChart({ items, centerLabel }: { items: Count[]; centerLabel: string }) {
  const [active, setActive] = useState<number | null>(null);
  const slices = fold(items);
  const sum = total(slices);
  if (!sum) return <NoData />;
  const focus = active === null ? null : slices[active];

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div
        className="relative size-44 shrink-0"
        role="img"
        aria-label={`Breakdown: ${describe(slices)}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="100%"
              paddingAngle={slices.length > 1 ? 2 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              onMouseEnter={(_, i) => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {slices.map((s, i) => (
                <Cell
                  key={s.name}
                  fill={s.color}
                  opacity={active === null || active === i ? 1 : 0.35}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-3xl font-semibold tabular-nums">
            {focus ? focus.value : sum}
          </span>
          <span className="text-muted-foreground max-w-[6.5rem] truncate px-1 text-xs">
            {focus ? focus.name : centerLabel}
          </span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1">
        {slices.map((s, i) => (
          <li key={s.name}>
            <button
              type="button"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors',
                active === i ? 'bg-muted' : 'hover:bg-muted/60',
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: s.color }}
              />
              <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
              <span className="font-semibold tabular-nums">{s.value}</span>
              <span className="text-muted-foreground w-10 text-right tabular-nums">
                {Math.round((s.value / sum) * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked categories with long names, values labelled on the bars. */
export function HBarChart({ items }: { items: Count[] }) {
  if (!total(items)) return <NoData />;
  const labelWidth = Math.min(
    150,
    Math.max(64, Math.max(...items.map((i) => i.name.length)) * 7 + 12),
  );

  return (
    <div
      role="img"
      aria-label={`Chart: ${describe(items)}`}
      style={{ height: items.length * 40 + 8 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={items} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
          <XAxis type="number" hide allowDecimals={false} domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="name"
            width={labelWidth}
            tick={{ fontSize: 13, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip {...tooltipStyle} cursor={false} />
          <Bar
            dataKey="value"
            name="Employees"
            fill="var(--primary)"
            radius={[0, 6, 6, 0]}
            barSize={18}
            background={{ fill: 'var(--muted)', radius: 6 }}
            label={{ position: 'right', fontSize: 12, fontWeight: 600, fill: 'var(--foreground)' }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
