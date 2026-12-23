import { ArrowRight, MessageCircle, Upload } from "lucide-react";

import type { ChatMode } from "../../types/agent";
import Button from "../ui/Button";

const SUGGESTIONS = [
  "Give me a short summary of the main points in my documents.",
  "What are the most important takeaways or conclusions?",
  "Where do my documents mention deadlines, dates, or numbers?",
  "Explain the main concept discussed in my documents in simple terms.",
];

const GENERAL_SUGGESTIONS = [
  "Explain how large language models work, in simple terms.",
  "Help me write a polite email asking for a deadline extension.",
  "Give me five ideas for a final-year IT project.",
  "What is the difference between a list and a tuple in Python?",
];

interface WelcomeScreenProps {
  hasDocuments: boolean;
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  onSelectQuestion: (question: string) => void;
  onUpload: () => void;
}

export default function WelcomeScreen({
  hasDocuments,
  mode,
  onChangeMode,
  onSelectQuestion,
  onUpload,
}: WelcomeScreenProps) {
  if (mode === "general") {
    return (
      <div className="mx-auto flex min-h-full max-w-5xl animate-fade-in flex-col justify-center px-4 py-10 lg:px-6">
        <h2 className="max-w-2xl text-3xl leading-tight font-bold tracking-tight text-balance text-ink sm:text-4xl">
          Chat about anything.
        </h2>
        <p className="mt-4 max-w-xl text-base leading-7 text-ink-2">
          General chat talks to the model directly. It does not read your
          documents or search the web, so check important facts. Switch to
          Documents mode to ask about your files.
        </p>
        <Suggestions
          questions={GENERAL_SUGGESTIONS}
          onSelectQuestion={onSelectQuestion}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-full max-w-5xl animate-fade-in flex-col justify-center px-4 py-10 lg:px-6">
      <h2 className="max-w-2xl text-3xl leading-tight font-bold tracking-tight text-balance text-ink sm:text-4xl">
        Ask your documents. See{" "}
        <span className="rounded-sm bg-mark box-decoration-clone px-1.5 text-on-mark">
          where it says so
        </span>
        .
      </h2>
      <p className="mt-4 max-w-xl text-base leading-7 text-ink-2">
        Answers come from the files you upload and link to the passages they
        used. If your files don't cover a question, the web can be searched
        instead, and the answer says so.
      </p>

      {hasDocuments ? (
        <Suggestions
          questions={SUGGESTIONS}
          onSelectQuestion={onSelectQuestion}
        />
      ) : (
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={onUpload}>
            <Upload className="size-4" />
            Upload your first document
          </Button>
          <Button variant="secondary" onClick={() => onChangeMode("general")}>
            <MessageCircle className="size-4" />
            Chat without documents
          </Button>
        </div>
      )}
    </div>
  );
}

function Suggestions({
  questions,
  onSelectQuestion,
}: {
  questions: string[];
  onSelectQuestion: (question: string) => void;
}) {
  return (
    <div className="mt-10 max-w-2xl">
      <h3 className="text-sm font-semibold text-ink">Try asking</h3>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onSelectQuestion(question)}
              className="group flex w-full items-center justify-between gap-4 py-3 text-left text-base text-ink-2 transition-colors hover:text-ink"
            >
              {question}
              <ArrowRight className="size-4 shrink-0 text-ink-3 group-hover:text-primary" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
