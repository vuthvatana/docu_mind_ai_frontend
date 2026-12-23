import {
  Check,
  ChevronRight,
  CircleAlert,
  FileText,
  Folder,
  FolderInput,
  FolderMinus,
  LoaderCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import { type FormEvent, useState } from "react";

import { folderNames, groupByFolder } from "../../lib/documents";
import { getErrorMessage } from "../../services/api";
import type { DocumentInfo } from "../../types/document";

interface DocumentListProps {
  documents: DocumentInfo[];
  loading?: boolean;
  /** Set when the document list could not be loaded. */
  error?: string | null;
  onDelete: (id: string) => Promise<void>;
  onMove: (id: string, folder: string | null) => Promise<void>;
  onRenameFolder: (name: string, newName: string) => Promise<void>;
  onRemoveFolder: (name: string) => Promise<void>;
}

const FOLDER_MAX_CHARS = 60; // the same limit as the backend

const dateFormat = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const iconButton =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100";
const smallInput =
  "h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-2 text-sm text-ink focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-soft";
const smallButton =
  "rounded bg-primary px-2 py-1 text-xs font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60";

function statusText(doc: DocumentInfo): string {
  if (doc.status === "processing") return `Indexing ${doc.progress}%`;
  if (doc.status === "failed") return "Failed";
  return "Indexed";
}

function StatusIcon({ status }: { status: DocumentInfo["status"] }) {
  if (status === "processing") {
    return <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />;
  }
  if (status === "failed") {
    return <CircleAlert className="size-4 shrink-0 text-danger" />;
  }
  return <FileText className="size-4 shrink-0 text-ink-3" />;
}

/** Below a document: pick a folder, make a new one, or take it out of its folder. */
function MovePanel({
  doc,
  folders,
  onMove,
  onClose,
}: {
  doc: DocumentInfo;
  folders: string[];
  onMove: (id: string, folder: string | null) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function moveTo(folder: string | null) {
    if (folder === doc.folder) return onClose();
    setBusy(true);
    setError(null);
    try {
      await onMove(doc.id, folder);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const folder = name.trim();
    if (folder) void moveTo(folder);
  }

  return (
    <div
      className="mt-2 rounded-md border border-line bg-surface p-1.5"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <p className="px-1.5 pb-1 text-xs font-medium text-ink-2">Move to folder</p>
      {folders.length > 0 && (
        <ul className="max-h-40 overflow-y-auto">
          {folders.map((folder) => (
            <li key={folder}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void moveTo(folder)}
                className="flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-sm text-ink hover:bg-hover disabled:opacity-60"
              >
                <Folder className="size-3.5 shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1 truncate">{folder}</span>
                {folder === doc.folder && <Check className="size-3.5 shrink-0 text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {doc.folder && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void moveTo(null)}
          className="flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-sm text-ink-2 hover:bg-hover disabled:opacity-60"
        >
          <FolderMinus className="size-3.5 shrink-0" />
          Take out of “{doc.folder}”
        </button>
      )}
      <form onSubmit={submit} className="mt-1 flex items-center gap-1.5 px-0.5">
        <input
          autoFocus
          value={name}
          maxLength={FOLDER_MAX_CHARS}
          onChange={(event) => setName(event.target.value)}
          placeholder={folders.length ? "Or a new folder" : "New folder name"}
          aria-label="New folder name"
          className={smallInput}
        />
        <button type="submit" disabled={busy || !name.trim()} className={smallButton}>
          Add
        </button>
      </form>
      {error && <p className="mt-1 px-1.5 text-xs leading-5 text-danger">{error}</p>}
      <div className="mt-1 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  folders,
  onDelete,
  onMove,
}: {
  doc: DocumentInfo;
  folders: string[];
  onDelete: (id: string) => Promise<void>;
  onMove: (id: string, folder: string | null) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(doc.id);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <li className="group rounded-lg px-3 py-2 hover:bg-hover">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5">
          <StatusIcon status={doc.status} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-ink" title={doc.filename}>
            {doc.filename}
          </p>
          <p
            className="text-xs text-ink-3"
            title={
              doc.status === "indexed"
                ? `${doc.chunk_count} passages${doc.page_count ? `, ${doc.page_count} pages` : ""}`
                : undefined
            }
          >
            {dateFormat.format(new Date(doc.uploaded_at))} ·{" "}
            <span className={doc.status === "failed" ? "text-danger" : ""}>
              {statusText(doc)}
            </span>
          </p>
        </div>

        {!confirming && (
          <span className="flex shrink-0">
            <button
              type="button"
              onClick={() => setMoving((value) => !value)}
              aria-label={`Move ${doc.filename} to a folder`}
              aria-expanded={moving}
              title="Move to folder"
              className={`${iconButton} hover:bg-primary-soft hover:text-primary ${moving ? "lg:opacity-100" : ""}`}
            >
              <FolderInput className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMoving(false);
                setConfirming(true);
              }}
              aria-label={`Delete ${doc.filename}`}
              className={`${iconButton} hover:bg-danger-soft hover:text-danger`}
            >
              <Trash2 className="size-4" />
            </button>
          </span>
        )}
      </div>

      {doc.status === "failed" && doc.error && (
        <p className="mt-1 pl-6.5 text-xs leading-5 text-danger">{doc.error}</p>
      )}
      {/* Still usable, but the last re-index did not work. */}
      {doc.status === "indexed" && doc.error && (
        <p className="mt-1 pl-6.5 text-xs leading-5 text-warn">{doc.error}</p>
      )}
      {deleteError && <p className="mt-1 pl-6.5 text-xs leading-5 text-danger">{deleteError}</p>}

      {moving && !confirming && (
        <MovePanel doc={doc} folders={folders} onMove={onMove} onClose={() => setMoving(false)} />
      )}

      {confirming && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-md bg-danger-soft px-2.5 py-1.5">
          <span className="text-xs text-danger">Delete this document?</span>
          <span className="flex gap-1">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="rounded px-2 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting}
              className="rounded bg-danger px-2 py-1 text-xs font-medium text-on-danger hover:bg-danger-hover disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </span>
        </div>
      )}
    </li>
  );
}

/** A folder's heading: open or close it, rename it, or remove it (its documents stay). */
function FolderHeader({
  name,
  count,
  open,
  onToggle,
  onRename,
  onRemove,
}: {
  name: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  onRename: (name: string, newName: string) => Promise<void>;
  onRemove: (name: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "remove">("view");
  const [newName, setNewName] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode("view");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submitRename(event: FormEvent) {
    event.preventDefault();
    const wanted = newName.trim();
    if (!wanted || wanted === name) return setMode("view");
    void run(() => onRename(name, wanted));
  }

  if (mode === "rename") {
    return (
      <div className="px-3 py-1.5">
        <form
          onSubmit={submitRename}
          onKeyDown={(event) => event.key === "Escape" && setMode("view")}
          className="flex items-center gap-1.5"
        >
          <Folder className="size-4 shrink-0 text-ink-3" />
          <input
            autoFocus
            value={newName}
            maxLength={FOLDER_MAX_CHARS}
            onChange={(event) => setNewName(event.target.value)}
            aria-label={`New name for the folder ${name}`}
            className={smallInput}
          />
          <button type="submit" disabled={busy || !newName.trim()} className={smallButton}>
            Save
          </button>
          <button
            type="button"
            onClick={() => setMode("view")}
            className="rounded px-1.5 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
          >
            Cancel
          </button>
        </form>
        {error && <p className="mt-1 text-xs leading-5 text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div className="px-1">
      <div className="group flex items-center gap-1 rounded-lg pr-2 hover:bg-hover">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pl-2 text-left text-sm font-medium text-ink"
        >
          <ChevronRight
            className={`size-3.5 shrink-0 text-ink-3 transition-transform ${open ? "rotate-90" : ""}`}
          />
          <Folder className="size-4 shrink-0 text-ink-3" />
          <span className="truncate" title={name}>
            {name}
          </span>
          <span className="shrink-0 text-xs font-normal text-ink-3">{count}</span>
        </button>
        {mode === "view" && (
          <>
            <button
              type="button"
              onClick={() => {
                setNewName(name);
                setMode("rename");
              }}
              aria-label={`Rename the folder ${name}`}
              title="Rename folder"
              className={`${iconButton} hover:bg-primary-soft hover:text-primary`}
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode("remove")}
              aria-label={`Remove the folder ${name}`}
              title="Remove folder (the documents stay)"
              className={`${iconButton} hover:bg-danger-soft hover:text-danger`}
            >
              <FolderMinus className="size-3.5" />
            </button>
          </>
        )}
      </div>
      {mode === "remove" && (
        <div className="mx-2 mt-1 rounded-md bg-danger-soft px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-danger">Remove this folder? Its documents stay.</span>
            <span className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => setMode("view")}
                disabled={busy}
                className="rounded px-2 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void run(() => onRemove(name))}
                disabled={busy}
                className="rounded bg-danger px-2 py-1 text-xs font-medium text-on-danger hover:bg-danger-hover disabled:opacity-60"
              >
                {busy ? "Removing..." : "Remove"}
              </button>
            </span>
          </div>
          {error && <p className="mt-1 text-xs leading-5 text-danger">{error}</p>}
        </div>
      )}
    </div>
  );
}

export default function DocumentList({
  documents,
  loading,
  error,
  onDelete,
  onMove,
  onRenameFolder,
  onRemoveFolder,
}: DocumentListProps) {
  const [closed, setClosed] = useState<Set<string>>(new Set());

  if (error && documents.length === 0) {
    return (
      <p role="alert" className="px-3 py-2 text-sm text-danger">
        {error}
      </p>
    );
  }

  if (loading && documents.length === 0) {
    return <p className="px-3 py-2 text-sm text-ink-3">Loading documents...</p>;
  }

  if (documents.length === 0) {
    return (
      <p className="px-3 py-2 text-sm text-ink-3">
        No documents yet. Upload a file to get started.
      </p>
    );
  }

  const folders = folderNames(documents);
  const rows = (docs: DocumentInfo[]) => (
    <ul className="space-y-0.5">
      {docs.map((doc) => (
        <DocumentRow key={doc.id} doc={doc} folders={folders} onDelete={onDelete} onMove={onMove} />
      ))}
    </ul>
  );

  // Without folders the list looks as it always did.
  if (folders.length === 0) return rows(documents);

  function toggle(folder: string) {
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(folder)) next.add(folder);
      return next;
    });
  }

  return (
    <div className="space-y-1">
      {groupByFolder(documents).map(({ folder, documents: docs }) =>
        folder === null ? (
          <div key="no-folder">
            <p className="px-3 pt-1.5 pb-0.5 text-xs font-medium text-ink-3">Not in a folder</p>
            {rows(docs)}
          </div>
        ) : (
          <div key={`folder:${folder}`}>
            <FolderHeader
              name={folder}
              count={docs.length}
              open={!closed.has(folder)}
              onToggle={() => toggle(folder)}
              onRename={onRenameFolder}
              onRemove={onRemoveFolder}
            />
            {!closed.has(folder) && <div className="pl-3">{rows(docs)}</div>}
          </div>
        ),
      )}
    </div>
  );
}
