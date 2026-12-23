/** Response of GET /api/health (mirrors backend/schemas/health.py). */
export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  /** The model is ready to call (named before Ollama support). */
  gemini_configured: boolean;
  llm_provider: "ollama" | "gemini";
  gemini_model: string;
  embedding_model: string;
  timestamp: string;
}

export type BackendStatus = "checking" | "online" | "offline";

export interface HealthState {
  status: BackendStatus;
  data: HealthResponse | null;
  error: string | null;
  refresh: () => void;
}
