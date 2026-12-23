import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "../services/api";
import type { BackendStatus, HealthResponse, HealthState } from "../types/health";

const POLL_INTERVAL_MS = 15_000;

/** Checks GET /api/health now and every 15 seconds. */
export function useHealth(): HealthState {
  const [status, setStatus] = useState<BackendStatus>("checking");
  const [data, setData] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    try {
      const health = await api.getHealth();
      setData(health);
      setError(null);
      setStatus("online");
    } catch (err) {
      setData(null);
      setError(getErrorMessage(err));
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [check]);

  const refresh = useCallback(() => {
    setStatus("checking");
    void check();
  }, [check]);

  return { status, data, error, refresh };
}
