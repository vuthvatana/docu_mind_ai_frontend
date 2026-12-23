import { MessageCircle } from "lucide-react";

/** Marks an answer from general chat mode: it did not use the user's documents or the web. */
export default function GeneralAnswerNotice() {
  return (
    <p className="flex items-start gap-2 text-sm leading-6 text-ink-3">
      <MessageCircle className="mt-1 size-4 shrink-0" />
      General chat: not checked against your documents or the web.
    </p>
  );
}
