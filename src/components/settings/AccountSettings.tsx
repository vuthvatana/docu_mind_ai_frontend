import { useState } from "react";
import type { FormEvent } from "react";

import { useAuth } from "../../context/AuthContext";
import { api, getErrorMessage } from "../../services/api";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Who is signed in, signing out, and changing the password. */
export default function AccountSettings() {
  const { username, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api.changePassword(current, next);
      setMessage({ ok: true, text: "Password changed. Other devices were signed out." });
      setOpen(false);
      setCurrent("");
      setNext("");
    } catch (error) {
      setMessage({ ok: false, text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        Signed in as <strong className="text-ink">{username}</strong>
      </p>
      {open ? (
        <form onSubmit={(event) => void handleSubmit(event)} className="max-w-xs space-y-4">
          {/* Helps password managers pick the right account. */}
          <input type="hidden" name="username" autoComplete="username" value={username} />
          <TextField
            id="current-password"
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
          <TextField
            id="new-password"
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            help="At least 8 characters."
            value={next}
            onChange={(event) => setNext(event.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !current || !next}>
              Change password
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            Change password
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              void signOut().catch((error) => setMessage({ ok: false, text: getErrorMessage(error) }))
            }
          >
            Sign out
          </Button>
        </div>
      )}
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-ok" : "text-danger"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
