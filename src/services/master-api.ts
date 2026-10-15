import { useEffect, useState } from "react";
import { request } from "./customer-api";

export type MasterOption = { id: string; name: string };
export type Faq = { id: string; question: string; answer: string };

export function useMasterData<T>(path: string | null) {
  const [result, setResult] = useState<{ path: string | null; data: T[] }>({ path: null, data: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError("");
    if (!path) {
      setLoading(false);
      return;
    }
    setLoading(true);
    request<{ data: T[] }>(path)
      .then(response => {
        if (!cancelled) setResult({ path, data: response.data });
      })
      .catch(error => {
        if (!cancelled) setError(error instanceof Error ? error.message : "Could not load data.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [path, attempt]);

  return {
    data: result.path === path ? result.data : [],
    loading,
    error,
    retry: () => setAttempt(value => value + 1),
  };
}
