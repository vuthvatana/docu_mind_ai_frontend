/** Number work for the dashboard, kept apart from React so it can be tested. */

/**
 * Whole percentages that add up to exactly 100 (largest remainder), or all zeros when
 * there is nothing to share.
 */
export function shares(counts: number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return counts.map(() => 0);
  const exact = counts.map((count) => (count * 100) / total);
  const result = exact.map(Math.floor);
  let left = 100 - result.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const { index } of order) {
    if (left === 0) break;
    result[index] += 1;
    left -= 1;
  }
  return result;
}

/** A share as a whole percentage, or null when there is nothing to divide by. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part * 100) / whole) : null;
}

/**
 * Clean axis ticks for counts from 0 up to at least `max`: whole steps of 1, 2 or 5
 * times a power of ten, at most `most` steps. At least 0 and 1, so an empty chart has an axis.
 */
export function niceTicks(max: number, most = 4): number[] {
  const top = Math.max(1, Math.ceil(max));
  let step = 1;
  for (let power = 1; ; power *= 10) {
    const found = [1, 2, 5].map((m) => m * power).find((s) => Math.ceil(top / s) <= most);
    if (found) {
      step = found;
      break;
    }
  }
  const ticks = [];
  for (let value = 0; value < top + step; value += step) {
    ticks.push(value);
    if (value >= top) break;
  }
  return ticks;
}

/** Which of `count` evenly spaced positions get an axis label: about `most`, always the last. */
export function labelPositions(count: number, most = 6): number[] {
  if (count <= 0) return [];
  const every = Math.max(1, Math.ceil(count / most));
  const positions: number[] = [];
  for (let index = count - 1; index >= 0; index -= every) positions.unshift(index);
  return positions;
}

/** "Dec 22" for "2026-12-22", read as a local day (no time-zone shift). */
export function shortDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/** 1,284 · 12.9K · 3.4M */
export function compact(value: number): string {
  return new Intl.NumberFormat(undefined, {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

/** "820 KB", "4.2 MB" */
export function formatBytes(bytes: number): string {
  const units = ["bytes", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

/** "12 more than the 30 days before", or just the period if there is nothing to compare with. */
export function comparedWith(now: number, before: number | undefined, days: number): string {
  if (before === undefined) return `In the last ${days} days`;
  const difference = now - before;
  if (difference === 0) return `Same as the ${days} days before`;
  return `${compact(Math.abs(difference))} ${difference > 0 ? "more" : "fewer"} than the ${days} days before`;
}
