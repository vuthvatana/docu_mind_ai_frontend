import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";

import type { Flashcard } from "../../types/tools";
import Button from "../ui/Button";

/** Cards to turn over. The ones you do not know yet come back until you know them all. */
export default function FlashcardView({ cards }: { cards: Flashcard[] }) {
  const all = cards.map((_, index) => index);
  const [queue, setQueue] = useState<number[]>(all); // the cards still to learn, the first is shown
  const [turned, setTurned] = useState(false);
  const card = cards[queue[0]];
  const known = cards.length - queue.length;

  function next(knowsIt: boolean) {
    setTurned(false);
    setQueue(([first, ...rest]) => (knowsIt ? rest : [...rest, first]));
  }

  if (!card) {
    return (
      <div className="space-y-4" role="status">
        <p className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Check className="size-5 text-ok" />
          You know all {cards.length} cards.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setQueue(all)}>
          <RotateCcw className="size-3.5" />
          Start over
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-ink-2" role="status">
          {known} of {cards.length} known
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-hover" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${(known / cards.length) * 100}%` }}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setTurned((value) => !value)}
        className="flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface p-6 text-center shadow-card transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span
          aria-live="polite"
          className={`text-pretty text-ink [overflow-wrap:anywhere] ${turned ? "text-base leading-7" : "text-xl font-semibold"}`}
        >
          {turned ? card.back : card.front}
        </span>
        <span className="text-xs text-ink-3">
          {turned ? "Click to see the question" : "Click to see the answer"}
        </span>
      </button>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!turned} onClick={() => next(false)}>
          Still learning
        </Button>
        <Button disabled={!turned} onClick={() => next(true)}>
          I know it
        </Button>
      </div>
    </div>
  );
}
