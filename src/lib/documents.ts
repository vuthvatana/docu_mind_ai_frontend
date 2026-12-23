import type { DocumentInfo } from "../types/document";

/**
 * True if questions can be answered from this document right now. While a document is
 * being re-indexed, its previous passages stay searchable (the backend uses the same rule).
 */
export function isSearchable(doc: Pick<DocumentInfo, "status" | "chunk_count">): boolean {
  return doc.status !== "failed" && doc.chunk_count > 0;
}

/** Where a passage comes from: "Page 3", "Slide 3", or the kind of file if it has no pages. */
export function locationLabel(filename: string, page: number | null): string {
  const extension = filename.toLowerCase().split(".").pop() ?? "";
  if (page) return `${extension === "pptx" ? "Slide" : "Page"} ${page}`;
  const kinds: Record<string, string> = {
    docx: "Word file",
    csv: "CSV file",
    md: "Markdown file",
    markdown: "Markdown file",
  };
  return kinds[extension] ?? "Text file";
}

type Filed = Pick<DocumentInfo, "id" | "folder">;

const byName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

/** The names of the folders the documents are in, in alphabetical order. */
export function folderNames(docs: Filed[]): string[] {
  const names = new Set(docs.map((doc) => doc.folder).filter((name): name is string => !!name));
  return [...names].sort(byName);
}

/** The documents per folder, folders in alphabetical order; those in no folder come last. */
export function groupByFolder<T extends Filed>(
  docs: T[],
): { folder: string | null; documents: T[] }[] {
  const groups: { folder: string | null; documents: T[] }[] = folderNames(docs).map(
    (folder) => ({ folder, documents: docs.filter((doc) => doc.folder === folder) }),
  );
  const loose = docs.filter((doc) => !doc.folder);
  if (loose.length > 0) groups.push({ folder: null, documents: loose });
  return groups;
}

/** The ids of the documents in a folder. */
export function idsInFolder(docs: Filed[], folder: string): string[] {
  return docs.filter((doc) => doc.folder === folder).map((doc) => doc.id);
}

/**
 * What "Searching:" says for a choice of documents. An empty choice means all of them;
 * a choice of exactly the documents of one folder is named after that folder.
 */
export function scopeLabel(
  docs: (Filed & Pick<DocumentInfo, "filename">)[],
  selectedIds: string[],
): string {
  if (selectedIds.length === 0) return "All documents";
  const chosen = new Set(selectedIds);
  const folder = folderNames(docs).find((name) => {
    const ids = idsInFolder(docs, name);
    return ids.length === chosen.size && ids.every((id) => chosen.has(id));
  });
  if (folder) return folder;
  if (selectedIds.length === 1) {
    return docs.find((doc) => doc.id === selectedIds[0])?.filename ?? "1 document";
  }
  return `${selectedIds.length} of ${docs.length} documents`;
}
