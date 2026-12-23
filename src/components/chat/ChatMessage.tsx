import {
  Check,
  CircleAlert,
  Copy,
  Play,
  RefreshCw,
  SearchX,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import type { Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import { usePreferences } from "../../context/PreferencesContext";
import { useReadAloud } from "../../hooks/useReadAloud";
import { linkCitations } from "../../lib/citations";
import { copyToClipboard } from "../../lib/format";
import { getErrorMessage } from "../../services/api";
import type {
  ChatMessage as ChatMessageType,
  ExportFormat,
  Feedback,
  SourceReference,
} from "../../types/chat";
import BackupNotice from "../agent/BackupNotice";
import GeneralAnswerNotice from "../agent/GeneralAnswerNotice";
import RewrittenQuestion from "../agent/RewrittenQuestion";
import WebAnswerNotice from "../agent/WebAnswerNotice";
import WebCitation from "../agent/WebCitation";
import WebSourceList from "../agent/WebSourceList";
import CodeBlock from "../ui/CodeBlock";
import DownloadMenu, { FileButton } from "./DownloadMenu";
import SourceCitation from "./SourceCitation";
import SuggestedQuestions from "./SuggestedQuestions";

interface ChatMessageProps {
  message: ChatMessageType;
  /** Only the last answer can be regenerated. */
  isLast: boolean;
  /** false while a request is running. */
  canRegenerate: boolean;
  onRegenerate: () => void;
  /** Rate the answer; null takes the rating back. */
  onRate: (messageId: string, feedback: Feedback | null) => Promise<void>;
  /** Save the answer as a file. */
  onDownload: (messageId: string, format: ExportFormat) => Promise<void>;
  /** Continue a stopped answer from where it stopped. */
  onContinue?: () => void;
  onOpenSource: (sources: SourceReference[], position: number) => void;
  /** Questions to ask after this answer. */
  onSuggest: (messageId: string) => Promise<string[]>;
  /** Ask a question right away. */
  onAsk: (question: string) => void;
}

const CITATION_CHIP =
  "mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-sm bg-mark px-1 align-baseline text-xs font-bold text-on-mark transition-colors hover:bg-mark-hover";

function ActionButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink-3 transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}

const RATINGS: { value: Feedback; label: string; icon: LucideIcon }[] = [
  { value: "up", label: "Good answer", icon: ThumbsUp },
  { value: "down", label: "Bad answer", icon: ThumbsDown },
];

/** Thumbs up and down. Clicking the chosen one again takes the rating back. */
function RatingButtons({
  feedback,
  onRate,
}: {
  feedback: Feedback | null;
  onRate: (feedback: Feedback | null) => void;
}) {
  return RATINGS.map(({ value, label, icon: Icon }) => {
    const chosen = feedback === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => onRate(chosen ? null : value)}
        aria-label={label}
        aria-pressed={chosen}
        title={label}
        className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-hover hover:text-ink ${
          chosen ? "text-primary" : "text-ink-3"
        }`}
      >
        <Icon className={`size-3.5 ${chosen ? "fill-current" : ""}`} />
      </button>
    );
  });
}

function UserMessage({ message }: { message: ChatMessageType }) {
  return (
    <p
      className={`max-w-3xl animate-fade-in whitespace-pre-wrap text-ink [overflow-wrap:anywhere] [&:not(:first-child)]:mt-12 ${
        message.content.length > 160
          ? "text-base leading-7 font-semibold"
          : "text-xl leading-8 font-bold tracking-tight text-pretty"
      }`}
    >
      {message.content}
    </p>
  );
}

function AssistantMessage({
  message,
  isLast,
  canRegenerate,
  onRegenerate,
  onRate,
  onDownload,
  onContinue,
  onOpenSource,
  onSuggest,
  onAsk,
}: ChatMessageProps) {
  const { preferences } = usePreferences();
  const readAloud = useReadAloud(message.id);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const isNotFound = !message.isError && !message.answered;
  const isWeb = message.origin === "web";

  const markdown = useMemo(() => {
    // In a web answer, [1] means a web page, not a passage.
    const citable = isWeb ? message.web_sources : message.retrieved;
    const known = new Set(citable.map((source) => source.index));
    return linkCitations(message.content, known);
  }, [message.content, message.retrieved, message.web_sources, isWeb]);

  const components = useMemo<Components>(
    () => ({
      a: ({ node: _node, href, children, ...props }) => {
        if (href?.startsWith("cite:")) {
          const number = Number(href.slice("cite:".length));
          if (isWeb) {
            return (
              <WebCitation
                number={number}
                sources={message.web_sources}
                className={CITATION_CHIP}
              >
                {children}
              </WebCitation>
            );
          }
          const inSources = message.sources.findIndex(
            (source) => source.index === number,
          );
          const list = inSources >= 0 ? message.sources : message.retrieved;
          const position =
            inSources >= 0
              ? inSources
              : list.findIndex((s) => s.index === number);
          return (
            <button
              type="button"
              onClick={() => onOpenSource(list, Math.max(position, 0))}
              aria-label={`Open source ${number}`}
              className={CITATION_CHIP}
            >
              {children}
            </button>
          );
        }
        return (
          <a href={href} {...props} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      },
      pre: CodeBlock,
      table: ({ node: _node, ...props }) => (
        <div className="overflow-x-auto">
          <table {...props} />
        </div>
      ),
    }),
    [
      message.sources,
      message.retrieved,
      message.web_sources,
      isWeb,
      onOpenSource,
    ],
  );

  async function handleRate(feedback: Feedback | null) {
    setActionError(null);
    try {
      await onRate(message.id, feedback);
    } catch (error) {
      setActionError(`Your rating was not saved. ${getErrorMessage(error)}`);
    }
  }

  async function handleDownload(format: ExportFormat) {
    setActionError(null);
    try {
      await onDownload(message.id, format);
    } catch (error) {
      setActionError(`The file was not made. ${getErrorMessage(error)}`);
    }
  }

  async function handleCopy() {
    if (await copyToClipboard(message.content)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    // With enough room, sources sit in the margin next to the answer; otherwise below it.
    <div className="grid animate-fade-in gap-x-10 gap-y-5 @4xl:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 max-w-2xl space-y-3">
        <RewrittenQuestion
          question={message.question}
          query={message.search_query}
        />
        {isWeb && (
          <WebAnswerNotice hasSources={message.web_sources.length > 0} />
        )}
        {message.origin === "general" &&
          !message.isError &&
          !message.file?.message_id && (
          <GeneralAnswerNotice />
        )}
        {message.backup && <BackupNotice />}
        {message.isError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg bg-danger-soft px-4 py-3 text-sm leading-6 text-danger"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{message.content}</span>
          </div>
        ) : isNotFound ? (
          <div className="flex items-start gap-2.5 rounded-lg bg-warn-soft px-4 py-3 text-sm leading-6 text-warn">
            <SearchX className="mt-0.5 size-4 shrink-0" />
            <span>{message.content}</span>
          </div>
        ) : (
          <div className="markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={components}
              urlTransform={(url) =>
                url.startsWith("cite:") ? url : defaultUrlTransform(url)
              }
            >
              {markdown}
            </ReactMarkdown>
          </div>
        )}

        {message.stopped && (
          <p className="flex items-center gap-1.5 text-sm text-ink-3">
            <Square className="size-3 fill-current" />
            {message.content
              ? "Stopped."
              : "Stopped before an answer was written."}
          </p>
        )}

        {/* Nothing was cited, so do not present these passages as sources. */}
        {!message.isError &&
          message.sources.length === 0 &&
          message.retrieved.length > 0 && (
            <CheckedPassages
              passages={message.retrieved}
              onOpenSource={onOpenSource}
            />
          )}

        {message.file && (
          <FileButton
            format={message.file.format}
            onDownload={handleDownload}
          />
        )}

        <div className="-ml-2 flex flex-wrap items-center gap-0.5">
          {!message.isError && message.content && (
            <ActionButton
              icon={copied ? Check : Copy}
              label={copied ? "Copied" : "Copy"}
              onClick={() => void handleCopy()}
            />
          )}
          {!message.isError && message.content && (
            <DownloadMenu onDownload={handleDownload} />
          )}
          {!message.isError && message.content && readAloud.supported && (
            <ActionButton
              icon={readAloud.isReading ? Square : Volume2}
              label={readAloud.isReading ? "Stop reading" : "Read aloud"}
              onClick={() => readAloud.toggle(message.content)}
            />
          )}
          {!message.isError && message.content && (
            <RatingButtons
              feedback={message.feedback}
              onRate={(feedback) => void handleRate(feedback)}
            />
          )}
          {isLast && message.stopped && message.content && onContinue && (
            <ActionButton
              icon={Play}
              label="Continue"
              onClick={onContinue}
              disabled={!canRegenerate}
            />
          )}
          {isLast && (
            <ActionButton
              icon={RefreshCw}
              label={message.isError ? "Try again" : "Regenerate"}
              onClick={onRegenerate}
              disabled={!canRegenerate}
            />
          )}
        </div>
        {(actionError ?? readAloud.error) && (
          <p role="alert" className="text-sm text-danger">
            {actionError ?? readAloud.error}
          </p>
        )}
        {isLast &&
          canRegenerate &&
          preferences.suggestQuestions &&
          !message.isError &&
          message.answered &&
          !message.stopped &&
          !message.file &&
          (message.isNew || (message.suggestions?.length ?? 0) > 0) && (
            <SuggestedQuestions messageId={message.id} load={onSuggest} onAsk={onAsk} />
          )}
      </div>

      <WebSourceList sources={message.web_sources} />

      {message.sources.length > 0 && (
        <section
          aria-label="Sources"
          className="-mx-2.5 min-w-0 max-w-2xl @4xl:mx-0"
        >
          <h3 className="px-2.5 pb-1 text-sm font-semibold text-ink">
            Sources
          </h3>
          <div className="space-y-1">
            {message.sources.map((source, position) => (
              <SourceCitation
                key={`${source.document_id}-${source.index}`}
                source={source}
                onOpen={() => onOpenSource(message.sources, position)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** For replies without cited sources ("not found", or no citations): lets the user see which passages were searched. */
function CheckedPassages({
  passages,
  onOpenSource,
}: {
  passages: SourceReference[];
  onOpenSource: (sources: SourceReference[], position: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="text-sm font-medium text-primary hover:underline"
      >
        {open ? "Hide" : "Show"}{" "}
        {passages.length === 1
          ? "the passage that was"
          : `the ${passages.length} passages that were`}{" "}
        checked
      </button>
      {open && (
        <div className="space-y-1.5">
          {passages.map((source, position) => (
            <SourceCitation
              key={`${source.document_id}-${source.index}`}
              source={source}
              onOpen={() => onOpenSource(passages, position)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatMessage(props: ChatMessageProps) {
  if (props.message.role === "user")
    return <UserMessage message={props.message} />;
  return <AssistantMessage {...props} />;
}
