import { CornerDownRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface SuggestedQuestionsProps {
  messageId: string;
  /** Asks the backend; it makes them once per answer. */
  load: (messageId: string) => Promise<string[]>;
  onAsk: (question: string) => void;
}

// The page can be drawn again while the questions are being made; ask only once.
const asked = new Map<string, Promise<string[]>>();

/** Questions to ask next, below the newest answer. Shows nothing if there are none. */
export default function SuggestedQuestions({ messageId, load, onAsk }: SuggestedQuestionsProps) {
  const [questions, setQuestions] = useState<string[]>([]);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    let request = asked.get(messageId);
    if (!request) {
      request = load(messageId).catch(() => []); // only a help: no error message
      asked.set(messageId, request);
    }
    void request.then((found) => active && setQuestions(found));
    return () => {
      active = false;
    };
  }, [messageId, load]);

  // They appear below the end of the answer: follow, unless the user has scrolled up.
  useEffect(() => {
    const area = ref.current?.closest("[data-chat-scroll]");
    if (area && area.scrollHeight - area.scrollTop - area.clientHeight < 320)
      area.scrollTo({ top: area.scrollHeight, behavior: "smooth" });
  }, [questions]);

  if (questions.length === 0) return null;
  return (
    <section ref={ref} aria-label="Questions to ask next" className="animate-fade-in pt-1">
      <h3 className="text-sm font-semibold text-ink">Ask next</h3>
      <ul className="mt-1.5 -ml-2 space-y-0.5">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onAsk(question)}
              className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm leading-6 text-ink-2 transition-colors hover:bg-hover hover:text-ink"
            >
              <CornerDownRight className="mt-1 size-4 shrink-0 text-ink-3" />
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
