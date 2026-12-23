import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import { api, onSignedOut } from "../services/api";
import type { AuthStatus } from "../types/auth";

const RETRY_MS = 3_000;

interface AuthContextValue {
  /** false when the backend runs without accounts. */
  enabled: boolean;
  username: string;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Shows the sign-in page until someone is signed in, and the app after that. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [offline, setOffline] = useState(false);

  // Ask who is signed in. Keep trying while the backend is starting.
  useEffect(() => {
    if (status) return;
    let timer: number | undefined;
    let stopped = false;
    const load = async () => {
      try {
        const result = await api.getAuth();
        if (!stopped) setStatus(result);
      } catch {
        if (stopped) return;
        setOffline(true);
        timer = window.setTimeout(() => void load(), RETRY_MS);
      }
    };
    void load();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [status]);

  // A request was refused because the session ended.
  useEffect(
    () => onSignedOut(() => setStatus((current) => current && { ...current, username: null })),
    [],
  );

  const signOut = useCallback(async () => {
    await api.signOut();
    navigate("/"); // the next user must not land on this user's conversation
    setStatus((current) => current && { ...current, username: null });
  }, [navigate]);

  const username = status?.username ?? null;
  const enabled = status?.auth_enabled ?? true;
  const value = useMemo(
    () => ({ enabled, username: username ?? "", signOut }),
    [enabled, username, signOut],
  );

  if (!status) {
    return (
      <p className="flex h-full items-center justify-center px-4 text-center text-sm text-ink-3" role="status">
        {offline
          ? "Waiting for the backend. Make sure the FastAPI server is running on port 8000."
          : "Loading..."}
      </p>
    );
  }
  if (username === null) return <LoginPage status={status} onSignedIn={setStatus} />;

  return (
    // The key starts the app afresh for another user, so nothing is left on the screen.
    <AuthContext.Provider key={username} value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
