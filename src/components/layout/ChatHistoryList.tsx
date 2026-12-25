import { Pencil, Pin, PinOff, Search, Trash2, X } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { groupByAge } from "../../lib/chats";
import { formatRelative } from "../../lib/format";
import { api, getErrorMessage } from "../../services/api";
import type {
  ConversationSummary,
  HistoryState,
  ThreadSummary,
} from "../../types/chat";

interface ChatHistoryListProps {
  history: HistoryState;
  activeId: string | null;
  /** The open chat and the ones answering in the background. */
  threads: ThreadSummary[];
  activeThreadKey: string;
  onOpenThread: (key: string) => void;
  onOpen: () => void;
  onDelete: (id: string) => Promise<void>;
}

const SEARCH_DELAY_MS = 250;

/** A small button in a chat row. On desktop it shows only on hover or keyboard focus. */
const ROW_BUTTON =
  "mr-1 flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition lg:sr-only lg:group-focus-within:not-sr-only lg:group-focus-within:mr-1 lg:group-focus-within:flex lg:group-focus-within:size-7 lg:group-hover:not-sr-only lg:group-hover:mr-1 lg:group-hover:flex lg:group-hover:size-7";

/** "Answering" or "Failed", in the place where a row otherwise shows its time. */
function StatusLabel({ status }: { status: ThreadSummary["status"] }) {
  if (status === "answering")
    return (
      <span className="shrink-0 animate-pulse text-xs font-medium text-primary">
        Answering...
      </span>
    );
  if (status === "failed")
    return <span className="shrink-0 text-xs text-danger">Failed</span>;
  return null;
}

function GroupLabel({ children }: { children: string }) {
  return <li className="px-3 pt-3 pb-1 text-xs font-medium text-ink-3 first:pt-1">{children}</li>;
}

/** A new chat that is not in the saved history yet. */
function ThreadRow({
  thread,
  active,
  onOpen,
}: {
  thread: ThreadSummary;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <li className={`rounded-lg ${active ? "bg-hover" : "hover:bg-hover"}`}>
      <Link
        to={thread.conversationId ? `/c/${thread.conversationId}` : "/"}
        onClick={onOpen}
        aria-current={active ? "page" : undefined}
        className="flex items-baseline gap-2 px-3 py-2"
      >
        <span
          className={`min-w-0 flex-1 truncate text-sm ${
            active ? "font-semibold text-ink" : "text-ink-2"
          }`}
          title={thread.title}
        >
          {thread.title}
        </span>
        <StatusLabel status={thread.status} />
      </Link>
    </li>
  );
}

function ConversationRow({
  conversation,
  status,
  active,
  onOpen,
  onRename,
  onSetPinned,
  onDelete,
}: {
  conversation: ConversationSummary;
  status: ThreadSummary["status"];
  active: boolean;
  onOpen: () => void;
  onRename: (id: string, title: string) => Promise<void>;
  onSetPinned: (id: string, pinned: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  /** The name being typed, or null when the chat is not being renamed. */
  const [newTitle, setNewTitle] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    setDeleting(true);
    setError(null);
    try {
      await onDelete(conversation.id);
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(false);
      setConfirming(false);
    }
  }

  async function saveTitle(event: FormEvent) {
    event.preventDefault();
    const title = newTitle?.trim();
    if (!title || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (title !== conversation.title) await onRename(conversation.id, title);
      setNewTitle(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function togglePin() {
    setError(null);
    try {
      await onSetPinned(conversation.id, !conversation.pinned);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function cancelRename() {
    setNewTitle(null);
    setError(null);
  }

  if (newTitle !== null) {
    return (
      <li className="rounded-lg bg-hover p-2">
        <form onSubmit={(event) => void saveTitle(event)}>
          <input
            autoFocus
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            onFocus={(event) => event.target.select()}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancelRename();
            }}
            maxLength={100}
            aria-label="Chat name"
            className="h-8 w-full rounded-md border border-line-strong bg-surface px-2 text-sm text-ink focus:border-primary focus:outline-none"
          />
          {error && (
            <p role="alert" className="pt-1 text-xs leading-5 text-danger">
              {error}
            </p>
          )}
          <div className="mt-1.5 flex justify-end gap-1">
            <button
              type="button"
              onClick={cancelRename}
              className="rounded px-2 py-1 text-xs font-medium text-ink-2 hover:bg-sunken"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !newTitle.trim()}
              className="rounded bg-primary px-2 py-1 text-xs font-medium text-on-primary hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`group rounded-lg ${active ? "bg-hover" : "hover:bg-hover"}`}>
      <div className="flex items-center">
        <Link
          to={`/c/${conversation.id}`}
          onClick={onOpen}
          aria-current={active ? "page" : undefined}
          className="flex min-w-0 flex-1 items-baseline gap-2 px-3 py-2"
        >
          {conversation.pinned && (
            <Pin
              aria-label="Pinned"
              className="size-3 shrink-0 self-center fill-current text-ink-3"
            />
          )}
          <span
            className={`min-w-0 flex-1 truncate text-sm ${
              active ? "font-semibold text-ink" : "text-ink-2"
            }`}
            title={conversation.title}
          >
            {conversation.title}
          </span>
          <span className="shrink-0 text-xs text-ink-3 lg:group-focus-within:hidden lg:group-hover:hidden">
            {status === "saved" ? (
              formatRelative(conversation.updated_at)
            ) : (
              <StatusLabel status={status} />
            )}
          </span>
        </Link>
        {!confirming && (
          <button
            type="button"
            onClick={() => void togglePin()}
            aria-label={`${conversation.pinned ? "Unpin" : "Pin"} conversation ${conversation.title}`}
            title={conversation.pinned ? "Unpin" : "Pin"}
            className={`${ROW_BUTTON} hover:bg-sunken hover:text-ink`}
          >
            {conversation.pinned ? (
              <PinOff className="size-4" />
            ) : (
              <Pin className="size-4" />
            )}
          </button>
        )}
        {!confirming && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNewTitle(conversation.title);
            }}
            aria-label={`Rename conversation ${conversation.title}`}
            title="Rename"
            className={`${ROW_BUTTON} hover:bg-sunken hover:text-ink`}
          >
            <Pencil className="size-4" />
          </button>
        )}
        {!confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={`Delete conversation ${conversation.title}`}
            className={`${ROW_BUTTON} hover:bg-danger-soft hover:text-danger`}
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      {error && <p className="px-3 pb-2 text-xs leading-5 text-danger">{error}</p>}

      {confirming && (
        <div className="mx-2 mb-2 flex items-center justify-between gap-2 rounded-md bg-danger-soft px-2.5 py-1.5">
          <span className="text-xs text-danger">Delete this chat?</span>
          <span className="flex gap-1">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="rounded px-2 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting}
              className="rounded bg-danger px-2 py-1 text-xs font-medium text-on-danger hover:bg-danger-hover disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </span>
        </div>
      )}
    </li>
  );
}

export default function ChatHistoryList({
  history,
  activeId,
  threads,
  activeThreadKey,
  onOpenThread,
  onOpen,
  onDelete,
}: ChatHistoryListProps) {
  const { conversations, loading, error } = history;
  const [search, setSearch] = useState("");
  /** The ids of the chats that were found, or null while nothing is searched. */
  const [foundIds, setFoundIds] = useState<string[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const query = search.trim();

  // Search shortly after the typing stops, and again when the chats change.
  useEffect(() => {
    setSearchError(null);
    if (!query) {
      setFoundIds(null);
      return;
    }
    let outdated = false;
    const timer = window.setTimeout(async () => {
      try {
        const found = await api.listConversations(query);
        if (!outdated) setFoundIds(found.map((item) => item.id));
      } catch (err) {
        if (!outdated) setSearchError(getErrorMessage(err));
      }
    }, SEARCH_DELAY_MS);
    return () => {
      outdated = true;
      window.clearTimeout(timer);
    };
  }, [query, conversations]);

  const unsaved = threads.filter(
    (thread) => !conversations.some((item) => item.id === thread.conversationId),
  );
  const isEmpty = conversations.length === 0 && unsaved.length === 0;

  if (error && isEmpty) {
    return (
      <p role="alert" className="px-3 py-2 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (loading && isEmpty) {
    return <p className="px-3 py-2 text-sm text-ink-3">Loading chats...</p>;
  }
  if (isEmpty) {
    return (
      <p className="px-3 py-2 text-sm text-ink-3">
        No conversations yet. Ask a question and it will be saved here.
      </p>
    );
  }

  const shown = foundIds
    ? conversations.filter((item) => foundIds.includes(item.id))
    : conversations;

  const pinned = shown.filter((item) => item.pinned);
  const others = shown.filter((item) => !item.pinned);

  const renderRow = (conversation: ConversationSummary) => (
    <ConversationRow
      key={conversation.id}
      conversation={conversation}
      status={
        threads.find((thread) => thread.conversationId === conversation.id)
          ?.status ?? "saved"
      }
      active={conversation.id === activeId}
      onOpen={onOpen}
      onRename={history.rename}
      onSetPinned={history.setPinned}
      onDelete={onDelete}
    />
  );

  return (
    <>
      <div className="relative px-1 pb-2">
        <Search className="pointer-events-none absolute top-2 left-3.5 size-4 text-ink-3" />
        <input
          type="text"
          role="searchbox"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setSearch("");
          }}
          maxLength={200}
          placeholder="Search chats"
          aria-label="Search chats"
          className="h-8 w-full rounded-lg border border-line bg-surface pr-8 pl-8 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute top-1 right-2 flex size-6 items-center justify-center rounded text-ink-3 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {searchError && (
        <p role="alert" className="px-3 pb-2 text-sm text-danger">
          {searchError}
        </p>
      )}
      {foundIds && shown.length === 0 && !searchError && (
        <p role="status" className="px-3 py-2 text-sm text-ink-3">
          No chats found.
        </p>
      )}
      <ul className="space-y-0.5">
        {pinned.length > 0 && !foundIds && <GroupLabel>Pinned</GroupLabel>}
        {pinned.map(renderRow)}
        {/* Chats that are not saved yet cannot be searched */}
        {!query && unsaved.map((thread) => (
          <ThreadRow
            key={thread.key}
            thread={thread}
            active={thread.key === activeThreadKey}
            onOpen={() => {
              onOpenThread(thread.key);
              onOpen();
            }}
          />
        ))}
        {foundIds
          ? others.map(renderRow)
          : groupByAge(others).map((group) => (
              <Fragment key={group.label}>
                <GroupLabel>{group.label}</GroupLabel>
                {group.items.map(renderRow)}
              </Fragment>
            ))}
      </ul>
    </>
  );
}
