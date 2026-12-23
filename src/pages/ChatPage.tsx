import { CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import ChatModeSwitch from "../components/agent/ChatModeSwitch";
import ChatInput from "../components/chat/ChatInput";
import ChatWindow from "../components/chat/ChatWindow";
import DocumentScopePicker from "../components/chat/DocumentScopePicker";
import SourceViewer from "../components/chat/SourceViewer";
import Button from "../components/ui/Button";
import { usePreferences } from "../context/PreferencesContext";
import { isSearchable } from "../lib/documents";
import { api } from "../services/api";
import type { SourceReference } from "../types/chat";
import type { LayoutContext } from "../types/layout";

interface ViewerState {
  sources: SourceReference[];
  position: number;
}

export default function ChatPage() {
  const { documents, chat, openUploadDialog } =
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
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <ChatWindow
          messages={chat.messages}
          isLoading={chat.isLoading}
          canRegenerate={!chat.isLoading && !chat.atLimit}
          live={chat.live}
          isLoadingConversation={chat.isLoadingConversation}
          hasDocuments={hasDocuments}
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
          isGeneral ? "General chat does not use your documents." : undefined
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

      {viewer && (
        <SourceViewer
          sources={viewer.sources}
          position={viewer.position}
          onChangePosition={(position) => setViewer({ ...viewer, position })}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}
