import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { api, getErrorMessage } from "../../services/api";
import { SUMMARY_MAX_CHARS } from "../../types/profile";
import type { Profile } from "../../types/profile";
import Button from "../ui/Button";
import Toggle from "../ui/Toggle";

/** The summary of the user: written by an agent or by hand, and used only once it is saved. */
export default function ProfileSettings() {
  const [saved, setSaved] = useState<Profile | null>(null);
  const [form, setForm] = useState<Profile>({ summary: "", enabled: true });
  const [busy, setBusy] = useState<"drafting" | "saving" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    let left = false;
    api
      .getProfile()
      .then((profile) => {
        if (left) return;
        setSaved(profile);
        setForm(profile);
      })
      .catch((error: unknown) => {
        if (!left) setMessage({ ok: false, text: getErrorMessage(error) });
      });
    return () => {
      left = true;
    };
  }, []);

  const dirty =
    saved !== null &&
    (form.summary.trim() !== saved.summary || form.enabled !== saved.enabled);

  async function run(kind: "drafting" | "saving", work: () => Promise<string>) {
    setBusy(kind);
    setMessage(null);
    try {
      setMessage({ ok: true, text: await work() });
    } catch (error) {
      setMessage({ ok: false, text: getErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  }

  const draft = () =>
    run("drafting", async () => {
      const summary = await api.draftProfile();
      setForm((current) => ({ ...current, summary }));
      return "This is a draft. Check it, change what is wrong, then save it.";
    });

  const save = () =>
    run("saving", async () => {
      const profile = await api.saveProfile(form);
      setSaved(profile);
      setForm(profile);
      return profile.summary ? "Summary saved." : "Summary deleted.";
    });

  const disabled = saved === null || busy !== null;

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="about-you"
          className="block text-sm font-medium text-ink"
        >
          Summary about you
        </label>
        <textarea
          id="about-you"
          rows={7}
          value={form.summary}
          onChange={(event) =>
            setForm((current) => ({ ...current, summary: event.target.value }))
          }
          disabled={disabled}
          maxLength={SUMMARY_MAX_CHARS}
          placeholder="Nothing yet. Write something yourself, or let the agent write it from your chats."
          className="mt-1.5 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm leading-6 text-ink shadow-card placeholder:text-ink-3 focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-soft disabled:opacity-60"
        />
        <p className="mt-1 text-xs leading-5 text-ink-3">
          The agent reads only your questions, and skips ones that look private,
          but check the text before you save it. Clearing the chat history does
          not delete this summary.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onClick={() => void draft()}
          disabled={disabled}
        >
          <Sparkles
            className={`size-4 ${busy === "drafting" ? "animate-pulse" : ""}`}
          />
          {busy === "drafting" ? "Reading your chats..." : "Write from my chats"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => setForm((current) => ({ ...current, summary: "" }))}
          disabled={disabled || !form.summary}
        >
          Clear
        </Button>
      </div>

      <Toggle
        label="Use this summary in General chat"
        description="Answers from your documents never use it, so they stay based on your files."
        checked={form.enabled}
        onChange={(enabled) => {
          if (!disabled) setForm((current) => ({ ...current, enabled }));
        }}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void save()} disabled={disabled || !dirty}>
          {busy === "saving" ? "Saving..." : "Save summary"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (saved) setForm(saved);
            setMessage(null);
          }}
          disabled={disabled || !dirty}
        >
          Discard
        </Button>
        {message && (
          <span
            role={message.ok ? "status" : "alert"}
            className={`text-sm ${message.ok ? "text-ok" : "text-danger"}`}
          >
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}
