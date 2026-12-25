import { CircleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";

import ChatModeSwitch from "../components/agent/ChatModeSwitch";
import ChatInput from "../components/chat/ChatInput";
import ChatWindow from "../components/chat/ChatWindow";
import DocumentScopePicker from "../components/chat/DocumentScopePicker";
import SourceViewer from "../components/chat/SourceViewer";
import Button from "../components/ui/Button";
import { usePreferences } from "../context/PreferencesContext";
import { useRequestsLeft } from "../hooks/useUsage";
import { isSearchable } from "../lib/documents";
import { api } from "../services/api";
import type { SourceReference } from "../types/chat";
import type { LayoutContext } from "../types/layout";

interface ViewerState {
  sources: SourceReference[];
  position: number;
}

export default function ChatPage() {
  const { documents, chat, history, openUploadDialog } =
    useOutletContext<LayoutContext>();
  const { preferences, setPreference } = usePreferences();
  const mode = preferences.chatMode;
  const isGeneral = mode === "general";
  const navigate = useNavigate();

  const [draft, setDraft] = useState("");
  const [scopeIds, setScopeIds] = useState<string[]>([]);
  const [viewer, setViewer] = useState<ViewerState | null>(null);

  const searchableDocs = documents.documents.filter(isSearchable);
  const isIndexing = documents.documents.some(
    (doc) => doc.status === "processing",
  );
  const hasDocuments = searchableDocs.length > 0;
  // Ignore selected documents that have since been deleted.
  const activeScope = scopeIds.filter((id) =>
    searchableDocs.some((doc) => doc.id === id),
  );

  // The question whose answer has the open sources.
  const answerIndex = viewer
    ? chat.messages.findIndex(
        (item) => item.sources === viewer.sources || item.retrieved === viewer.sources,
      )
    : -1;
  const viewedQuestion =
    chat.messages[answerIndex]?.search_query ?? chat.messages[answerIndex - 1]?.content ?? "";
  const viewedDocument = viewer?.sources[viewer.position]?.document_id;

  // "/?doc=...": ask about that document. The address is only used once.
  const [params, setParams] = useSearchParams();
  const wantedDocument = params.get("doc");
  useEffect(() => {
    if (!wantedDocument) return;
    setPreference("chatMode", "documents");
    setScopeIds([wantedDocument]);
    setParams({}, { replace: true });
  }, [wantedDocument, setPreference, setParams]);

  const { conversationId } = chat;
  const suggest = useCallback(
    async (messageId: string) =>
      conversationId ? api.suggestQuestions(conversationId, messageId) : [],
    [conversationId],
  );
  const requests = useRequestsLeft(chat.isLoading);

  // Close the source viewer when another conversation is opened.
  useEffect(() => {
    setViewer(null);
  }, [chat.threadKey]);

  let disabledReason: string | undefined;
  if (!isGeneral && !hasDocuments) {
    disabledReason = isIndexing
      ? "Your documents are still being indexed. Chat unlocks when one is ready."
      : "Upload a document to start asking questions.";
  }

  if (!disabledReason && chat.atLimit) {
    disabledReason = "Other chats are still answering. Wait for one to finish.";
  }

  function handleSubmit() {
    const question = draft.trim();
    if (!question || chat.isLoading || disabledReason) return;
    setDraft("");
    void chat.sendMessage(question, { documentIds: activeScope, mode });
  }

  if (chat.loadError) {
    return (
      <div className="flex h-full items-center justify-center px-4">
        <div className="max-w-md animate-fade-in rounded-xl border border-line bg-surface p-6 text-center shadow-card">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-danger-soft text-danger">
            <CircleAlert className="size-5" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-ink">
            This conversation can't be opened
          </h2>
          <p className="mt-1 text-sm text-ink-2">{chat.loadError}</p>
          <Button
            className="mt-4"
            onClick={() => {
              chat.reset();
              navigate("/");
            }}
          >
            Start a new chat
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1">
          <ChatWindow
            messages={chat.messages}
            isLoading={chat.isLoading}
            canRegenerate={!chat.isLoading && !chat.atLimit}
            live={chat.live}
            isLoadingConversation={chat.isLoadingConversation}
            hasDocuments={hasDocuments}
            recentChats={history.conversations}
            mode={mode}
            onChangeMode={(value) => setPreference("chatMode", value)}
            onSelectQuestion={setDraft}
            onUpload={openUploadDialog}
            onRegenerate={() =>
              void chat.regenerate({ documentIds: activeScope, mode })
            }
            onRate={chat.rateAnswer}
            onDownload={async (messageId, format) => {
              if (chat.conversationId)
                await api.downloadAnswer(chat.conversationId, messageId, format);
            }}
            onContinue={() => void chat.continueAnswer()}
            onOpenSource={(sources, position) => setViewer({ sources, position })}
            onSuggest={suggest}
            onAsk={(question) => {
              if (!chat.isLoading && !disabledReason)
                void chat.sendMessage(question, { documentIds: activeScope, mode });
            }}
          />
        </div>
        <ChatInput
          value={draft}
          onChange={setDraft}
          onSubmit={handleSubmit}
          disabled={
            chat.isLoading ||
            chat.isLoadingConversation ||
            disabledReason !== undefined
          }
          disabledReason={disabledReason}
          enterToSend={preferences.enterToSend}
          isAnswering={chat.isLoading}
          onStop={chat.stop}
          isStopping={chat.isStopping}
          placeholder={isGeneral ? "Ask anything..." : undefined}
          hint={
            requests ? `${requests.left} of ${requests.limit} daily requests left.` : isGeneral ? "General chat does not use your documents." : undefined
          }
          footerStart={
            <div className="flex min-w-0 items-center gap-2">
              <ChatModeSwitch
                mode={mode}
                onChange={(value) => setPreference("chatMode", value)}
                disabled={chat.isLoading}
              />
              {!isGeneral && (
                <DocumentScopePicker
                  documents={searchableDocs}
                  selectedIds={activeScope}
                  onChange={setScopeIds}
                />
              )}
            </div>
          }
        />

      </div>

      {viewer && (
        <SourceViewer
          question={viewedQuestion}
          onAskDocument={
            searchableDocs.length > 1 && searchableDocs.some((doc) => doc.id === viewedDocument)
              ? (id) => {
                  setPreference("chatMode", "documents");
                  setScopeIds([id]);
                }
              : undefined
          }
          sources={viewer.sources}
          position={viewer.position}
          onChangePosition={(position) => setViewer({ ...viewer, position })}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}
