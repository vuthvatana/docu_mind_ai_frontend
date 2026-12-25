import assert from "node:assert/strict";
import { test } from "node:test";

import { groupByAge, hasWords } from "../src/lib/chats.ts";
import { toCsv } from "../src/lib/csv.ts";

test("every word must be there, in any order and case", () => {
  assert.equal(hasWords("Apartment lease 2026.pdf", "LEASE apart"), true);
  assert.equal(hasWords("Apartment lease 2026.pdf", "lease 2025"), false);
  assert.equal(hasWords("anything", ""), true);
});

test("chats are grouped by calendar day, not by 24 hours", () => {
  const now = new Date(2026, 11, 25, 0, 30);
  const at = (...parts: [number, number, number, number]) => ({
    updated_at: new Date(...parts).toISOString(),
  });
  const groups = groupByAge(
    [at(2026, 11, 25, 0), at(2026, 11, 24, 23), at(2026, 11, 18, 0), at(2026, 11, 17, 23), { updated_at: "?" }],
    now,
  );
  assert.deepEqual(
    groups.map((group) => [group.label, group.items.length]),
    [["Today", 1], ["Yesterday", 1], ["Last 7 days", 1], ["Older", 2]],
  );
  assert.deepEqual(groupByAge([], now), []);
});

test("CSV: quotes, commas and line breaks are kept, and formulas are not run", () => {
  assert.equal(
    toCsv([["Name", "Count"], ['a "b", c', -3], ["=HYPERLINK(1)", null], ["ក\nខ", 0]]),
    '\uFEFFName,Count\r\n"a ""b"", c",-3\r\n\'=HYPERLINK(1),\r\n"ក\nខ",0\r\n',
  );
});
