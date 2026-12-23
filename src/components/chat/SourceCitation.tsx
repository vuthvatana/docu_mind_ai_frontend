import { usePreferences } from "../../context/PreferencesContext";
import { locationLabel } from "../../lib/documents";
import type { SourceReference } from "../../types/chat";

interface SourceCitationProps {
  source: SourceReference;
  /** Called when the card is clicked, to open the source viewer. */
  onOpen: () => void;
}

/** One cited passage: file, page and a short preview. Click to read the whole passage. */
export default function SourceCitation({
  source,
  onOpen,
}: SourceCitationProps) {
  const { preferences } = usePreferences();
  const location = locationLabel(source.filename, source.page);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open source ${source.index}: ${source.filename}, ${location}`}
      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-hover"
    >
      <span className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm bg-mark px-1 text-xs font-bold text-on-mark">
        {source.index}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-sm font-semibold text-ink"
          title={source.filename}
        >
          {source.filename}
        </span>
        <span className="block text-xs text-ink-3">
          {location}
          {preferences.showScores &&
            source.score > 0 &&
            `, ${Math.round(source.score * 100)}% match`}
        </span>
        <span className="mt-1 line-clamp-3 text-sm leading-5 text-ink-2">
          {source.excerpt}
        </span>
      </span>
    </button>
  );
}
