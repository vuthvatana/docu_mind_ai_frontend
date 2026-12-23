import assert from "node:assert/strict";
import { test } from "node:test";

import { hostName } from "../src/lib/format.ts";

test("hostName shows a short site name", () => {
  assert.equal(hostName("https://www.example.com/a?b=1"), "example.com");
  assert.equal(hostName("https://km.wikipedia.org/wiki/X"), "km.wikipedia.org");
});

test("hostName returns text that is not an address unchanged", () => {
  assert.equal(hostName("not a url"), "not a url");
});
