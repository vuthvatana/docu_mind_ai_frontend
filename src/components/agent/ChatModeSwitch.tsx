import { FileText, MessageCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { ChatMode } from "../../types/agent";

const MODES: {
  mode: ChatMode;
  label: string;
  icon: LucideIcon;
  hint: string;
}[] = [
  {
    mode: "documents",
    label: "Documents",
    icon: FileText,
    hint: "Answer from your documents",
  },
  {
    mode: "general",
    label: "General",
    icon: MessageCircle,
    hint: "Chat about anything, without your documents",
  },
];

interface ChatModeSwitchProps {
  mode: ChatMode;
  onChange: (mode: ChatMode) => void;
  disabled?: boolean;
}

/** Picks where answers come from: the user's documents, or general chat with the model. */
export default function ChatModeSwitch({
  mode,
  onChange,
  disabled = false,
}: ChatModeSwitchProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Chat mode"
      className="inline-flex shrink-0 rounded-lg bg-sunken p-0.5"
    >
      {MODES.map(({ mode: value, label, icon: Icon, hint }) => {
        const active = value === mode;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            title={hint}
            disabled={disabled}
            onClick={() => onChange(value)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
              active
                ? "bg-surface text-ink shadow-card"
                : "text-ink-3 hover:text-ink"
            }`}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
