import assert from "node:assert/strict";
import { test } from "node:test";

import { readLines } from "../src/lib/lines.ts";

async function read(chunks: Uint8Array[]): Promise<string[]> {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  });
  const lines: string[] = [];
  await readLines(stream, (line) => lines.push(line));
  return lines;
}

test("lines are put together from pieces of any size", async () => {
  const bytes = new TextEncoder().encode('{"a":"ភ្នំពេញ"}\n\n{"b":2}\n{"c":3}');
  for (const size of [1, 2, 5, 1000]) {
    const chunks = [];
    for (let i = 0; i < bytes.length; i += size) chunks.push(bytes.slice(i, i + size));
    assert.deepEqual(await read(chunks), ['{"a":"ភ្នំពេញ"}', '{"b":2}', '{"c":3}']);
  }
});

test("an empty response has no lines", async () => {
  assert.deepEqual(await read([]), []);
});

test("a slow response is read to the end while something keeps arriving", async () => {
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 0; i < 6; i++) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        controller.enqueue(new TextEncoder().encode(i < 5 ? "\n" : '{"done":1}\n'));
      }
      controller.close();
    },
  });
  const lines: string[] = [];
  await readLines(stream, (line) => lines.push(line), 150); // 240 ms in total
  assert.deepEqual(lines, ['{"done":1}']);
});

test("a response that goes silent fails", async () => {
  const silent = new ReadableStream<Uint8Array>({ start() {} });
  await assert.rejects(readLines(silent, () => {}, 30), /stopped arriving/);
});
