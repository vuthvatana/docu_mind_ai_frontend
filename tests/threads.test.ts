import assert from "node:assert/strict";
import { test } from "node:test";

import {
  countAnswering,
  dropThread,
  findThread,
  newThread,
  patchThread,
  showThread,
  summarizeThreads,
} from "../src/lib/threads.ts";

const start = (partial = {}) => ({ all: [newThread("a", partial)], activeKey: "a" });

test("a chat that is answering is kept when another one is opened", () => {
  const state = showThread(start({ isLoading: true }), newThread("b"));
  assert.equal(state.activeKey, "b");
  assert.equal(findThread(state, "a")?.isLoading, true);
  assert.equal(countAnswering(state), 1);
});

test("a chat that is not answering is forgotten when it is left", () => {
  const state = showThread(start(), newThread("b"));
  assert.deepEqual(state.all.map((thread) => thread.key), ["b"]);
});

test("text for a background chat does not reach the open one", () => {
  let state = showThread(start({ isLoading: true }), newThread("b"));
  state = patchThread(state, "a", () => ({ live: { status: "", text: "hello" } }));
  assert.equal(findThread(state, "a")?.live.text, "hello");
  assert.equal(findThread(state, "b")?.live.text, "");
});

test("a late reply to a forgotten chat changes nothing", () => {
  const state = patchThread(start(), "gone", () => ({ isLoading: true }));
  assert.equal(state.all.length, 1);
  assert.equal(countAnswering(state), 0);
});

test("the open chat is never dropped", () => {
  assert.equal(dropThread(start(), "a").all.length, 1);
});

test("an empty new chat is not listed, a failed one is", () => {
  assert.deepEqual(summarizeThreads(start()), []);
  const messages = [{ role: "user", content: "Why?" }] as never;
  assert.deepEqual(summarizeThreads(start({ messages, failed: true })), [
    { key: "a", conversationId: null, title: "Why?", status: "failed" },
  ]);
});
