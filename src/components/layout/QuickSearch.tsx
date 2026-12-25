import {
  FileText,
  LayoutDashboard,
  MessageSquare,
  MessageSquarePlus,
  Moon,
  Search,
  Settings,
  Sun,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useIsDark, usePreferences } from "../../context/PreferencesContext";
import { hasWords } from "../../lib/chats";
import { isSearchable } from "../../lib/documents";
import { TOOL_ICONS } from "../../lib/toolIcons";
import { TOOLS, toolLink } from "../../lib/tools";
import type { ConversationSummary } from "../../types/chat";
import type { DocumentInfo } from "../../types/document";

interface QuickSearchProps {
  onClose: () => void;
  conversations: ConversationSummary[];
  documents: DocumentInfo[];
  onNewChat: () => void;
  onUpload: () => void;
}

interface Item {
  id: string;
  group: "Actions" | "Chats" | "Documents";
  label: string;
  /** More words to find it by. */
  words?: string;
  icon: LucideIcon;
  run: () => void;
}

const PER_GROUP = { Actions: 10, Chats: 6, Documents: 6 };
const WITHOUT_QUERY = { Actions: 10, Chats: 4, Documents: 0 };

/** Ctrl+K: go to any chat, document or page by typing a few letters. */
export default function QuickSearch({
  onClose,
  conversations,
  documents,
  onNewChat,
  onUpload,
}: QuickSearchProps) {
  const navigate = useNavigate();
  const { setPreference } = usePreferences();
  const dark = useIsDark();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState(0);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  const go = (to: string) => () => void navigate(to);
  const items: Item[] = [
    {
      id: "new",
      group: "Actions",
      label: "New chat",
      icon: MessageSquarePlus,
      run: () => {
        onNewChat();
        void navigate("/");
      },
    },
    { id: "upload", group: "Actions", label: "Upload documents", words: "add file", icon: Upload, run: onUpload },
    ...TOOLS.map((tool) => ({
      id: `tool-${tool.value}`,
      group: "Actions" as const,
      label: tool.value === "compare" ? "Compare two documents" : tool.action,
      words: `${tool.label} tool`,
      icon: TOOL_ICONS[tool.value],
      run: go(toolLink(tool.value)),
    })),
    { id: "dashboard", group: "Actions", label: "Open dashboard", words: "statistics to do", icon: LayoutDashboard, run: go("/dashboard") },
    { id: "settings", group: "Actions", label: "Open settings", words: "preferences password account", icon: Settings, run: go("/settings") },
    {
      id: "theme",
      group: "Actions",
      label: dark ? "Use light colors" : "Use dark colors",
      words: "theme mode appearance",
      icon: dark ? Sun : Moon,
      run: () => setPreference("theme", dark ? "light" : "dark"),
    },
    ...conversations.map((chat) => ({
      id: `chat-${chat.id}`,
      group: "Chats" as const,
      label: chat.title,
      icon: MessageSquare,
      run: go(`/c/${chat.id}`),
    })),
    ...documents.filter(isSearchable).map((doc) => ({
      id: `doc-${doc.id}`,
      group: "Documents" as const,
      label: doc.filename,
      words: doc.folder ?? "",
      icon: FileText,
      run: () => {
        onNewChat();
        void navigate(`/?doc=${encodeURIComponent(doc.id)}`);
      },
    })),
  ];

  const wanted = query.trim();
  // With a query, what the user made is more likely meant than an action of the app.
  const order = wanted ? (["Chats", "Documents", "Actions"] as const) : (["Actions", "Chats", "Documents"] as const);
  const groups = order
    .map((group) => ({
      group,
      items: items
        .filter((item) => item.group === group && hasWords(`${item.label} ${item.words ?? ""}`, wanted))
        .slice(0, (wanted ? PER_GROUP : WITHOUT_QUERY)[group]),
    }))
    .filter((group) => group.items.length > 0);
  const shown = groups.flatMap((group) => group.items);
  const active = Math.min(position, shown.length - 1);

  function choose(item: Item | undefined) {
    if (!item) return;
    onClose();
    item.run();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && shown.length) {
      event.preventDefault();
      const next = (active + step + shown.length) % shown.length;
      setPosition(next);
      list.current?.querySelector(`#quick-${shown[next].id}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(shown[active]);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Quick search"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
      className="mx-auto mt-[12vh] w-[calc(100vw-2rem)] max-w-xl overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-scrim"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4.5 shrink-0 text-ink-3" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="quick-results"
          aria-activedescendant={shown[active] ? `quick-${shown[active].id}` : undefined}
          aria-label="Search chats, documents and actions"
          placeholder="Search chats, documents and actions"
          value={query}
          maxLength={200}
          onChange={(event) => {
            setQuery(event.target.value);
            setPosition(0);
          }}
          onKeyDown={onKeyDown}
          className="h-13 min-w-0 flex-1 bg-transparent text-base placeholder:text-ink-3 focus:outline-none"
        />
      </div>
      <div ref={list} id="quick-results" role="listbox" aria-label="Results" className="max-h-[55vh] overflow-y-auto p-2">
        {shown.length === 0 && (
          <p role="status" className="px-3 py-6 text-center text-sm text-ink-3">
            Nothing matches “{wanted}”. The search box above your chats also looks inside messages.
          </p>
        )}
        {groups.map(({ group, items: found }) => (
          <div key={group} role="group" aria-label={group} className="pb-1">
            <p className="px-3 pt-2 pb-1 text-xs font-medium text-ink-3">{group}</p>
            {found.map((item) => {
              const selected = item === shown[active];
              return (
                <div
                  key={item.id}
                  id={`quick-${item.id}`}
                  role="option"
                  aria-selected={selected}
                  onMouseMove={() => setPosition(shown.indexOf(item))}
                  onClick={() => choose(item)}
                  className={`flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm ${
                    selected ? "bg-hover text-ink" : "text-ink-2"
                  }`}
                >
                  <item.icon className="size-4 shrink-0 text-ink-3" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </dialog>
  );
}
