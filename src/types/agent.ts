/** Types for what the agents return (mirrors backend/schemas/chat.py). */

/** A web page cited by an answer from the web agent. */
export interface WebSource {
  /** Matches the [n] citation number in the answer text. */
  index: number;
  title: string;
  url: string;
  snippet: string;
}

/**
 * Where an answer comes from: "web" when the documents had no answer and the web agent gave
 * one, "general" for general chat mode (backend/agents/general_chat/general_chat.py).
 */
export type AnswerOrigin = "documents" | "web" | "general";

/** "documents": answer from the user's documents (and the web). "general": talk to the model. */
export type ChatMode = "documents" | "general";

/** The web-search provider the web agent uses (backend/agents/tools/web_search.py). */
export type WebSearchProvider = "tavily" | "wikipedia";
