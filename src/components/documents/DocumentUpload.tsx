import { CircleAlert, CircleCheck, FileText, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import { getErrorMessage } from "../../services/api";
import type { DocumentInfo } from "../../types/document";
import Button from "../ui/Button";

type Phase = "uploading" | "sent" | "error";

interface QueueItem {
  key: string;
  name: string;
  phase: Phase;
  /** Upload (file transfer) progress, 0-100. */
  uploadPercent: number;
  documentId?: string;
  error?: string;
}

interface DocumentUploadProps {
  documents: DocumentInfo[];
  maxUploadMb: number;
  allowedExtensions: string[];
  onUpload: (file: File, onProgress: (percent: number) => void) => Promise<DocumentInfo>;
}

const SUPPORTED = "PDF, Word, PowerPoint, TXT, Markdown and CSV";

function validate(file: File, maxUploadMb: number, allowedExtensions: string[]): string | null {
  const lower = file.name.toLowerCase();
  if (!allowedExtensions.some((ext) => lower.endsWith(ext))) {
    return `Only ${SUPPORTED} files are supported.`;
  }
  if (file.size === 0) return "The file is empty.";
  if (file.size > maxUploadMb * 1024 * 1024) {
    return `File is too large. The limit is ${maxUploadMb} MB.`;
  }
  return null;
}

function ProgressBar({ percent, tone }: { percent: number; tone: "brand" | "green" }) {
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-hover"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${
          tone === "green" ? "bg-ok" : "bg-primary"
        }`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** One row in the upload list: shows transfer, then processing, then the result. */
function QueueRow({ item, doc }: { item: QueueItem; doc: DocumentInfo | undefined }) {
  let status: React.ReactNode;
  let bar: React.ReactNode = null;

  if (item.phase === "error") {
    status = (
      <span className="flex items-start gap-1.5 text-danger">
        <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
        {item.error}
      </span>
    );
  } else if (item.phase === "uploading") {
    status = <span className="text-ink-2">Uploading... {item.uploadPercent}%</span>;
    bar = <ProgressBar percent={item.uploadPercent} tone="brand" />;
  } else if (!doc) {
    status = <span className="text-ink-3">This document was removed.</span>;
  } else if (doc.status === "processing") {
    status = (
      <span className="text-ink-2">
        Processing: reading text and creating embeddings... {doc.progress}%
      </span>
    );
    bar = <ProgressBar percent={doc.progress} tone="brand" />;
  } else if (doc.status === "indexed") {
    status = (
      <span className="flex items-center gap-1.5 text-ok">
        <CircleCheck className="size-3.5 shrink-0" />
        Ready to chat. Indexed {doc.chunk_count} passages
        {doc.page_count ? ` from ${doc.page_count} ${doc.file_type === "pptx" ? "slides" : "pages"}` : ""}.
        {doc.error && ` ${doc.error}`}
      </span>
    );
    bar = <ProgressBar percent={100} tone="green" />;
  } else {
    status = (
      <span className="flex items-start gap-1.5 text-danger">
        <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
        {doc.error ?? "Processing failed."}
      </span>
    );
  }

  return (
    <li className="space-y-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex items-center gap-2">
        <FileText className="size-4 shrink-0 text-ink-3" />
        <span className="truncate text-sm font-medium text-ink" title={item.name}>
          {item.name}
        </span>
      </div>
      {bar}
      <p className="text-xs leading-5">{status}</p>
    </li>
  );
}

export default function DocumentUpload({
  documents,
  maxUploadMb,
  allowedExtensions,
  onUpload,
}: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);

  function patchItem(key: string, patch: Partial<QueueItem>) {
    setQueue((items) => items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const entries = files.map((file) => {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const problem = validate(file, maxUploadMb, allowedExtensions);
      const item: QueueItem = problem
        ? { key, name: file.name, phase: "error", uploadPercent: 0, error: problem }
        : { key, name: file.name, phase: "uploading", uploadPercent: 0 };
      return { file, item, valid: problem === null };
    });
    setQueue((items) => [...entries.map((entry) => entry.item), ...items]);

    // Upload one at a time so a big batch does not flood the backend or Gemini.
    for (const { file, item, valid } of entries) {
      if (!valid) continue;
      try {
        const doc = await onUpload(file, (percent) =>
          patchItem(item.key, { uploadPercent: percent }),
        );
        patchItem(item.key, { phase: "sent", documentId: doc.id });
      } catch (err) {
        patchItem(item.key, { phase: "error", error: getErrorMessage(err) });
      }
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFiles(event.dataTransfer.files);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    void handleFiles(event.target.files);
    event.target.value = ""; // allow choosing the same file again
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
          dragging ? "border-primary bg-primary-soft" : "border-line-strong bg-sunken"
        }`}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <UploadCloud className="size-6" />
        </span>
        <p className="mt-3 text-sm font-medium text-ink">Drag and drop files here</p>
        <p className="mt-1 text-xs text-ink-3">
          or choose files from your computer. {SUPPORTED}, up to {maxUploadMb} MB each. Scanned PDFs
          are read too.
        </p>
        <Button className="mt-4" variant="secondary" onClick={() => inputRef.current?.click()}>
          Browse files
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowedExtensions.join(",")}
          className="hidden"
          onChange={onInputChange}
          data-testid="file-input"
        />
      </div>

      {queue.length > 0 && (
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {queue.map((item) => (
            <QueueRow
              key={item.key}
              item={item}
              doc={documents.find((doc) => doc.id === item.documentId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
