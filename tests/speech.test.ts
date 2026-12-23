import assert from "node:assert/strict";
import { test } from "node:test";

import { speakableText, speechLanguage, speechPieces } from "../src/lib/speech.ts";

test("Markdown signs, citations and code are not read", () => {
  assert.equal(
    speakableText("## Price\n\n- It is **twelve** dollars [1][2, 3].\n- See [the site](https://a.b/c)\n\n```py\nx = 1\n```"),
    "Price\nIt is twelve dollars.\nSee the site",
  );
});

test("a table is read cell by cell", () => {
  assert.equal(speakableText("| Term | Meaning |\n|---|---|\n| A | B |"), "Term, Meaning\nA, B");
});

test("names with underscores and sums stay the same", () => {
  assert.equal(speakableText("Use snake_case and 2 * 3 * 4"), "Use snake_case and 2 * 3 * 4");
});

test("long texts are split at sentences, and nothing is lost", () => {
  const text = "This is a sentence. ".repeat(30).trim();
  const pieces = speechPieces(text);
  assert.ok(pieces.length > 1 && pieces.every((piece) => piece.length <= 180 && piece.endsWith(".")));
  assert.equal(pieces.join(" "), text);
});

test("a text without spaces is split too", () => {
  const text = "ក".repeat(500);
  assert.equal(speechPieces(text).join(""), text);
});

test("the language follows the letters", () => {
  assert.equal(speechLanguage("តម្លៃសំបុត្រ PDF"), "km-KH");
  assert.equal(speechLanguage("The price is 12"), "en-US");
  assert.equal(speechLanguage("これは本です"), "");
});
