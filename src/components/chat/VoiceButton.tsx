import { Mic, MicOff } from "lucide-react";

import { usePreferences } from "../../context/PreferencesContext";
import type { VoiceInput } from "../../hooks/useVoiceInput";

interface VoiceButtonProps {
  voice: VoiceInput;
  /** The text already in the box; speech is added after it. */
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  maxLength: number;
}

/** Speak a question instead of typing it, in English or Khmer. */
export default function VoiceButton({ voice, value, onChange, disabled, maxLength }: VoiceButtonProps) {
  const { preferences, setPreference } = usePreferences();
  const khmer = preferences.voiceLanguage === "km-KH";
  if (!voice.supported) return null;

  function toggle() {
    if (voice.listening) {
      voice.stop();
      return;
    }
    const before = value.trimEnd();
    voice.start(preferences.voiceLanguage, (text) =>
      onChange((before ? `${before} ${text}` : text).slice(0, maxLength)),
    );
  }

  return (
    <div className="flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => setPreference("voiceLanguage", khmer ? "en-US" : "km-KH")}
        disabled={disabled || voice.listening}
        aria-label={`Voice language: ${khmer ? "Khmer" : "English"}. Click to change.`}
        title={`You speak ${khmer ? "Khmer" : "English"}. Click to change.`}
        className="h-10 rounded-lg px-1.5 text-xs font-semibold text-ink-3 transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        {khmer ? "ខ្មែរ" : "EN"}
      </button>
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-label={voice.listening ? "Stop listening" : "Speak your question"}
        aria-pressed={voice.listening}
        title={
          voice.listening
            ? "Stop listening"
            : "Speak your question. Your browser may send the audio to its maker to turn it into text."
        }
        className={`flex size-10 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          voice.listening ? "bg-danger-soft text-danger" : "text-ink-2 hover:bg-hover"
        }`}
      >
        {voice.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
      </button>
    </div>
  );
}
