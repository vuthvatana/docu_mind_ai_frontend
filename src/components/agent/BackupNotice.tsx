import { CloudOff } from "lucide-react";

/** Marks an answer that Gemini wrote because the local model could not be reached. */
export default function BackupNotice() {
  return (
    <p className="flex items-start gap-2 text-sm leading-6 text-ink-3">
      <CloudOff className="mt-1 size-4 shrink-0" />
      The local AI is offline, so Google Gemini answered. Documents were searched by keywords only.
    </p>
  );
}
