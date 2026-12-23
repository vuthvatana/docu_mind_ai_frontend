import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatBytes,
  labelPositions,
  niceTicks,
  percent,
  shares,
} from "../src/lib/dashboard.ts";

test("shares are whole percentages that add up to 100", () => {
  assert.deepEqual(shares([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(shares([2, 1, 0, 1]), [50, 25, 0, 25]);
  assert.deepEqual(shares([7, 0]), [100, 0]);
  const many = shares([13, 7, 29, 3]);
  assert.equal(many.reduce((a, b) => a + b, 0), 100);
});

test("nothing to share gives zeros, not NaN", () => {
  assert.deepEqual(shares([0, 0]), [0, 0]);
  assert.equal(percent(3, 0), null);
  assert.equal(percent(1, 3), 33);
});

test("axis ticks are clean steps from zero that reach the highest value", () => {
  assert.deepEqual(niceTicks(0), [0, 1]);
  assert.deepEqual(niceTicks(3), [0, 1, 2, 3]);
  assert.deepEqual(niceTicks(7), [0, 2, 4, 6, 8]);
  assert.deepEqual(niceTicks(17), [0, 5, 10, 15, 20]);
  assert.deepEqual(niceTicks(130), [0, 50, 100, 150]);
});

test("about six date labels, always including today", () => {
  assert.deepEqual(labelPositions(7), [0, 2, 4, 6]);
  assert.equal(labelPositions(30).at(-1), 29);
  assert.ok(labelPositions(90).length <= 7);
  assert.deepEqual(labelPositions(0), []);
});

test("file sizes are readable", () => {
  assert.equal(formatBytes(512), "512 bytes");
  assert.equal(formatBytes(1536), "1.5 KB");
  assert.equal(formatBytes(5 * 1024 * 1024), "5.0 MB");
  assert.equal(formatBytes(300 * 1024 * 1024), "300 MB");
});
