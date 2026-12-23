import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import type { DocumentsState } from "../../types/document";
import Button from "../ui/Button";
import DocumentUpload from "./DocumentUpload";

interface UploadDialogProps {
  open: boolean;
  onClose: () => void;
  documents: DocumentsState;
}

export default function UploadDialog({ open, onClose, documents }: UploadDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-scrim" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-dialog-title"
        className="relative flex max-h-full w-full max-w-lg animate-fade-in flex-col rounded-t-2xl bg-surface shadow-pop sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id="upload-dialog-title" className="text-base font-semibold text-ink">
              Upload documents
            </h2>
            <p className="mt-0.5 text-sm text-ink-2">
              Files are split into passages and indexed so you can ask questions about them.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-hover"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          <DocumentUpload
            documents={documents.documents}
            maxUploadMb={documents.maxUploadMb}
            allowedExtensions={documents.allowedExtensions}
            onUpload={documents.upload}
          />
        </div>

        <div className="flex justify-end border-t border-line px-5 py-3">
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
