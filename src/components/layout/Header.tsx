import { Menu, Search } from "lucide-react";
import { useLocation } from "react-router-dom";

import type { HealthState } from "../../types/health";
import ThemeToggle from "../ui/ThemeToggle";

interface HeaderProps {
  health: HealthState;
  /** Title of the open conversation, if any. */
  conversationTitle?: string;
  onOpenMobileMenu: () => void;
  onSearch: () => void;
}

const STATUS_STYLES = {
  online: null, // the normal case needs no words
  offline: { dot: "bg-danger", text: "Offline" },
  checking: { dot: "bg-warn animate-pulse", text: "Connecting" },
} as const;

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);

export default function Header({ health, conversationTitle, onOpenMobileMenu, onSearch }: HeaderProps) {
  const { pathname } = useLocation();
  // The other pages have their own heading.
  const inChat = pathname === "/" || pathname.startsWith("/c/");
  const badge = STATUS_STYLES[health.status];

  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl shrink-0 items-center justify-between gap-4 px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-hover lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        {inChat && (
          <h1 className="truncate text-sm font-medium text-ink-2">{conversationTitle ?? "New chat"}</h1>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <div className="flex items-center gap-2 text-xs text-ink-2" role="status">
          {badge && (
            <span className="flex items-center gap-2 pr-2">
              <span className={`size-2 rounded-full ${badge.dot}`} />
              {badge.text}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onSearch}
          aria-label="Quick search"
          aria-keyshortcuts="Control+K Meta+K"
          className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-ink-2 hover:bg-hover hover:text-ink sm:border sm:border-line sm:bg-surface"
        >
          <Search className="size-4.5 sm:size-4" />
          <span className="hidden sm:inline">Quick search</span>
          <kbd className="hidden font-sans text-xs text-ink-3 sm:inline">{IS_MAC ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
