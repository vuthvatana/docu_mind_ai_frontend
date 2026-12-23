import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "../services/api";
import type { ConversationSummary, HistoryState } from "../types/chat";

/** The list of saved conversations shown in the sidebar. */
export function useHistory(): HistoryState {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setConversations(await api.listConversations());
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // If the backend was unreachable, keep trying until the list loads.
  const hasError = error !== null;
  useEffect(() => {
    if (!hasError) return;
    const timer = window.setInterval(() => void refresh(), 5_000);
    return () => window.clearInterval(timer);
  }, [hasError, refresh]);

  const rename = useCallback(async (id: string, title: string) => {
    const renamed = await api.updateConversation(id, { title });
    setConversations((current) =>
      current.map((item) => (item.id === id ? renamed : item)),
    );
  }, []);

  const setPinned = useCallback(
    async (id: string, pinned: boolean) => {
      await api.updateConversation(id, { pinned });
      await refresh(); // the backend decides the order
    },
    [refresh],
  );

  const remove = useCallback(async (id: string) => {
    await api.deleteConversation(id);
    setConversations((current) => current.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(async () => {
    await api.clearHistory();
    setConversations([]);
  }, []);

  return { conversations, loading, error, refresh, rename, setPinned, remove, clear };
}
