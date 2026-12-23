import {
  CircleCheck,
  CircleX,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useOutletContext } from "react-router-dom";

import WebSearchSetting from "../components/agent/WebSearchSetting";
import AccountSettings from "../components/settings/AccountSettings";
import ProfileSettings from "../components/settings/ProfileSettings";
import Button from "../components/ui/Button";
import Toggle from "../components/ui/Toggle";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import type { Theme } from "../context/PreferencesContext";
import { api, getErrorMessage } from "../services/api";
import type { LayoutContext } from "../types/layout";
import type { SettingsResponse } from "../types/settings";

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line pt-6 md:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {description && (
          <p className="mt-1 text-sm leading-6 text-ink-2">{description}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const THEMES: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

function ThemePicker({
  value,
  onChange,
}: {
  value: Theme;
  onChange: (theme: Theme) => void;
}) {
  return (
    <fieldset className="inline-flex rounded-lg bg-sunken p-1">
      <legend className="sr-only">Theme</legend>
      {THEMES.map(({ value: option, label, icon: Icon }) => (
        <label
          key={option}
          className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium text-ink-2 hover:text-ink has-checked:bg-surface has-checked:text-ink has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-primary"
        >
          <input
            type="radio"
            name="theme"
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
            className="sr-only"
          />
          <Icon className="size-4" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}

function NumberField({
  id,
  label,
  help,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  help: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error !== null}
        className={`mt-1.5 h-10 w-40 rounded-lg border bg-surface px-3 text-sm text-ink shadow-card focus:outline-none focus-visible:ring-2 ${
          error
            ? "border-danger focus-visible:ring-danger-soft"
            : "border-line-strong focus-visible:border-primary focus-visible:ring-primary-soft"
        }`}
      />
      <p
        className={`mt-1.5 text-xs leading-5 ${error ? "text-danger" : "text-ink-3"}`}
      >
        {error ?? help}
      </p>
    </div>
  );
}

function toInt(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

export default function SettingsPage() {
  const { health, documents, clearHistory } = useOutletContext<LayoutContext>();
  const { preferences, setPreference } = usePreferences();
  const { enabled: hasAccounts } = useAuth();

  const [saved, setSaved] = useState<SettingsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({
    top_k: "",
    chunk_size: "",
    chunk_overlap: "",
    web_search: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [reindexMessage, setReindexMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [reindexing, setReindexing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearMessage, setClearMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const loadSettings = useCallback(async (resetForm: boolean) => {
    try {
      const response = await api.getSettings();
      setSaved(response);
      setLoadError(null);
      if (resetForm) {
        setForm({
          top_k: String(response.top_k),
          chunk_size: String(response.chunk_size),
          chunk_overlap: String(response.chunk_overlap),
          web_search: response.web_search,
        });
      }
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    void loadSettings(true);
  }, [loadSettings]);

  // When indexing finishes, the number of out-of-date documents may have changed.
  const isIndexing = documents.documents.some(
    (doc) => doc.status === "processing",
  );
  useEffect(() => {
    if (!isIndexing) void loadSettings(false);
  }, [isIndexing, loadSettings]);

  // --- validation -----------------------------------------------------------
  const limits = saved?.limits;
  const topK = toInt(form.top_k);
  const chunkSize = toInt(form.chunk_size);
  const overlap = toInt(form.chunk_overlap);

  let topKError: string | null = null;
  let sizeError: string | null = null;
  let overlapError: string | null = null;
  if (limits) {
    if (topK === null || topK < limits.top_k_min || topK > limits.top_k_max) {
      topKError = `Enter a whole number from ${limits.top_k_min} to ${limits.top_k_max}.`;
    }
    if (
      chunkSize === null ||
      chunkSize < limits.chunk_size_min ||
      chunkSize > limits.chunk_size_max
    ) {
      sizeError = `Enter a whole number from ${limits.chunk_size_min} to ${limits.chunk_size_max}.`;
    }
    if (overlap === null || overlap < 0) {
      overlapError = "Enter a whole number, 0 or more.";
    } else if (
      chunkSize !== null &&
      !sizeError &&
      overlap > Math.floor(chunkSize * limits.max_overlap_ratio)
    ) {
      overlapError = `Overlap can be at most ${Math.floor(chunkSize * limits.max_overlap_ratio)} (half of the chunk size).`;
    }
  }
  const valid =
    limits !== undefined && !topKError && !sizeError && !overlapError;
  const dirty =
    saved !== null &&
    (topK !== saved.top_k ||
      chunkSize !== saved.chunk_size ||
      overlap !== saved.chunk_overlap ||
      form.web_search !== saved.web_search);

  async function handleSave() {
    if (!valid || topK === null || chunkSize === null || overlap === null)
      return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const response = await api.updateSettings({
        top_k: topK,
        chunk_size: chunkSize,
        chunk_overlap: overlap,
        web_search: form.web_search,
      });
      setSaved(response);
      setSaveMessage({ ok: true, text: "Settings saved." });
    } catch (error) {
      setSaveMessage({ ok: false, text: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    if (!saved) return;
    setForm({
      top_k: String(saved.top_k),
      chunk_size: String(saved.chunk_size),
      chunk_overlap: String(saved.chunk_overlap),
      web_search: saved.web_search,
    });
    setSaveMessage(null);
  }

  async function handleReindex() {
    setReindexing(true);
    setReindexMessage(null);
    try {
      const { started } = await api.reindexDocuments();
      setReindexMessage({
        ok: true,
        text: `Re-indexing ${started} document${started === 1 ? "" : "s"}. Progress shows in the sidebar.`,
      });
      await documents.refresh();
    } catch (error) {
      setReindexMessage({ ok: false, text: getErrorMessage(error) });
    } finally {
      setReindexing(false);
    }
  }

  async function handleClearHistory() {
    setClearMessage(null);
    try {
      await clearHistory();
      setClearMessage({
        ok: true,
        text: "All saved conversations were deleted.",
      });
    } catch (error) {
      setClearMessage({ ok: false, text: getErrorMessage(error) });
    } finally {
      setConfirmClear(false);
    }
  }

  const stale = saved?.stale_documents ?? 0;
  const { status, data, error, refresh } = health;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl animate-fade-in space-y-8 px-4 py-8 lg:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Settings
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Tune how documents are searched and indexed, set your preferences,
            and check the backend.
          </p>
        </div>

        {loadError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-transparent bg-danger-soft p-3 text-sm text-danger"
          >
            <CircleX className="mt-0.5 size-4 shrink-0" />
            <span>Settings could not be loaded: {loadError}</span>
          </div>
        )}

        {hasAccounts && (
          <Card
            title="Account"
            description="Your documents, chats and settings are visible only to you."
          >
            <AccountSettings />
          </Card>
        )}

        <Card
          title="About you"
          description="A short summary that General chat reads, so that answers fit you better. Only what you save here is used."
        >
          <ProfileSettings />
        </Card>

        <Card title="Appearance" description="Saved in this browser only.">
          <ThemePicker
            value={preferences.theme}
            onChange={(theme) => setPreference("theme", theme)}
          />
        </Card>

        <Card
          title="Retrieval"
          description="How many passages from your documents are given to Gemini for each question."
        >
          <NumberField
            id="top-k"
            label="Passages per question (top-k)"
            help={
              limits
                ? `More passages give broader answers but use more tokens. Default is 3 (range ${limits.top_k_min}-${limits.top_k_max}).`
                : "Loading..."
            }
            value={form.top_k}
            onChange={(value) => setForm((f) => ({ ...f, top_k: value }))}
            error={topKError}
          />
        </Card>

        {saved && (
          <Card
            title="Web search"
            description="What happens when your documents do not contain the answer."
          >
            <WebSearchSetting
              enabled={form.web_search}
              provider={saved.web_search_provider}
              onChange={(value) =>
                setForm((f) => ({ ...f, web_search: value }))
              }
            />
          </Card>
        )}

        <Card
          title="Chunking"
          description="Documents are split into overlapping chunks before they are indexed. Smaller chunks give more precise matches; larger chunks keep more context."
        >
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <NumberField
              id="chunk-size"
              label="Chunk size (characters)"
              help="Default is 1000."
              value={form.chunk_size}
              onChange={(value) =>
                setForm((f) => ({ ...f, chunk_size: value }))
              }
              error={sizeError}
            />
            <NumberField
              id="chunk-overlap"
              label="Chunk overlap (characters)"
              help="Text repeated between neighbouring chunks. Default is 200."
              value={form.chunk_overlap}
              onChange={(value) =>
                setForm((f) => ({ ...f, chunk_overlap: value }))
              }
              error={overlapError}
            />
          </div>

          {stale > 0 && (
            <div className="mt-5 flex flex-col gap-3 rounded-lg border border-transparent bg-warn-soft p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm text-warn">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>
                  {stale} indexed document{stale === 1 ? " was" : "s were"}{" "}
                  indexed with other chunk settings, another embedding model or
                  an older version. Re-index to bring everything up to date.
                  This re-reads every document and, with Gemini, uses embedding
                  quota.
                </span>
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => void handleReindex()}
                disabled={reindexing || isIndexing || dirty}
                title={dirty ? "Save your changes first" : undefined}
              >
                <RefreshCw
                  className={`size-4 ${reindexing || isIndexing ? "animate-spin" : ""}`}
                />
                Re-index documents
              </Button>
            </div>
          )}
          {reindexMessage && (
            <p
              role={reindexMessage.ok ? "status" : "alert"}
              className={`mt-3 text-sm ${reindexMessage.ok ? "text-ok" : "text-danger"}`}
            >
              {reindexMessage.text}
            </p>
          )}
        </Card>

        <div className="flex flex-wrap items-center gap-3 md:pl-[17.5rem]">
          <Button
            onClick={() => void handleSave()}
            disabled={!dirty || !valid || saving}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
          <Button
            variant="ghost"
            onClick={handleDiscard}
            disabled={!dirty || saving}
          >
            Discard
          </Button>
          {saveMessage && (
            <span
              role={saveMessage.ok ? "status" : "alert"}
              className={`text-sm ${saveMessage.ok ? "text-ok" : "text-danger"}`}
            >
              {saveMessage.text}
            </span>
          )}
        </div>

        <Card title="Preferences" description="Saved in this browser only.">
          <div className="divide-y divide-line">
            <Toggle
              label="Press Enter to send"
              description="Turn off to send with Ctrl+Enter and use Enter for a new line."
              checked={preferences.enterToSend}
              onChange={(value) => setPreference("enterToSend", value)}
            />
            <Toggle
              label="Suggest questions after an answer"
              description="Shows up to three questions to ask next. Turn off if the AI is slow: it writes them after each answer."
              checked={preferences.suggestQuestions}
              onChange={(value) => setPreference("suggestQuestions", value)}
            />
            <Toggle
              label="Show match percentage on sources"
              description="Shows how similar each passage was to your question."
              checked={preferences.showScores}
              onChange={(value) => setPreference("showScores", value)}
            />
          </div>
        </Card>

        <Card
          title="Chat history"
          description="Conversations are saved on the backend so they are still here after a reload."
        >
          {confirmClear ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-danger-soft p-3">
              <span className="text-sm text-danger">
                Delete all saved conversations?
              </span>
              <span className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => void handleClearHistory()}
                >
                  Delete all
                </Button>
              </span>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setConfirmClear(true)}>
              Clear chat history
            </Button>
          )}
          {clearMessage && (
            <p
              role={clearMessage.ok ? "status" : "alert"}
              className={`mt-3 text-sm ${clearMessage.ok ? "text-ok" : "text-danger"}`}
            >
              {clearMessage.text}
            </p>
          )}
        </Card>

        <Card
          title="Backend health"
          description="Models and key currently in use."
        >
          <div className="flex justify-start">
            <Button
              variant="secondary"
              size="sm"
              onClick={refresh}
              disabled={status === "checking"}
            >
              <RefreshCw
                className={`size-4 ${status === "checking" ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>

          {status === "offline" && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-transparent bg-danger-soft p-3 text-sm text-danger"
            >
              <CircleX className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {data && (
            <dl className="mt-2 divide-y divide-line">
              <Row
                label="Status"
                value={data.status === "ok" ? "Online" : data.status}
              />
              <Row
                label="Application"
                value={`${data.app_name} v${data.version}`}
              />
              <Row
                label="LLM provider"
                value={
                  data.llm_provider === "ollama"
                    ? "Ollama (local)"
                    : "Google Gemini"
                }
              />
              {data.llm_provider !== "ollama" && (
                <Row
                  label="Gemini API key"
                  value={
                    data.gemini_configured ? (
                      <span className="inline-flex items-center gap-1.5 text-ok">
                        <CircleCheck className="size-4" /> Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-warn">
                        <CircleX className="size-4" /> Not set in backend/.env
                      </span>
                    )
                  }
                />
              )}
              <Row label="Answer model" value={data.gemini_model} />
              <Row label="Embedding model" value={data.embedding_model} />
            </dl>
          )}

          {status === "checking" && !data && (
            <p className="mt-4 text-sm text-ink-3">Checking the backend...</p>
          )}
        </Card>
      </div>
    </div>
  );
}
