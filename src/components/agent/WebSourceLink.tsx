import { ExternalLink } from "lucide-react";

import { hostName } from "../../lib/format";
import type { WebSource } from "../../types/agent";

/** One web page cited by the web agent. Opens the page in a new tab. */
export default function WebSourceLink({ source }: { source: WebSource }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-hover"
    >
      <span className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm bg-mark px-1 text-xs font-bold text-on-mark">
        {source.index}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-sm font-semibold text-ink"
          title={source.title}
        >
          {source.title}
        </span>
        <span className="flex items-center gap-1 text-xs text-ink-3">
          <span className="truncate">{hostName(source.url)}</span>
          <ExternalLink className="size-3 shrink-0" />
        </span>
        <span className="mt-1 line-clamp-3 text-sm leading-5 text-ink-2">
          {source.snippet}
        </span>
      </span>
    </a>
  );
}
