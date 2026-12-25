import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";

import { useChat } from "../../hooks/useChat";
import { useDocuments } from "../../hooks/useDocuments";
import { useHealth } from "../../hooks/useHealth";
import { useHistory } from "../../hooks/useHistory";
import type { LayoutContext } from "../../types/layout";
import UploadDialog from "../documents/UploadDialog";
import Banner from "../ui/Banner";
import Header from "./Header";
import QuickSearch from "./QuickSearch";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      if (event.shiftKey || event.altKey) return;
      event.preventDefault(); // some browsers go to the address bar
      setSearchOpen((open) => !open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const health = useHealth();
  const documents = useDocuments();
  const history = useHistory();
  // The conversation lives here so it survives switching to Settings and back.
  const chat = useChat({
    onConversationCreated: (id) => {
      // Not from Settings or Tools: an answer must not take the user away from there.
      if (pathRef.current === "/") navigate(`/c/${id}`, { replace: true });
    },
    onSaved: history.refresh,
  });

  // Open the conversation named in the URL (/c/:conversationId).
  const routeMatch = useMatch("/c/:conversationId");
  const routeConversationId = routeMatch?.params.conversationId ?? null;
  const { openConversation } = chat;
  useEffect(() => {
    if (routeConversationId) void openConversation(routeConversationId);
  }, [routeConversationId, openConversation]);

  const { conversationId, forgetConversations } = chat;
  const deleteConversation = useCallback(
    async (id: string) => {
      await history.remove(id);
      forgetConversations(id);
      if (conversationId === id) navigate("/");
    },
    [history, conversationId, forgetConversations, navigate],
  );

  const clearHistory = useCallback(async () => {
    await history.clear();
    forgetConversations();
  }, [history, forgetConversations]);

  const context: LayoutContext = {
    health,
    documents,
    chat,
    history,
    openUploadDialog: () => setUploadOpen(true),
    clearHistory,
  };

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        documents={documents}
        history={history}
        activeConversationId={chat.conversationId}
        threads={chat.threads}
        activeThreadKey={chat.threadKey}
        onOpenThread={chat.openThread}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenUpload={() => setUploadOpen(true)}
        onNewChat={chat.reset}
        onDeleteConversation={deleteConversation}
      />
      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        documents={documents}
      />
      {searchOpen && (
        <QuickSearch
          onClose={() => setSearchOpen(false)}
          conversations={history.conversations}
          documents={documents.documents}
          onNewChat={chat.reset}
          onUpload={() => setUploadOpen(true)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          health={health}
          conversationTitle={
            history.conversations.find((item) => item.id === chat.conversationId)?.title
          }
          onOpenMobileMenu={() => setMobileOpen(true)}
          onSearch={() => setSearchOpen(true)}
        />
        {health.status === "offline" && (
          <Banner tone="danger">
            The backend is not responding. Make sure the FastAPI server is running on port 8000.
          </Banner>
        )}
        {health.status === "online" && health.data && !health.data.gemini_configured && (
          <Banner tone="warning">
            The Gemini API key is missing. Add <code>GEMINI_API_KEY</code> to{" "}
            <code>backend/.env</code> and restart the backend to upload documents and chat.
          </Banner>
        )}
        <main className="min-h-0 flex-1">
          {/* Pages other than the chat are loaded when they are first opened. */}
          <Suspense
            fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-sm text-ink-3 lg:px-6">Loading...</p>}
          >
            <Outlet context={context} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
