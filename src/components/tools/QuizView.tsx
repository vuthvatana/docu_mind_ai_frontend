import { Check, X } from "lucide-react";
import { useState } from "react";

import type { QuizQuestion } from "../../types/tools";
import Button from "../ui/Button";

/** An interactive quiz: choose an answer to see at once whether it is right, and why. */
export default function QuizView({ questions }: { questions: QuizQuestion[] }) {
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const answered = Object.keys(chosen).length;
  const right = questions.filter((question, index) => chosen[index] === question.answer).length;

  return (
    <div className="space-y-8">
      <ol className="space-y-8">
        {questions.map((question, index) => {
          const choice = chosen[index];
          const done = choice !== undefined;
          return (
            <li key={index}>
              <p className="font-semibold text-ink">
                {index + 1}. {question.question}
              </p>
              <div className="mt-3 space-y-2">
                {question.options.map((option, position) => {
                  const isRight = position === question.answer;
                  const isWrongChoice = choice === position && !isRight;
                  return (
                    <button
                      key={position}
                      type="button"
                      disabled={done}
                      onClick={() => setChosen((current) => ({ ...current, [index]: position }))}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        done && isRight
                          ? "border-ok font-medium text-ok"
                          : isWrongChoice
                            ? "border-danger text-danger"
                            : `border-line text-ink-2 ${done ? "" : "hover:border-primary hover:text-ink"}`
                      }`}
                    >
                      {option}
                      {done && isRight && <Check className="size-4 shrink-0" aria-label="Right answer" />}
                      {isWrongChoice && <X className="size-4 shrink-0" aria-label="Your wrong answer" />}
                    </button>
                  );
                })}
              </div>
              {done && (
                <p role="status" className="mt-2.5 text-sm leading-6 text-ink-2">
                  <strong className="text-ink">{choice === question.answer ? "Right." : "Not quite."}</strong>{" "}
                  {question.explanation}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm font-medium text-ink" role="status">
          {answered === questions.length
            ? `Your score: ${right} of ${questions.length}`
            : `${answered} of ${questions.length} answered`}
        </p>
        {answered > 0 && (
          <Button variant="secondary" size="sm" onClick={() => setChosen({})}>
            Start over
          </Button>
        )}
      </div>
    </div>
  );
}
