import { Check, ChevronUp, FileText, Folder } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { folderNames, idsInFolder, scopeLabel } from "../../lib/documents";
import type { DocumentInfo } from "../../types/document";

interface DocumentScopePickerProps {
  /** Searchable documents the user can choose from. */
  documents: DocumentInfo[];
  /** Ids to search. An empty list means "all documents". */
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

/** A small menu above the input to limit a question to some of the documents. */
export default function DocumentScopePicker({
  documents,
  selectedIds,
  onChange,
}: DocumentScopePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (documents.length === 0) return null;

  // With a single document there is nothing to choose, but it is good to see which one is used.
  const isOnlyOne = documents.length === 1;
  const searchingAll = selectedIds.length === 0;
  const label = isOnlyOne ? documents[0].filename : scopeLabel(documents, selectedIds);
  const folders = folderNames(documents);
  const chosen = new Set(selectedIds);
  const isChosenFolder = (folder: string) => {
    const ids = idsInFolder(documents, folder);
    return ids.length === chosen.size && ids.every((id) => chosen.has(id));
  };

  function chooseFolder(folder: string) {
    const ids = idsInFolder(documents, folder);
    // A folder that holds every document is the same as not filtering.
    onChange(ids.length === documents.length ? [] : ids);
  }

  function toggle(id: string) {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];
    // Selecting everything is the same as not filtering.
    onChange(next.length === documents.length ? [] : next);
  }

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="true"
        aria-expanded={open}
        className="flex max-w-[min(14rem,100%)] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-2 transition-colors hover:bg-hover"
        title="Choose which documents to search"
      >
        <FileText className="size-3.5 shrink-0" />
        <span className="truncate">Searching: {label}</span>
        <ChevronUp
          className={`size-3.5 shrink-0 transition-transform ${open ? "" : "rotate-180"}`}
        />
      </button>

      {open && (
        <div
          role="group"
          aria-label="Documents to search"
          className="absolute bottom-full left-0 z-20 mb-2 w-72 max-w-[calc(100vw-2rem)] animate-fade-in rounded-xl border border-line bg-surface p-1.5 shadow-pop"
        >
          <button
            type="button"
            onClick={() => onChange([])}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-hover"
          >
            <span className="flex size-4 items-center justify-center">
              {searchingAll && <Check className="size-4 text-primary" />}
            </span>
            <span className="font-medium text-ink">All documents</span>
          </button>
          {folders.length > 0 && (
            <>
              <div className="my-1 border-t border-line" />
              <p className="px-2.5 pt-1 pb-0.5 text-xs font-medium text-ink-3">Folders</p>
              <ul className="max-h-40 overflow-y-auto">
                {folders.map((folder) => (
                  <li key={folder}>
                    <button
                      type="button"
                      onClick={() => chooseFolder(folder)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-hover"
                    >
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        {!searchingAll && isChosenFolder(folder) ? (
                          <Check className="size-4 text-primary" />
                        ) : (
                          <Folder className="size-3.5 text-ink-3" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ink" title={folder}>
                        {folder}
                      </span>
                      <span className="shrink-0 text-xs text-ink-3">
                        {idsInFolder(documents, folder).length}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="my-1 border-t border-line" />
          {folders.length > 0 && (
            <p className="px-2.5 pt-1 pb-0.5 text-xs font-medium text-ink-3">Documents</p>
          )}
          <ul className="max-h-60 overflow-y-auto">
            {documents.map((doc) => (
              <li key={doc.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-hover">
                  <input
                    type="checkbox"
                    checked={isOnlyOne || selectedIds.includes(doc.id)}
                    disabled={isOnlyOne}
                    onChange={() => toggle(doc.id)}
                    className="size-4 rounded border-line-strong accent-primary"
                  />
                  <span className="truncate text-ink" title={doc.filename}>
                    {doc.filename}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
