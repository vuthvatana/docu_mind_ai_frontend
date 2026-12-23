import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { speakableText, speechLanguage, speechPieces } from "../lib/speech";

const synth: SpeechSynthesis | undefined = window.speechSynthesis;
synth?.getVoices(); // browsers load the voices after the first time they are asked for

// Only one answer is read at a time, so this is shared by all of them.
let reading: string | null = null;
let queue: SpeechSynthesisUtterance[] = []; // kept, or some browsers forget to say it has ended
const listeners = new Set<() => void>();

function setReading(id: string | null) {
  reading = id;
  listeners.forEach((tell) => tell());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function stop() {
  queue = [];
  synth?.cancel();
  setReading(null);
}

/** Returns what went wrong, or null. */
function start(id: string, markdown: string): string | null {
  if (!synth) return null;
  stop();
  const text = speakableText(markdown);
  const language = speechLanguage(text);
  const voices = synth.getVoices();
  const voice = voices.find((item) => item.lang.replace("_", "-").startsWith(language.slice(0, 2)));
  if (language === "km-KH" && !voice)
    return "This device has no Khmer voice, so the answer cannot be read aloud.";
  const pieces = speechPieces(text).map((piece) => new SpeechSynthesisUtterance(piece));
  if (pieces.length === 0) return "There is nothing to read aloud in this answer.";
  const isCurrent = () => queue === pieces;
  for (const piece of pieces) {
    if (language) piece.lang = language;
    if (language === "km-KH" && voice) piece.voice = voice;
    piece.onerror = () => isCurrent() && stop();
  }
  pieces[pieces.length - 1].onend = () => isCurrent() && stop();
  queue = pieces;
  setReading(id);
  pieces.forEach((piece) => synth.speak(piece));
  return null;
}

/** Reads one answer aloud with the voices of the browser. */
export function useReadAloud(id: string) {
  const isReading = useSyncExternalStore(subscribe, () => reading) === id;
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (reading === id) stop(); // the answer is no longer on the screen
    },
    [id],
  );

  const toggle = useCallback(
    (markdown: string) => {
      if (reading === id) stop();
      else setError(start(id, markdown));
    },
    [id],
  );

  return { supported: synth !== undefined, isReading, error, toggle };
}
