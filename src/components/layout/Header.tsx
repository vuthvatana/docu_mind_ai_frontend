import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";

import type { HealthState } from "../../types/health";

interface HeaderProps {
  health: HealthState;
  /** Title of the open conversation, if any. */
  conversationTitle?: string;
  onOpenMobileMenu: () => void;
}

const STATUS_STYLES = {
  online: { dot: "bg-ok", text: "Backend online" },
  offline: { dot: "bg-danger-soft0", text: "Backend offline" },
  checking: { dot: "bg-warn animate-pulse", text: "Checking backend" },
} as const;

export default function Header({ health, conversationTitle, onOpenMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const title = pathname.startsWith("/settings")
    ? "Settings"
    : pathname.startsWith("/tools")
      ? "Document tools"
      : pathname.startsWith("/dashboard")
        ? "Dashboard"
        : (conversationTitle ?? "New chat");
  const badge = STATUS_STYLES[health.status];

  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl shrink-0 items-center justify-between gap-4 px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-hover lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        <h1 className="truncate text-sm font-medium text-ink-2">{title}</h1>
      </div>

      <div
        className="flex items-center shrink-0 gap-2 text-xs text-ink-3"
        role="status"
      >
        <span className={`size-2 rounded-full ${badge.dot}`} />
        {badge.text}
      </div>
    </header>
  );
}
