import type { WebSource } from "../../types/agent";
import WebSourceLink from "./WebSourceLink";

/** The web pages a web-agent answer cites, shown next to or below the answer. */
export default function WebSourceList({ sources }: { sources: WebSource[] }) {
  if (sources.length === 0) return null;
  return (
    <section
      aria-label="Web sources"
      className="-mx-2.5 min-w-0 max-w-2xl @4xl:mx-0"
    >
      <h3 className="px-2.5 pb-1 text-sm font-semibold text-ink">
        Web sources
      </h3>
      <div className="space-y-1">
        {sources.map((source) => (
          <WebSourceLink key={source.index} source={source} />
        ))}
      </div>
    </section>
  );
}
