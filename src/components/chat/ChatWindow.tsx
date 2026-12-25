import { useEffect, useRef } from "react";

import type {
  ChatMessage as ChatMessageType,
  ConversationSummary,
  ExportFormat,
  Feedback,
  LiveAnswer,
  SourceReference,
} from "../../types/chat";
import ChatMessage from "./ChatMessage";
import LoadingMessage from "./LoadingMessage";
import type { ChatMode } from "../../types/agent";
import WelcomeScreen from "./WelcomeScreen";

interface ChatWindowProps {
  messages: ChatMessageType[];
  isLoading: boolean;
  canRegenerate: boolean;
  live: LiveAnswer;
  isLoadingConversation: boolean;
  hasDocuments: boolean;
  /** The latest chats, offered on the welcome screen. */
  recentChats: ConversationSummary[];
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  onSelectQuestion: (question: string) => void;
  onUpload: () => void;
  onRegenerate: () => void;
  onRate: (messageId: string, feedback: Feedback | null) => Promise<void>;
  onDownload: (messageId: string, format: ExportFormat) => Promise<void>;
  onContinue: () => void;
  onOpenSource: (sources: SourceReference[], position: number) => void;
  onSuggest: (messageId: string) => Promise<string[]>;
  onAsk: (question: string) => void;
}

function ConversationSkeleton() {
  return (
    <div
      className="mx-auto max-w-5xl space-y-6 px-4 py-6 lg:px-6"
      aria-busy="true"
      aria-label="Loading conversation"
    >
      <div className="h-6 w-2/5 animate-pulse rounded bg-hover" />
      <div className="max-w-2xl">
        <div className="space-y-3">
          <div className="h-3.5 w-full animate-pulse rounded bg-hover" />
          <div className="h-3.5 w-11/12 animate-pulse rounded bg-hover" />
          <div className="h-3.5 w-3/5 animate-pulse rounded bg-hover" />
        </div>
      </div>
    </div>
  );
}

/** The scrolling conversation area: welcome screen, messages, loading indicator. */
export default function ChatWindow({
  messages,
  isLoading,
  canRegenerate,
  live,
  isLoadingConversation,
  hasDocuments,
  recentChats,
  mode,
  onChangeMode,
  onSelectQuestion,
  onUpload,
  onRegenerate,
  onRate,
  onDownload,
  onContinue,
  onOpenSource,
  onSuggest,
  onAsk,
}: ChatWindowProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view. Rating an older answer must not scroll.
  const newestId = messages[messages.length - 1]?.id;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [newestId, isLoading]);

  // Follow the answer while it is written, unless the user has scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    if (
      el &&
      live.text &&
      el.scrollHeight - el.scrollTop - el.clientHeight < 160
    ) {
      el.scrollTop = el.scrollHeight;
    }
  }, [live.text]);

  if (isLoadingConversation) {
    return (
      <div className="h-full overflow-y-auto">
        <ConversationSkeleton />
      </div>
    );
  }

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="h-full overflow-y-auto">
        <WelcomeScreen
          hasDocuments={hasDocuments}
          recentChats={recentChats}
          mode={mode}
          onChangeMode={onChangeMode}
          onSelectQuestion={onSelectQuestion}
          onUpload={onUpload}
        />
      </div>
    );
  }

  return (
    <div ref={scrollRef} data-chat-scroll className="@container h-full overflow-y-auto">
      <div
        className="mx-auto max-w-5xl space-y-5 px-4 py-6 lg:px-6"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <ChatMessage
            key={message.id}
            message={message}
            isLast={index === messages.length - 1}
            canRegenerate={canRegenerate}
            onRegenerate={onRegenerate}
            onRate={onRate}
            onDownload={onDownload}
            onContinue={onContinue}
            onOpenSource={onOpenSource}
            onSuggest={onSuggest}
            onAsk={onAsk}
          />
        ))}
        {isLoading && <LoadingMessage live={live} />}
        <div ref={endRef} />
      </div>
    </div>
  );
}
