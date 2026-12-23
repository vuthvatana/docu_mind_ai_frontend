import { useCallback, useEffect, useRef, useState } from "react";

/** The part of the browser's speech recognition that is used here; TypeScript has no types for it. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionClass = new () => Recognition;

const browser = window as unknown as {
  SpeechRecognition?: RecognitionClass;
  webkitSpeechRecognition?: RecognitionClass;
};
const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;

const ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it for this site in your browser.",
  "service-not-allowed": "This browser does not allow speech recognition here.",
  "audio-capture": "No microphone was found.",
  "no-speech": "Nothing was heard. Try again.",
  network: "Speech recognition needs an internet connection.",
  "language-not-supported": "This browser cannot recognize this language.",
};

export interface VoiceInput {
  /** false in browsers without speech recognition. */
  supported: boolean;
  listening: boolean;
  error: string | null;
  /** Start listening. `onText` gets everything heard so far, each time it changes. */
  start: (language: string, onText: (text: string) => void) => void;
  stop: () => void;
}

/** Turns speech into text with the browser's own speech recognition. */
export function useVoiceInput(): VoiceInput {
  const current = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const drop = useCallback(() => {
    const recognition = current.current;
    current.current = null;
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
    }
  }, []);

  useEffect(() => drop, [drop]); // the microphone must not stay on after leaving the page

  const start = useCallback(
    (language: string, onText: (text: string) => void) => {
      if (!SpeechRecognition) return;
      drop();
      setError(null);
      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = ({ results }) =>
        onText(
          Array.from(results, (result) => result[0].transcript.trim())
            .filter(Boolean)
            .join(" "),
        );
      recognition.onerror = ({ error: code }) => {
        if (code !== "aborted") setError(ERRORS[code] ?? "Speech recognition failed. Try again.");
      };
      recognition.onend = () => {
        current.current = null;
        setListening(false);
      };
      try {
        recognition.start();
        current.current = recognition;
        setListening(true);
      } catch {
        setError("Speech recognition could not start. Try again.");
      }
    },
    [drop],
  );

  const stop = useCallback(() => {
    drop();
    setListening(false);
  }, [drop]);

  return { supported: SpeechRecognition !== undefined, listening, error, start, stop };
}
