import assert from "node:assert/strict";
import { test } from "node:test";

import { linkCitations } from "../src/lib/citations.ts";
import { codeFileName, codeText, headerFileName } from "../src/lib/code.ts";

const known = new Set([1, 2]);

test("citations in the text become links", () => {
  assert.equal(linkCitations("Yes [1]. Also [1, 2].", known), "Yes [1](cite:1). Also [1](cite:1)[2](cite:2).");
  assert.equal(linkCitations("Unknown [9].", known), "Unknown [9].");
});

test("code is never changed", () => {
  for (const code of [
    "```python\nx = a[1]\n```",
    "~~~\na[1]\n~~~",
    "  ```js\n  a[1]\n  ```",
    "````md\n```\na[1]\n```\n````",
    "`a[1]`",
    "``a[1] ` b[2]``",
  ])
    assert.equal(linkCitations(`See [1]:\n${code}\nDone [2].`, known), `See [1](cite:1):\n${code}\nDone [2](cite:2).`);
});

test("a code block that is still being written is left alone", () => {
  assert.equal(linkCitations("Look:\n```py\na[1]", known), "Look:\n```py\na[1]");
});

test("a single backtick does not hide the citations after it", () => {
  assert.equal(linkCitations("A ` sign [1].", known), "A ` sign [1](cite:1).");
});

test("highlighted code keeps its exact text", () => {
  const text = (value: string) => ({ type: "text" as const, value });
  const span = (...children: object[]) =>
    ({ type: "element", tagName: "span", properties: {}, children }) as never;
  const code = span(
    span(text("print")),
    text("("),
    span(text('f"'), span(text("{a}")), text('"')),
    text(")\n"),
  );
  assert.equal(codeText(code), 'print(f"{a}")\n');
});

test("the name of a downloaded file is read from the header", () => {
  const khmer = "ស្រូវ 100%.pdf";
  assert.equal(headerFileName(`attachment; filename*=UTF-8''${encodeURIComponent(khmer)}`), khmer);
  for (const odd of [undefined, "attachment", "attachment; filename*=UTF-8''%E1%9"])
    assert.equal(headerFileName(odd), null);
});

test("the file name follows the language", () => {
  assert.equal(codeFileName("Python"), "code.py");
  assert.equal(codeFileName("c++"), "code.cpp");
  assert.equal(codeFileName("dockerfile"), "Dockerfile");
  for (const odd of ["", "../../x", "constructor"]) assert.equal(codeFileName(odd), "code.txt");
});
