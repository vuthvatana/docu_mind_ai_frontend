import { Moon, Sun } from "lucide-react";

import { useIsDark, usePreferences } from "../../context/PreferencesContext";

/** Switches between light and dark. "Same as the device" is chosen in Settings. */
export default function ThemeToggle() {
  const { setPreference } = usePreferences();
  const dark = useIsDark();
  const Icon = dark ? Sun : Moon;
  const label = dark ? "Use light colors" : "Use dark colors";
  return (
    <button
      type="button"
      onClick={() => setPreference("theme", dark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-hover hover:text-ink"
    >
      <Icon className="size-4.5" />
    </button>
  );
}
