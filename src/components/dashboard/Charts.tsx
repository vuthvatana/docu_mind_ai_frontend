import { Table2, BarChart3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { compact, labelPositions, niceTicks, shares, shortDate } from "../../lib/dashboard";
import type { DayCount } from "../../types/dashboard";

/** The width of an element, kept up to date. Measured before the first paint, so a
 * chart never draws at width 0 while it waits for the resize observer. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export interface TableView {
  columns: string[];
  rows: (string | number)[][];
}

/** A card with a title and a switch between the chart and the same figures as a table. */
export function ChartCard({
  title,
  subtitle,
  table,
  children,
}: {
  title: string;
  subtitle?: string;
  table?: TableView;
  children: ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
        </div>
        {table && (
          <button
            type="button"
            onClick={() => setShowTable((value) => !value)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-2 transition-colors hover:bg-hover"
          >
            {showTable ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
            {showTable ? "Show chart" : "Show table"}
          </button>
        )}
      </div>
      {showTable && table ? <DataTable {...table} /> : children}
    </section>
  );
}

function DataTable({ columns, rows }: TableView) {
  return (
    <div className="max-h-72 overflow-y-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-line text-left text-xs text-ink-3">
            {columns.map((column, index) => (
              <th key={column} scope="col" className={`py-2 font-medium ${index ? "text-right" : ""}`}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-line last:border-0">
              {row.map((cell, index) => (
                <td
                  key={index}
                  className={`py-1.5 ${index ? "text-right tabular-nums text-ink" : "text-ink-2"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A headline number with a label and an optional line under it. */
export function StatTile({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-ink-2">{label}</p>
        {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-ink-3" />}
      </div>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {detail && <div className="mt-1 text-xs text-ink-3">{detail}</div>}
    </div>
  );
}

const PLOT_HEIGHT = 160;
const AXIS_BAND = 24; // room for the date labels, inside the chart's height
const LEFT = 32; // room for the count labels
const TOP = 18; // room for the label above the highest column

/** The path of a column with 4px rounded top corners and a square foot. */
function columnPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  const bottom = y + height;
  return `M${x},${bottom} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${bottom} Z`;
}

/** Questions per day as columns, with a tooltip on hover and keyboard focus. */
export function DailyColumns({ days }: { days: DayCount[] }) {
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(0, ...days.map((day) => day.count));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - LEFT);
  const band = days.length ? plotWidth / days.length : 0;
  const barWidth = Math.max(1, Math.min(24, band - 2)); // a 2px gap at least
  const y = (value: number) => TOP + PLOT_HEIGHT - (value / top) * PLOT_HEIGHT;
  const peak = max > 0 ? days.findIndex((day) => day.count === max) : -1;

  function onKeyDown(event: KeyboardEvent) {
    const last = days.length - 1;
    const moves: Record<string, number> = {
      ArrowLeft: Math.max(0, (active ?? last) - 1),
      ArrowRight: Math.min(last, (active ?? last) + 1),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    }
  }

  const shown = active !== null ? days[active] : null;
  return (
    <div ref={boxRef} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={TOP + PLOT_HEIGHT + AXIS_BAND}
          role="img"
          aria-label={`Questions per day, ${days.length} days. Use the arrow keys to read each day.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((current) => current ?? days.length - 1)}
          onBlur={() => setActive(null)}
          onMouseLeave={() => setActive(null)}
          className="block rounded-md focus-visible:outline-2 focus-visible:outline-primary"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={LEFT}
                x2={width}
                y1={y(tick)}
                y2={y(tick)}
                stroke={tick === 0 ? "var(--color-line-strong)" : "var(--color-line)"}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={LEFT - 8}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-ink-3 text-[11px] tabular-nums"
              >
                {compact(tick)}
              </text>
            </g>
          ))}
          {days.map((day, index) => {
            const x = LEFT + index * band + (band - barWidth) / 2;
            const height = (day.count / top) * PLOT_HEIGHT;
            return (
              <g key={day.date}>
                {day.count > 0 && (
                  <path
                    d={columnPath(x, y(day.count), barWidth, height)}
                    fill="var(--color-primary)"
                    opacity={active === null || active === index ? 1 : 0.55}
                  />
                )}
                {/* The whole band is the hover target, not only the painted column. */}
                <rect
                  x={LEFT + index * band}
                  y={TOP}
                  width={band}
                  height={PLOT_HEIGHT}
                  fill="transparent"
                  onMouseEnter={() => setActive(index)}
                />
              </g>
            );
          })}
          {peak >= 0 && active === null && (
            <text
              x={LEFT + peak * band + band / 2}
              y={y(max) - 6}
              textAnchor="middle"
              className="fill-ink text-[11px] font-semibold tabular-nums"
            >
              {compact(max)}
            </text>
          )}
          {labelPositions(days.length, width < 420 ? 4 : 6).map((index) => (
            <text
              key={index}
              x={LEFT + index * band + band / 2}
              y={TOP + PLOT_HEIGHT + 16}
              textAnchor={index === days.length - 1 ? "end" : "middle"}
              className="fill-ink-3 text-[11px]"
            >
              {index === days.length - 1 ? "Today" : shortDate(days[index].date)}
            </text>
          ))}
        </svg>
      )}
      {shown && active !== null && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-center shadow-pop"
          style={{
            left: Math.min(Math.max(LEFT + active * band + band / 2, 50), width - 50),
            top: Math.max(0, y(shown.count) - 52),
          }}
        >
          <p className="text-sm font-semibold text-ink tabular-nums">
            {shown.count} {shown.count === 1 ? "question" : "questions"}
          </p>
          <p className="text-xs text-ink-3">{shortDate(shown.date)}</p>
        </div>
      )}
    </div>
  );
}

export interface Part {
  name: string;
  count: number;
  color: string;
  /** Text color inside the block. */
  ink: string;
}

/** One whole split into parts: a 28px bar, each part its own block with its share. */
export function SegmentedBar({ parts, unit }: { parts: Part[]; unit: string }) {
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const total = parts.reduce((sum, part) => sum + part.count, 0);
  const percents = shares(parts.map((part) => part.count));
  const visible = parts.map((part, index) => ({ ...part, share: percents[index], index })).filter((part) => part.count > 0);
  const gaps = Math.max(0, visible.length - 1) * 2;

  return (
    <div>
      <div ref={boxRef} className="relative">
        <div className="flex h-7 gap-0.5" role="list" aria-label={`Split of ${total} ${unit}`}>
          {visible.map((part) => {
            const blockWidth = ((width - gaps) * part.count) / total;
            const label = `${part.share}%`;
            const fits = blockWidth >= label.length * 7 + 12;
            return (
              <div
                key={part.name}
                role="listitem"
                tabIndex={0}
                aria-label={`${part.name}: ${part.count} ${unit}, ${part.share}%`}
                onMouseEnter={() => setActive(part.index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(part.index)}
                onBlur={() => setActive(null)}
                className="flex items-center rounded px-1.5 text-xs font-semibold tabular-nums outline-offset-2 transition-opacity focus-visible:outline-2 focus-visible:outline-primary"
                style={{
                  flexGrow: part.count,
                  flexBasis: 0,
                  background: part.color,
                  color: part.ink,
                  opacity: active === null || active === part.index ? 1 : 0.6,
                }}
              >
                {fits && label}
              </div>
            );
          })}
        </div>
        {active !== null && parts[active].count > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-9 left-0 z-10 rounded-lg border border-line bg-surface px-2.5 py-1.5 shadow-pop"
          >
            <p className="text-sm font-semibold text-ink tabular-nums">
              {parts[active].count} {unit} · {percents[active]}%
            </p>
            <p className="text-xs text-ink-3">{parts[active].name}</p>
          </div>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {parts.map((part, index) => (
          <li key={part.name} className="flex items-center gap-1.5 text-sm text-ink-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: part.color }} />
            {part.name}
            <span className="text-ink-3 tabular-nums">{parts[index].count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars in one color, each with its name and its value at the tip. */
export function RankedBars({ items, empty }: { items: { name: string; count: number }[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-ink-3">{empty}</p>;
  const max = Math.max(...items.map((item) => item.count));
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.name} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3">
          <span className="truncate text-sm text-ink-2" title={item.name}>
            {item.name}
          </span>
          <span className="flex items-center gap-2">
            <span
              className="h-3 rounded-r"
              style={{ width: `${(item.count / max) * 85}%`, background: "var(--color-primary)" }}
            />
            <span className="text-xs font-semibold text-ink tabular-nums">{compact(item.count)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
