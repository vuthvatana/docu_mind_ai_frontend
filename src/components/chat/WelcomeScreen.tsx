import {
  ArrowRight,
  BookOpenCheck,
  Columns2,
  FileText,
  Globe,
  Layers,
  ListChecks,
  MessageCircle,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

import { TOOLS, toolLink } from "../../lib/tools";
import type { Tool } from "../../lib/tools";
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

const TOOL_ICONS: Record<Tool, LucideIcon> = {
  summary: FileText,
  notes: BookOpenCheck,
  flashcards: Layers,
  quiz: ListChecks,
  compare: Columns2,
};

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
        <>
          <QuickActions
            onSearchWeb={() => {
              onChangeMode("general");
              onSelectQuestion("Search the web for ");
            }}
          />
          <Suggestions
            questions={SUGGESTIONS}
            onSelectQuestion={onSelectQuestion}
          />
        </>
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

/** The document tools and web search, so they can be found without looking for them. */
function QuickActions({ onSearchWeb }: { onSearchWeb: () => void }) {
  const look =
    "flex h-11 w-full items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink shadow-card transition-colors hover:border-primary hover:text-primary";
  return (
    <ul className="mt-8 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-3">
      {TOOLS.map(({ value, action }) => {
        const Icon = TOOL_ICONS[value];
        return (
          <li key={value}>
            <Link to={toolLink(value)} className={look}>
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{value === "compare" ? "Compare files" : action}</span>
            </Link>
          </li>
        );
      })}
      <li>
        <button type="button" onClick={onSearchWeb} className={look}>
          <Globe className="size-4 shrink-0" />
          Search the web
        </button>
      </li>
    </ul>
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
