import assert from "node:assert/strict";
import { test } from "node:test";

import { comparedWith } from "../src/lib/dashboard.ts";
import { dashboardTodos } from "../src/lib/todo.ts";
import type { DashboardData } from "../src/types/dashboard.ts";

const data = (change: Partial<DashboardData> = {}): DashboardData => ({
  days: 30,
  documents: { total: 1, indexed: 1, processing: 0, failed: 0, passages: 4, size_bytes: 1, folders: 0, by_type: [] },
  questions: 0,
  questions_per_day: [],
  outcomes: { documents: 0, web: 0, general: 0, not_found: 0 },
  ratings_up: 0,
  ratings_down: 0,
  low_rated: [],
  most_cited: [],
  never_cited: [],
  ...change,
});
const doc = (id: string, status: "indexed" | "failed" = "indexed", shared = false) => ({
  id, filename: `${id}.pdf`, status, shared,
});
const kinds = (...args: Parameters<typeof dashboardTodos>) =>
  dashboardTodos(...args).map((todo) => todo.id.split(":")[0]);

test("nothing to do when all is well", () => {
  assert.deepEqual(kinds(data(), [doc("a")]), []);
});

test("a new user is asked to upload, unless there are shared documents", () => {
  const empty = data({ documents: { ...data().documents, total: 0 } });
  assert.deepEqual(kinds(empty, []), ["first-document"]);
  assert.deepEqual(kinds(empty, [doc("s", "indexed", true)]), []);
});

test("failed documents come first, and a shared one is not the user's task", () => {
  const list = [doc("a", "failed"), doc("s", "failed", true), doc("b")];
  const todos = dashboardTodos(data({ never_cited: ["b.pdf"] }), list);
  assert.deepEqual(todos.map((todo) => todo.id), ["failed:a", "unused:b"]);
  assert.equal(todos[1].to, "/?doc=b");
});

test("unanswered questions count from five questions and a fifth of them", () => {
  const outcomes = (documents: number, not_found: number) =>
    data({ outcomes: { documents, web: 0, general: 50, not_found } });
  assert.deepEqual(kinds(outcomes(3, 1), [doc("a")]), []);
  assert.deepEqual(kinds(outcomes(4, 1), [doc("a")]), ["not-found"]);
  assert.deepEqual(kinds(outcomes(9, 1), [doc("a")]), []);
});

test("a newer answer rated down is a new task", () => {
  const rated = (created_at: string) =>
    dashboardTodos(
      data({ ratings_down: 1, low_rated: [{ conversation_id: "c", question: "Q", created_at }] }),
      [doc("a")],
    )[0].id;
  assert.notEqual(rated("2026-12-01"), rated("2026-12-02"));
});

test("the comparison with the period before", () => {
  assert.equal(comparedWith(5, 3, 7), "2 more than the 7 days before");
  assert.equal(comparedWith(3, 5, 7), "2 fewer than the 7 days before");
  assert.equal(comparedWith(3, 3, 7), "Same as the 7 days before");
  assert.equal(comparedWith(3, undefined, 7), "In the last 7 days");
});
