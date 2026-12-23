import { ArrowUp, Square } from "lucide-react";
import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";

import { useVoiceInput } from "../../hooks/useVoiceInput";
import VoiceButton from "./VoiceButton";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  /** Short explanation shown as the placeholder when the input is disabled. */
  disabledReason?: string;
  /** true: Enter sends. false: Ctrl/Cmd+Enter sends and Enter adds a new line. */
  enterToSend?: boolean;
  /** Content placed at the left of the line under the input (e.g. the document picker). */
  footerStart?: ReactNode;
  /** Shown in the empty input. */
  placeholder?: string;
  /** A short note under the input, before the keyboard hint. */
  hint?: string;
  /** With `onStop`, the send button turns into a Stop button while an answer is written. */
  isAnswering?: boolean;
  onStop?: () => void;
  /** Stop was pressed and the answer has not ended yet. */
  isStopping?: boolean;
}

const MAX_HEIGHT_PX = 200;
const MAX_LENGTH = 2000;

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  disabledReason,
  enterToSend = true,
  footerStart,
  placeholder = "Ask a question about your documents...",
  hint = "Your documents are always searched first.",
  isAnswering = false,
  onStop,
  isStopping = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wasDisabled = useRef(disabled);
  const voice = useVoiceInput();
  const { listening, stop: stopListening } = voice;

  // Words that arrive late must not end up in the next question.
  useEffect(() => {
    if (disabled && listening) stopListening();
  }, [disabled, listening, stopListening]);

  // After an answer arrives (input re-enabled), put the cursor back in the box.
  useEffect(() => {
    if (wasDisabled.current && !disabled) textareaRef.current?.focus();
    wasDisabled.current = disabled;
  }, [disabled]);

  // Grow the textarea with its content, up to a maximum height.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [value]);

  const canSend = !disabled && value.trim().length > 0;

  function send() {
    stopListening();
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const wantsSend = enterToSend
      ? !event.shiftKey
      : event.ctrlKey || event.metaKey;
    if (wantsSend) {
      event.preventDefault();
      if (canSend) send();
    }
  }

  return (
    <div className="@container pt-2 pb-4">
      <div className="mx-auto max-w-5xl px-4 lg:px-6">
        <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-surface p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary-soft">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => {
              stopListening(); // typing goes on from what was heard
              onChange(event.target.value);
            }}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            rows={1}
            maxLength={MAX_LENGTH}
            placeholder={
              disabled && disabledReason ? disabledReason : placeholder
            }
            aria-label="Message"
            className="max-h-50 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-base text-ink placeholder:text-ink-3 focus:outline-none disabled:cursor-not-allowed"
          />
          <VoiceButton
            voice={voice}
            value={value}
            onChange={onChange}
            disabled={disabled}
            maxLength={MAX_LENGTH}
          />
          {isAnswering && onStop ? (
            <button
              type="button"
              onClick={onStop}
              disabled={isStopping}
              aria-label={isStopping ? "Stopping" : "Stop answering"}
              title={isStopping ? "Stopping..." : "Stop"}
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink text-surface transition-colors hover:opacity-85 disabled:cursor-wait disabled:opacity-50"
            >
              <Square className="size-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              aria-label="Send message"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-hover disabled:text-ink-3"
            >
              <ArrowUp className="size-5" />
            </button>
          )}
        </div>
        {(listening || voice.error) && (
          <p
            role={voice.error ? "alert" : "status"}
            className={`mt-2 text-sm ${voice.error ? "text-danger" : "text-ink-2"}`}
          >
            {voice.error ?? "Listening. Speak your question, then press send."}
          </p>
        )}
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="min-w-0">{footerStart}</div>
          <p className="hidden text-right text-xs text-ink-3 @4xl:block">
            {hint}{" "}
            <span>
              {enterToSend
                ? "Enter to send, Shift+Enter for a new line."
                : "Ctrl+Enter to send, Enter for a new line."}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
