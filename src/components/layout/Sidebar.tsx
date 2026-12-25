import {
  BookOpenCheck,
  LayoutDashboard,
  LogOut,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Upload,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import type { HistoryState, ThreadSummary } from "../../types/chat";
import type { DocumentsState } from "../../types/document";
import { toolLink } from "../../lib/tools";
import DocumentList from "../documents/DocumentList";
import Logo from "../ui/Logo";
import ChatHistoryList from "./ChatHistoryList";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  documents: DocumentsState;
  history: HistoryState;
  /** The conversation that is currently open, if any. */
  activeConversationId: string | null;
  /** The open chat and the ones answering in the background. */
  threads: ThreadSummary[];
  activeThreadKey: string;
  onOpenThread: (key: string) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onOpenUpload: () => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => Promise<void>;
}

type Tab = "chats" | "documents";
const TABS: { value: Tab; label: string }[] = [
  { value: "chats", label: "Chats" },
  { value: "documents", label: "Documents" },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  documents,
  history,
  activeConversationId,
  threads,
  activeThreadKey,
  onOpenThread,
  onToggleCollapse,
  onCloseMobile,
  onOpenUpload,
  onNewChat,
  onDeleteConversation,
}: SidebarProps) {
  const { enabled: hasAccounts, username, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("chats");
  const failed = documents.documents.some((doc) => doc.status === "failed" && !doc.shared);
  // Labels are hidden only on desktop when the sidebar is collapsed.
  const hideWhenCollapsed = collapsed ? "lg:hidden" : "";
  const homeLink = activeConversationId ? `/c/${activeConversationId}` : "/";

  return (
    <>
      {/* Dark backdrop behind the drawer on small screens */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-scrim lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-sunken transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-pop" : "-translate-x-full"
        } ${collapsed ? "lg:w-16" : "lg:w-72"}`}
      >
        {/* Logo + collapse */}
        <div
          className={`flex h-14 shrink-0 items-center justify-between px-3 ${
            collapsed ? "lg:justify-center" : ""
          }`}
        >
          <Link to={homeLink} className="flex items-center gap-2.5" onClick={onCloseMobile}>
            <Logo />
            <span className={`text-base font-bold tracking-tight text-ink ${hideWhenCollapsed}`}>
              DocuMind AI
            </span>
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={`hidden size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover lg:flex ${
              collapsed ? "lg:hidden" : ""
            }`}
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="size-5" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover lg:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Expand button (only visible when collapsed on desktop) */}
        {collapsed && (
          <div className="hidden justify-center pb-2 lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="size-5" />
            </button>
          </div>
        )}

        {/* New chat */}
        <div className="px-3 pb-3">
          <Link
            to="/"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className={`flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover ${
              collapsed ? "lg:px-0" : ""
            }`}
            title="New chat"
          >
            <MessageSquarePlus className="size-4.5" />
            <span className={hideWhenCollapsed}>New chat</span>
          </Link>
        </div>

        {/* Chats and documents each get the whole height, so a long list hides nothing. */}
        <div className={`px-3 pb-3 ${hideWhenCollapsed}`}>
          <div role="tablist" aria-label="Sidebar lists" className="flex rounded-lg bg-hover p-0.5">
            {TABS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                id={`tab-${value}`}
                aria-controls={`panel-${value}`}
                aria-selected={tab === value}
                tabIndex={tab === value ? 0 : -1}
                onClick={() => setTab(value)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  const other = value === "chats" ? "documents" : "chats";
                  setTab(other);
                  document.getElementById(`tab-${other}`)?.focus();
                }}
                className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors ${
                  tab === value ? "bg-surface text-ink shadow-card" : "text-ink-2 hover:text-ink"
                }`}
              >
                {label}
                {value === "documents" && failed && (
                  <span
                    role="img"
                    aria-label="A document failed"
                    title="A document failed"
                    className="size-2 rounded-full bg-danger"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Both stay in the page, so that a search or an open folder is kept. */}
        <div className={`min-h-0 flex-1 overflow-y-auto px-2 pb-3 ${hideWhenCollapsed}`}>
          <section id="panel-chats" role="tabpanel" aria-labelledby="tab-chats" hidden={tab !== "chats"}>
            <ChatHistoryList
              history={history}
              activeId={activeConversationId}
              threads={threads}
              activeThreadKey={activeThreadKey}
              onOpenThread={onOpenThread}
              onOpen={onCloseMobile}
              onDelete={onDeleteConversation}
            />
          </section>

          <section
            id="panel-documents"
            role="tabpanel"
            aria-labelledby="tab-documents"
            hidden={tab !== "documents"}
          >
            <DocumentList
              documents={documents.documents}
              loading={documents.loading}
              error={documents.error}
              onDelete={documents.remove}
              onMove={documents.moveToFolder}
              onRenameFolder={documents.renameFolder}
              onRemoveFolder={documents.removeFolder}
              onAsk={(id) => {
                onNewChat();
                onCloseMobile();
                navigate(`/?doc=${encodeURIComponent(id)}`);
              }}
              onOpenTool={(tool, id) => {
                onCloseMobile();
                navigate(toolLink(tool, id));
              }}
            />
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenUpload();
              }}
              className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong text-sm font-medium text-ink-2 transition-colors hover:border-primary hover:text-primary"
            >
              <Upload className="size-4" />
              Upload document
            </button>
          </section>
        </div>

        {/* Spacer so Settings stays at the bottom when sections are hidden */}
        {collapsed && <div className="hidden flex-1 lg:block" />}

        {/* Settings navigation */}
        <nav aria-label="Pages" className="border-t border-line p-2">
          {[
            { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
            { to: "/tools", label: "Document tools", icon: BookOpenCheck },
            { to: "/settings", label: "Settings", icon: Settings },
          ].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onCloseMobile}
              title={label}
              className={({ isActive }) =>
                `flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  isActive ? "bg-hover text-ink" : "text-ink-2 hover:bg-hover"
                } ${collapsed ? "lg:justify-center lg:px-0" : ""}`
              }
            >
              <Icon className="size-4.5" />
              <span className={hideWhenCollapsed}>{label}</span>
            </NavLink>
          ))}
          {hasAccounts && (
            <div
              className={`mt-1 flex items-center justify-between gap-2 border-t border-line pt-2 pl-3 ${
                collapsed ? "lg:justify-center lg:pl-0" : ""
              }`}
            >
              <span className={`truncate text-sm text-ink-2 ${hideWhenCollapsed}`} title={username}>
                {username}
              </span>
              <button
                type="button"
                onClick={() => void signOut().catch(() => undefined)}
                aria-label="Sign out"
                title="Sign out"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-hover hover:text-ink"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}
