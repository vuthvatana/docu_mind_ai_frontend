/** Finding and grouping chats, kept apart from React so it can be tested. */

/** True if every word of `query` is somewhere in `text`, in any order and any case. */
export function hasWords(text: string, query: string): boolean {
  const plain = (value: string) => value.normalize("NFKC").toLocaleLowerCase();
  const inside = plain(text);
  return plain(query).split(/\s+/).every((word) => inside.includes(word));
}

/** Chats under "Today", "Yesterday", "Last 7 days" and "Older", keeping their order. */
export function groupByAge<T extends { updated_at: string }>(
  items: T[],
  now = new Date(),
): { label: string; items: T[] }[] {
  // Local midnights: "Yesterday" is a day on the calendar, not 24 hours.
  const midnight = (daysAgo: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo).getTime();
  const starts: [string, number][] = [
    ["Today", midnight(0)],
    ["Yesterday", midnight(1)],
    ["Last 7 days", midnight(7)],
    ["Older", -Infinity],
  ];
  const groups = starts.map(([label]) => ({ label, items: [] as T[] }));
  for (const item of items) {
    const time = new Date(item.updated_at).getTime();
    const index = starts.findIndex(([, start]) => time >= start);
    groups[index === -1 ? groups.length - 1 : index].items.push(item);
  }
  return groups.filter((group) => group.items.length > 0);
}
