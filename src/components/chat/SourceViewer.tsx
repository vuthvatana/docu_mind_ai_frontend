import { Check, ChevronLeft, ChevronRight, Copy, FileText, ListFilter, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { usePreferences } from "../../context/PreferencesContext";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { locationLabel } from "../../lib/documents";
import { copyToClipboard } from "../../lib/format";
import { markWords } from "../../lib/highlight";
import type { SourceReference } from "../../types/chat";
import Button from "../ui/Button";

interface SourceViewerProps {
  sources: SourceReference[];
  position: number;
  /** What was asked: its words are marked in the passage. */
  question: string;
  onChangePosition: (position: number) => void;
  onClose: () => void;
  /** Search only this document from now on. Left out when that is not possible. */
  onAskDocument?: (documentId: string) => void;
}

/**
 * The passages behind an answer. On wide screens a panel next to the chat, so both can be
 * read together; on smaller ones it slides over the chat.
 */
export default function SourceViewer({
  sources,
  position,
  question,
  onChangePosition,
  onClose,
  onAskDocument,
}: SourceViewerProps) {
  const { preferences } = usePreferences();
  const docked = useMediaQuery("(min-width: 1280px)");
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const source = sources[position];
  const parts = useMemo(() => markWords(source?.excerpt ?? "", question), [source, question]);

  useEffect(() => {
    if (!docked) closeRef.current?.focus(); // next to the chat, keep the cursor where it is
  }, [docked]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    setCopied(false);
  }, [source]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // The chat can be used while the panel is open: leave its keys alone.
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [role=dialog]:not([data-sources])")) return;
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && position > 0) onChangePosition(position - 1);
      if (event.key === "ArrowRight" && position < sources.length - 1)
        onChangePosition(position + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onChangePosition, position, sources.length]);

  if (!source) return null;

  const panel = (
    <aside
      data-sources
      role={docked ? "complementary" : "dialog"}
      aria-modal={docked ? undefined : true}
      aria-label="Sources"
      className={
        docked
          ? "flex h-full w-96 shrink-0 animate-fade-in flex-col border-l border-line bg-surface"
          : "relative flex h-full w-full animate-fade-in flex-col bg-surface shadow-pop sm:max-w-lg"
      }
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-sm font-semibold text-ink">
          {sources.length === 1 ? "Source" : `Sources (${sources.length})`}
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close sources"
          className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover"
        >
          <X className="size-5" />
        </button>
      </header>

      {sources.length > 1 && (
        <ul className="max-h-52 shrink-0 space-y-0.5 overflow-y-auto border-b border-line p-2">
          {sources.map((item, index) => (
            <li key={`${item.document_id}-${item.index}`}>
              <button
                type="button"
                onClick={() => onChangePosition(index)}
                aria-current={index === position}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  index === position ? "bg-primary-soft" : "hover:bg-hover"
                }`}
              >
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm bg-mark px-1 text-xs font-bold text-on-mark">
                  {item.index}
                </span>
                <span className="min-w-0 flex-1 truncate text-ink" title={item.filename}>
                  {item.filename}
                </span>
                <span className="shrink-0 text-xs text-ink-3">
                  {locationLabel(item.filename, item.page)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div ref={bodyRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <FileText className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold break-words text-ink">{source.filename}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
              <span>{locationLabel(source.filename, source.page)}</span>
              {preferences.showScores && source.score > 0 && (
                <span>{Math.round(source.score * 100)}% match</span>
              )}
            </p>
          </div>
        </div>

        <div className="-ml-2 flex flex-wrap gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => setCopied(await copyToClipboard(source.excerpt))}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy passage"}
          </Button>
          {onAskDocument && (
            <Button variant="ghost" size="sm" onClick={() => onAskDocument(source.document_id)}>
              <ListFilter className="size-4" />
              Search only this file
            </Button>
          )}
        </div>

        <div className="border-l-4 border-mark pl-4">
          <p className="text-base leading-7 whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
            {parts.map((part, index) =>
              part.match ? (
                <strong key={index} className="font-bold text-primary">
                  {part.text}
                </strong>
              ) : (
                part.text
              ),
            )}
          </p>
        </div>

        <p className="text-xs leading-5 text-ink-3">
          The exact passage from your document that the AI was given. Words from your question are
          in bold.
        </p>
      </div>

      {sources.length > 1 && (
        <footer className="flex items-center justify-between border-t border-line px-5 py-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={position === 0}
            onClick={() => onChangePosition(position - 1)}
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>
          <span className="text-xs text-ink-3">
            {position + 1} of {sources.length}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={position === sources.length - 1}
            onClick={() => onChangePosition(position + 1)}
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </footer>
      )}
    </aside>
  );

  if (docked) return panel;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-scrim" onClick={onClose} aria-hidden="true" />
      {panel}
    </div>
  );
}
