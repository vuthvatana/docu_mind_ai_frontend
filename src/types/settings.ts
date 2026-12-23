import type { WebSearchProvider } from "./agent";

/** Settings the user can change (mirrors backend/schemas/settings.py). */
export interface AppSettings {
  top_k: number;
  chunk_size: number;
  chunk_overlap: number;
  /** Let the web agent answer when the documents do not. */
  web_search: boolean;
}

export interface SettingsLimits {
  top_k_min: number;
  top_k_max: number;
  chunk_size_min: number;
  chunk_size_max: number;
  max_overlap_ratio: number;
}

/** Response of GET and PUT /api/settings. */
export interface SettingsResponse extends AppSettings {
  limits: SettingsLimits;
  /** "wikipedia" until a Tavily key is set on the backend. */
  web_search_provider: WebSearchProvider;
  /** Indexed documents split with different chunk settings than the current ones. */
  stale_documents: number;
}

export interface ReindexResponse {
  started: number;
}
