import Toggle from "../ui/Toggle";
import type { WebSearchProvider } from "../../types/agent";

interface WebSearchSettingProps {
  enabled: boolean;
  provider: WebSearchProvider;
  onChange: (enabled: boolean) => void;
}

/** Switches the web agent on or off, and says which search service it uses. */
export default function WebSearchSetting({
  enabled,
  provider,
  onChange,
}: WebSearchSettingProps) {
  return (
    <>
      <Toggle
        label="Search the web instead"
        description="Web answers are clearly marked. Search words based on your question are sent to the search service."
        checked={enabled}
        onChange={onChange}
      />
      <p className="text-xs leading-5 text-ink-3">
        {provider === "tavily"
          ? "Searching the whole web with Tavily."
          : "Searching Wikipedia only. Add TAVILY_API_KEY to backend/.env and restart to search the whole web."}
      </p>
    </>
  );
}
