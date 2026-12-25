import {
  ArrowRight,
  Globe,
  MessageCircle,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { formatRelative } from "../../lib/format";
import { TOOL_ICONS } from "../../lib/toolIcons";
import { TOOLS, toolLink } from "../../lib/tools";
import type { ChatMode } from "../../types/agent";
import type { ConversationSummary } from "../../types/chat";
import Button from "../ui/Button";

const SUGGESTIONS = [
  "Summarize the main points in my documents.",
  "What are the most important conclusions?",
  "Which deadlines and dates are mentioned?",
  "Explain the main idea in simple terms.",
];

const GENERAL_SUGGESTIONS = [
  "Explain how language models work.",
  "Write a polite email asking for more time.",
  "Give me five ideas for a final-year IT project.",
  "How do a list and a tuple differ in Python?",
];

const RECENT_CHATS = 4;

interface WelcomeScreenProps {
  hasDocuments: boolean;
  recentChats: ConversationSummary[];
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  onSelectQuestion: (question: string) => void;
  onUpload: () => void;
}

export default function WelcomeScreen({
  hasDocuments,
  recentChats,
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
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
          General chat talks to the model directly. It does not read your
          documents or search the web, so check important facts. Switch to
          Documents mode to ask about your files.
        </p>
        <Lists
          questions={GENERAL_SUGGESTIONS}
          recentChats={recentChats}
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
      <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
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
          <Lists
            questions={SUGGESTIONS}
            recentChats={recentChats}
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
    "group flex h-full w-full items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left shadow-card transition-colors hover:border-primary sm:p-4";
  const content = (icon: ReactNode, title: string, text: string) => (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary sm:size-9">
        {icon}
      </span>
      <span className="min-w-0 self-center sm:self-auto">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="mt-0.5 hidden text-sm leading-5 text-ink-3 sm:block">{text}</span>
      </span>
    </>
  );
  return (
    <ul className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
      {TOOLS.map(({ value, action, short }) => {
        const Icon = TOOL_ICONS[value];
        return (
          <li key={value}>
            <Link to={toolLink(value)} className={look}>
              {content(
                <Icon className="size-4.5" />,
                value === "compare" ? "Compare files" : action,
                short,
              )}
            </Link>
          </li>
        );
      })}
      <li>
        <button type="button" onClick={onSearchWeb} className={look}>
          {content(<Globe className="size-4.5" />, "Search the web", "Answers with links to the pages")}
        </button>
      </li>
    </ul>
  );
}

const ROW =
  "group flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm text-ink-2 transition-colors hover:text-ink";

/** Questions to try, and next to them the chats to go on with. */
function Lists({
  questions,
  recentChats,
  onSelectQuestion,
}: {
  questions: string[];
  recentChats: ConversationSummary[];
  onSelectQuestion: (question: string) => void;
}) {
  // By time: the history itself starts with the pinned chats.
  const recent = [...recentChats]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, RECENT_CHATS);
  return (
    <div className={`mt-8 grid gap-x-10 gap-y-8 ${recent.length ? "md:grid-cols-2" : "max-w-2xl"}`}>
      <section>
        <h3 className="text-sm font-semibold text-ink">Try asking</h3>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {questions.map((question) => (
            <li key={question}>
              <button type="button" onClick={() => onSelectQuestion(question)} className={ROW}>
                {question}
                <ArrowRight className="size-4 shrink-0 text-ink-3 group-hover:text-primary" />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {recent.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-ink">Continue a chat</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {recent.map((chat) => (
              <li key={chat.id}>
                <Link to={`/c/${chat.id}`} className={ROW}>
                  <span className="truncate" title={chat.title}>
                    {chat.title}
                  </span>
                  <span className="shrink-0 text-xs text-ink-3">{formatRelative(chat.updated_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
