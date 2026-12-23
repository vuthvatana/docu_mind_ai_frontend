import type { LiveAnswer } from "../../types/chat";
import Markdown from "../ui/Markdown";

/** Shows what the backend is doing, and the answer while it is being written. */
export default function LoadingMessage({ live }: { live: LiveAnswer }) {
  return (
    <div className="max-w-2xl animate-fade-in space-y-3">
      {live.text ? (
        // Not announced piece by piece; screen readers get the finished answer.
        <div aria-live="off">
          <Markdown>{live.text}</Markdown>
        </div>
      ) : (
        <p className="text-base text-ink-3" role="status">
          <span className="animate-pulse rounded-sm bg-mark px-1 py-0.5 text-on-mark [overflow-wrap:anywhere]">
            {live.status || "Searching for an answer"}...
          </span>
        </p>
      )}
    </div>
  );
}
