import assert from "node:assert/strict";
import { test } from "node:test";

import { markWords } from "../src/lib/highlight.ts";

const marked = (passage: string, question: string) =>
  markWords(passage, question)
    .filter((part) => part.match)
    .map((part) => part.text);

test("words of the question are marked, whatever their capitals", () => {
  assert.deepEqual(marked("Tickets cost 12 dollars.", "What do tickets cost?"), ["Tickets", "cost"]);
});

test("common words and parts of words are not marked", () => {
  assert.deepEqual(marked("The category is what it is.", "What is the cat?"), []);
});

test("numbers are marked", () => {
  assert.deepEqual(marked("Section 7 applies.", "What does section 7 say?"), ["Section", "7"]);
});

test("the text stays the same", () => {
  for (const text of ["Line one\n  line two, 5%", "តម្លៃសំបុត្រ 12 dollars", ""])
    assert.equal(markWords(text, "line two 12").map((part) => part.text).join(""), text);
});
