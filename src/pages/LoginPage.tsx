import { useState } from "react";
import type { FormEvent } from "react";

import Button from "../components/ui/Button";
import Logo from "../components/ui/Logo";
import TextField from "../components/ui/TextField";
import { api, getErrorMessage } from "../services/api";
import type { AuthStatus } from "../types/auth";

interface LoginPageProps {
  status: AuthStatus;
  onSignedIn: (status: AuthStatus) => void;
}

/** Sign in, or create an account. */
export default function LoginPage({ status, onSignedIn }: LoginPageProps) {
  const [creating, setCreating] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await (creating ? api.signUp : api.signIn)(username, password));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center bg-sunken px-4 py-10">
      <div className="w-full max-w-sm animate-fade-in rounded-2xl border border-line bg-surface p-6 shadow-card">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-base font-bold tracking-tight text-ink">DocuMind AI</span>
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">
          {creating ? "Create an account" : "Sign in"}
        </h1>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          Your documents and chats are visible only to you.
        </p>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
          <TextField
            id="username"
            label="Username"
            autoComplete="username"
            autoFocus
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            required
            minLength={creating ? 8 : undefined}
            help={creating ? "At least 8 characters. It cannot be recovered by email." : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy || !username || !password}>
            {busy ? "Please wait..." : creating ? "Create account" : "Sign in"}
          </Button>
        </form>

        {status.signup_allowed && (
          <p className="mt-5 text-center text-sm text-ink-2">
            {creating ? "Already have an account?" : "New here?"}{" "}
            <button
              type="button"
              onClick={() => {
                setCreating(!creating);
                setError(null);
              }}
              className="font-medium text-primary hover:underline"
            >
              {creating ? "Sign in" : "Create an account"}
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
