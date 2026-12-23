import assert from "node:assert/strict";
import { test } from "node:test";

import {
  folderNames,
  groupByFolder,
  idsInFolder,
  isSearchable,
  locationLabel,
  scopeLabel,
} from "../src/lib/documents.ts";

test("an indexed document can be searched", () => {
  assert.equal(isSearchable({ status: "indexed", chunk_count: 5 }), true);
});

test("a document being re-indexed stays searchable", () => {
  assert.equal(isSearchable({ status: "processing", chunk_count: 5 }), true);
});

test("a new upload is not searchable until it is indexed", () => {
  assert.equal(isSearchable({ status: "processing", chunk_count: 0 }), false);
});

test("a failed document is never searchable", () => {
  assert.equal(isSearchable({ status: "failed", chunk_count: 0 }), false);
  assert.equal(isSearchable({ status: "failed", chunk_count: 5 }), false);
});

test("passages name their page, slide or kind of file", () => {
  assert.equal(locationLabel("a.pdf", 3), "Page 3");
  assert.equal(locationLabel("A.PPTX", 2), "Slide 2");
  assert.equal(locationLabel("a.docx", null), "Word file");
  assert.equal(locationLabel("notes.txt", null), "Text file");
});

const docs = [
  { id: "1", filename: "lease.pdf", folder: "Contracts" },
  { id: "2", filename: "notes.txt", folder: null },
  { id: "3", filename: "nda.pdf", folder: "Contracts" },
  { id: "4", filename: "week1.pdf", folder: "biology" },
];

test("folders are listed once each, in alphabetical order whatever the capitals", () => {
  assert.deepEqual(folderNames(docs), ["biology", "Contracts"]);
});

test("documents are grouped by folder, with those in no folder last", () => {
  assert.deepEqual(
    groupByFolder(docs).map((group) => [group.folder, group.documents.map((doc) => doc.id)]),
    [["biology", ["4"]], ["Contracts", ["1", "3"]], [null, ["2"]]],
  );
  assert.deepEqual(groupByFolder([docs[0]]).map((group) => group.folder), ["Contracts"]);
});

test("a folder gives the ids of its documents", () => {
  assert.deepEqual(idsInFolder(docs, "Contracts"), ["1", "3"]);
  assert.deepEqual(idsInFolder(docs, "Missing"), []);
});

test("the search choice is named after a folder when it is exactly that folder", () => {
  assert.equal(scopeLabel(docs, []), "All documents");
  assert.equal(scopeLabel(docs, ["3", "1"]), "Contracts");
  assert.equal(scopeLabel(docs, ["4"]), "biology");
  assert.equal(scopeLabel(docs, ["1"]), "lease.pdf");
  assert.equal(scopeLabel(docs, ["1", "2"]), "2 of 4 documents");
  assert.equal(scopeLabel(docs, ["1", "3", "2"]), "3 of 4 documents");
});
