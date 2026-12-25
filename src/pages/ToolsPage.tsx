import { CircleAlert, Copy, Download, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";

import FlashcardView from "../components/tools/FlashcardView";
import QuizView from "../components/tools/QuizView";
import Button from "../components/ui/Button";
import Markdown from "../components/ui/Markdown";
import { downloadBlob, downloadText } from "../lib/code";
import { toCsv } from "../lib/csv";
import { isSearchable } from "../lib/documents";
import { copyToClipboard } from "../lib/format";
import { TOOL_ICONS } from "../lib/toolIcons";
import { TOOLS } from "../lib/tools";
import type { Tool } from "../lib/tools";
import { api, getErrorMessage } from "../services/api";
import type { LayoutContext } from "../types/layout";
import type {
  FlashcardsResult,
  QuizResult,
  SummaryLength,
  TextResult,
  ToolLanguage,
} from "../types/tools";

type Result = {
  id: number;
  /** For the name of a downloaded file, such as "Thesis draft - Summary". */
  name: string;
} & (
  | { tool: "quiz"; value: QuizResult }
  | { tool: "flashcards"; value: FlashcardsResult }
  | { tool: "summary" | "notes" | "compare"; value: TextResult }
);

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-ink">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 block h-10 w-full max-w-80 rounded-lg border border-line-strong bg-surface px-2.5 text-sm font-normal text-ink shadow-card focus-visible:outline-2 focus-visible:outline-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Summary, study notes, flashcards, quiz and comparison of whole documents. */
export default function ToolsPage() {
  const { documents, openUploadDialog } = useOutletContext<LayoutContext>();
  const docs = documents.documents.filter(isSearchable);

  const [tool, setTool] = useState<Tool>("summary");
  const [firstChoice, setFirst] = useState("");
  const [secondChoice, setSecond] = useState("");
  const [length, setLength] = useState<SummaryLength>("short");
  const [count, setCount] = useState(5);
  const [cardCount, setCardCount] = useState(10);
  const [language, setLanguage] = useState<ToolLanguage>("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  // Links such as "/tools?tool=quiz&doc=..." choose the tool and the document.
  const [params] = useSearchParams();
  useEffect(() => {
    const wanted = TOOLS.find((item) => item.value === params.get("tool"));
    if (wanted) {
      setTool(wanted.value);
      setResult(null);
      setError(null);
    }
    const document = params.get("doc");
    if (document) setFirst(document);
  }, [params]);

  // Fall back to a document that exists, for example after the chosen one was deleted.
  const first = docs.find((doc) => doc.id === firstChoice) ?? docs[0];
  const others = docs.filter((doc) => doc.id !== first?.id);
  const second = others.find((doc) => doc.id === secondChoice) ?? others[0];
  const current = TOOLS.find((item) => item.value === tool) ?? TOOLS[0];
  const ready = first !== undefined && (tool !== "compare" || second !== undefined);
  const toOptions = (list: typeof docs) =>
    list.map((doc) => ({
      value: doc.id,
      label: doc.shared ? `${doc.filename} (shared)` : doc.filename,
    }));

  async function run() {
    if (!first) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setCopied(false);
    try {
      const id = Date.now();
      const about = (tool === "compare" && second ? [first, second] : [first])
        .map((doc) => doc.filename.replace(/\.[^.]+$/, ""))
        .join(" and ");
      const name = `${about} - ${current.label}`;
      if (tool === "quiz") {
        setResult({ tool, value: await api.makeQuiz(first.id, count, language), id, name });
      } else if (tool === "summary") {
        setResult({ tool, value: await api.summarize(first.id, length, language), id, name });
      } else if (tool === "notes") {
        setResult({ tool, value: await api.makeNotes(first.id, language), id, name });
      } else if (tool === "flashcards") {
        setResult({
          tool,
          value: await api.makeFlashcards(first.id, cardCount, language),
          id,
          name,
        });
      } else if (second) {
        setResult({ tool, value: await api.compare([first.id, second.id], language), id, name });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl animate-fade-in space-y-6 px-4 pt-4 pb-10 lg:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Document tools</h2>
          <p className="mt-1 text-sm text-ink-2">Choose what to make from your documents.</p>
        </div>

        <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" disabled={busy}>
          <legend className="sr-only">Tool</legend>
          {TOOLS.map((item) => {
            const Icon = TOOL_ICONS[item.value];
            return (
              <label
                key={item.value}
                className="cursor-pointer rounded-xl border border-line bg-surface p-3 shadow-card transition-colors hover:border-line-strong has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-primary"
              >
                <input
                  type="radio"
                  name="tool"
                  value={item.value}
                  checked={tool === item.value}
                  onChange={() => {
                    setTool(item.value);
                    setResult(null);
                    setError(null);
                  }}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Icon className="size-4.5 text-primary" />
                  {item.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-ink-2">{item.short}</span>
              </label>
            );
          })}
        </fieldset>

        {docs.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-2">
              Upload a document first. The tools work on your own files.
            </p>
            <Button onClick={openUploadDialog}>Upload a document</Button>
          </div>
        ) : (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5 shadow-card">
            <p className="text-sm text-ink-2">{current.description}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-4">
              <Select
                label={tool === "compare" ? "First document" : "Document"}
                value={first?.id ?? ""}
                onChange={setFirst}
                options={toOptions(docs)}
              />
              {tool === "compare" && second && (
                <Select
                  label="Second document"
                  value={second.id}
                  onChange={setSecond}
                  options={toOptions(others)}
                />
              )}
              {tool === "summary" && (
                <Select
                  label="Length"
                  value={length}
                  onChange={(value) => setLength(value as SummaryLength)}
                  options={[
                    { value: "short", label: "Short" },
                    { value: "detailed", label: "Detailed" },
                  ]}
                />
              )}
              {tool === "flashcards" && (
                <Select
                  label="Cards"
                  value={String(cardCount)}
                  onChange={(value) => setCardCount(Number(value))}
                  options={[5, 10, 15, 20].map((n) => ({ value: String(n), label: String(n) }))}
                />
              )}
              {tool === "quiz" && (
                <Select
                  label="Questions"
                  value={String(count)}
                  onChange={(value) => setCount(Number(value))}
                  options={[3, 5, 10, 15].map((n) => ({ value: String(n), label: String(n) }))}
                />
              )}
              <Select
                label="Language"
                value={language}
                onChange={(value) => setLanguage(value as ToolLanguage)}
                options={[
                  { value: "auto", label: "Same as the document" },
                  { value: "en", label: "English" },
                  { value: "km", label: "Khmer" },
                ]}
              />
            </div>
            {tool === "compare" && !second && (
              <p className="text-sm text-ink-2">Upload a second document to compare.</p>
            )}
            <Button onClick={() => void run()} disabled={!ready || busy}>
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {busy ? "Reading the document..." : current?.action}
            </Button>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-lg bg-danger-soft px-4 py-3 text-sm leading-6 text-danger"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        {result && (
          <section aria-label="Result" className="max-w-3xl animate-fade-in space-y-4 pt-2">
            {result.value.truncated && (
              <p className="rounded-lg bg-warn-soft px-4 py-3 text-sm text-warn">
                The text was too long, so only the first part was read.
              </p>
            )}
            {result.tool === "quiz" ? (
              <QuizView key={result.id} questions={result.value.questions} />
            ) : result.tool === "flashcards" ? (
              <>
                <FlashcardView key={result.id} cards={result.value.cards} />
                <Button
                  variant="secondary"
                  size="sm"
                  title="For Anki, Quizlet or a spreadsheet"
                  onClick={() =>
                    downloadBlob(
                      new Blob([toCsv(result.value.cards.map((card) => [card.front, card.back]))], {
                        type: "text/csv;charset=utf-8",
                      }),
                      `${result.name}.csv`,
                    )
                  }
                >
                  <Download className="size-3.5" />
                  Download cards (CSV)
                </Button>
              </>
            ) : (
              <>
                <Markdown>{result.value.content}</Markdown>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => setCopied(await copyToClipboard(result.value.content))}
                  >
                    <Copy className="size-3.5" />
                    {copied ? "Copied" : "Copy"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => downloadText(result.value.content, `${result.name}.md`)}
                  >
                    <Download className="size-3.5" />
                    Download
                  </Button>
                </div>
              </>
            )}
            <p className="text-xs text-ink-3">
              Made by AI from your document. Check important facts.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
