import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { ExportFormat } from "../../types/chat";

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: "docx", label: "Word (.docx)" },
  { value: "pdf", label: "PDF (.pdf)" },
  { value: "md", label: "Markdown (.md)" },
];

const NAMES: Record<ExportFormat, string> = {
  docx: "Word",
  pdf: "PDF",
  md: "Markdown",
};

/** The button under an answer that the user asked for as a file. */
export function FileButton({
  format,
  onDownload,
}: {
  format: ExportFormat;
  onDownload: (format: ExportFormat) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    await onDownload(format);
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
    >
      <Download className="size-4" />
      {busy ? "Making file..." : `Download ${NAMES[format]}`}
    </button>
  );
}

/** A button that saves an answer as a file, in the format picked from a small menu. */
export default function DownloadMenu({
  onDownload,
}: {
  onDownload: (format: ExportFormat) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on a click elsewhere, or with Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function choose(format: ExportFormat) {
    setOpen(false);
    setBusy(true);
    await onDownload(format);
    setBusy(false);
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        disabled={busy}
        aria-expanded={open}
        aria-label="Download answer"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink-3 transition-colors hover:bg-hover hover:text-ink disabled:cursor-wait disabled:opacity-50"
      >
        <Download className="size-3.5" />
        {busy ? "Making file..." : "Download"}
      </button>
      {open && (
        <ul className="absolute bottom-full left-0 z-10 mb-1 w-40 rounded-lg border border-line-strong bg-surface p-1 shadow-pop">
          {FORMATS.map(({ value, label }) => (
            <li key={value}>
              <button
                type="button"
                onClick={() => void choose(value)}
                className="w-full rounded-md px-2.5 py-1.5 text-left text-sm text-ink hover:bg-hover"
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
