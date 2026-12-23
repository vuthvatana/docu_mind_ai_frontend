import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { usePreferences } from "../../context/PreferencesContext";
import { locationLabel } from "../../lib/documents";
import type { SourceReference } from "../../types/chat";
import Button from "../ui/Button";

interface SourceViewerProps {
  sources: SourceReference[];
  position: number;
  onChangePosition: (position: number) => void;
  onClose: () => void;
}

/** A side panel that shows one retrieved passage in full, with next/previous buttons. */
export default function SourceViewer({
  sources,
  position,
  onChangePosition,
  onClose,
}: SourceViewerProps) {
  const { preferences } = usePreferences();
  const closeRef = useRef<HTMLButtonElement>(null);
  const source = sources[position];
  const hasPrevious = position > 0;
  const hasNext = position < sources.length - 1;

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && position > 0)
        onChangePosition(position - 1);
      if (event.key === "ArrowRight" && position < sources.length - 1)
        onChangePosition(position + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onChangePosition, position, sources.length]);

  if (!source) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-scrim"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Source viewer"
        className="relative flex h-full w-full animate-fade-in flex-col bg-surface shadow-pop sm:max-w-lg"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Source {source.index}
            </h2>
            {sources.length > 1 && (
              <p className="text-xs text-ink-3">
                {position + 1} of {sources.length}
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close source viewer"
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <FileText className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold break-words text-ink">
                {source.filename}
              </p>
              <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
                <span>{locationLabel(source.filename, source.page)}</span>
                {preferences.showScores && (
                  <span>{Math.round(source.score * 100)}% match</span>
                )}
              </p>
            </div>
          </div>

          <div className="border-l-4 border-mark pl-4">
            <p className="text-base leading-7 whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
              {source.excerpt}
            </p>
          </div>

          <p className="text-xs leading-5 text-ink-3">
            This is the exact passage that was retrieved from your document and
            sent to Gemini.
          </p>
        </div>

        {sources.length > 1 && (
          <footer className="flex items-center justify-between border-t border-line px-5 py-3">
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasPrevious}
              onClick={() => onChangePosition(position - 1)}
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasNext}
              onClick={() => onChangePosition(position + 1)}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </footer>
        )}
      </aside>
    </div>
  );
}
