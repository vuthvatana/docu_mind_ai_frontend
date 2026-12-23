import { Globe } from "lucide-react";

/** Marks an answer that came from the web agent instead of the user's documents. */
export default function WebAnswerNotice({
  hasSources,
}: {
  hasSources: boolean;
}) {
  return (
    <p className="flex items-start gap-2 text-sm leading-6 font-medium text-warn">
      <Globe className="mt-1 size-4 shrink-0" />
      {hasSources
        ? "This answer comes from the web, not from your documents."
        : "Not from your documents. This is a general answer without sources."}
    </p>
  );
}
