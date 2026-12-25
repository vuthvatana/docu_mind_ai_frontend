import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { useMediaQuery } from "../hooks/useMediaQuery";
import type { ChatMode } from "../types/agent";

export type Theme = "system" | "light" | "dark";

export interface Preferences {
  /** "system" follows the light/dark setting of the device. */
  theme: Theme;
  /** true: Enter sends. false: Ctrl/Cmd+Enter sends and Enter adds a new line. */
  enterToSend: boolean;
  /** Show the "% match" next to each source. */
  showScores: boolean;
  /** The chat mode picked last time: the user's documents, or general chat. */
  chatMode: ChatMode;
  /** Suggest questions to ask next below each new answer. */
  suggestQuestions: boolean;
  /** The language spoken for voice input. */
  voiceLanguage: "en-US" | "km-KH";
}

const DEFAULTS: Preferences = {
  theme: "system",
  enterToSend: true,
  showScores: true,
  chatMode: "documents",
  suggestQuestions: true,
  voiceLanguage: "en-US",
};
const STORAGE_KEY = "documind.preferences";

function load(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw)
      return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Preferences>) };
  } catch {
    // Storage can be blocked or hold invalid data; fall back to the defaults.
  }
  return DEFAULTS;
}

interface PreferencesValue {
  preferences: Preferences;
  setPreference: <K extends keyof Preferences>(
    key: K,
    value: Preferences[K],
  ) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

/** Small per-browser preferences, saved in localStorage. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(load);

  // index.html does the same before the first paint, so the page does not flash.
  useEffect(() => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark =
        preferences.theme === "dark" ||
        (preferences.theme === "system" && systemDark.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    systemDark.addEventListener("change", apply);
    return () => systemDark.removeEventListener("change", apply);
  }, [preferences.theme]);

  const setPreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((current) => {
        const next = { ...current, [key]: value };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Not being able to save is fine; the choice still applies for this visit.
        }
        return next;
      });
    },
    [],
  );

  const value = useMemo(
    () => ({ preferences, setPreference }),
    [preferences, setPreference],
  );
  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext);
  if (!value)
    throw new Error("usePreferences must be used inside PreferencesProvider");
  return value;
}

/** True while the dark colors are shown, also when they follow the device. */
export function useIsDark(): boolean {
  const { theme } = usePreferences().preferences;
  const deviceIsDark = useMediaQuery("(prefers-color-scheme: dark)");
  return theme === "dark" || (theme === "system" && deviceIsDark);
}
