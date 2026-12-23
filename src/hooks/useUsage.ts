import { useEffect, useState } from "react";

import { api } from "../services/api";

/** How many requests are left of the daily limit; null without a limit. `trigger`: check again. */
export function useRequestsLeft(trigger: unknown): { left: number; limit: number } | null {
  const [usage, setUsage] = useState<{ limit: number; used: number } | null>(null);
  useEffect(() => {
    let active = true;
    api.getUsage().then(
      (value) => active && setUsage(value),
      () => undefined, // only information: the backend checks the limit itself
    );
    return () => {
      active = false;
    };
  }, [trigger]);
  if (!usage?.limit) return null;
  return { left: Math.max(0, usage.limit - usage.used), limit: usage.limit };
}
