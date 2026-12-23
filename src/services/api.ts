import axios from "axios";

import { downloadBlob, headerFileName } from "../lib/code";
import { readLines } from "../lib/lines";
import type { AuthStatus } from "../types/auth";
import type {
  ChatEvent,
  ChatRequestPayload,
  ChatResponse,
  ConversationDetail,
  ConversationSummary,
  ExportFormat,
  Feedback,
  HistoryResponse,
} from "../types/chat";
import type {
  DeleteResponse,
  DocumentInfo,
  DocumentListResponse,
  FolderResponse,
} from "../types/document";
import type { DashboardData } from "../types/dashboard";
import type { HealthResponse } from "../types/health";
import type { Profile } from "../types/profile";
import type {
  AppSettings,
  ReindexResponse,
  SettingsResponse,
} from "../types/settings";
import type {
  FlashcardsResult,
  QuizResult,
  SummaryLength,
  TextResult,
  ToolLanguage,
} from "../types/tools";

const BASE_URL: string = import.meta.env.VITE_API_URL ?? "/api";
/**
 * Document tools answer only when they are finished, and a local model can need minutes
 * (OLLAMA_TIMEOUT_SECONDS is 300 by default), so this must be longer than the backend's limits.
 */
const TOOLS_TIMEOUT_MS = 600_000;
/**
 * A streamed answer may take as long as it needs. The backend sends something at least every
 * 15 seconds, so a longer silence means that the connection is lost.
 */
const SILENCE_TIMEOUT_MS = 60_000;

/**
 * One shared Axios instance for the whole app.
 * Every request goes to the FastAPI backend; no secrets ever live here.
 */
const client = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  withCredentials: true, // send the session cookie, also when the API has another address
});

/** The user pressed Stop before any text was written; nothing was saved. */
export class ChatStoppedError extends Error {
  constructor() {
    super("Stopped.");
    this.name = "ChatStoppedError";
  }
}

const signedOutListeners = new Set<() => void>();

/** Be told when a request is refused because nobody is signed in. Returns "stop listening". */
export function onSignedOut(listener: () => void): () => void {
  signedOutListeners.add(listener);
  return () => void signedOutListeners.delete(listener);
}

function noticeSignedOut(status: number | undefined, url: string) {
  // A wrong password on the sign-in page is also a 401, but ends no session.
  if (status === 401 && !url.startsWith("/auth/"))
    signedOutListeners.forEach((tell) => tell());
}

client.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error))
    noticeSignedOut(error.response?.status, error.config?.url ?? "");
  return Promise.reject(error);
});

function messageFromBody(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === "string") return detail;
  // Validation errors (422) arrive as a list of { msg } objects.
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") {
    return detail[0].msg.replace(/^Value error, /, "");
  }
  return `Request failed with status ${status}.`;
}

/** Turn any thrown error into a short message that is safe to show users. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return "The request took too long and was cancelled. Please try again.";
    }
    if (!error.response) {
      return "Cannot reach the backend. Is the FastAPI server running on port 8000?";
    }
    return messageFromBody(error.response.data, error.response.status);
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export const api = {
  async getAuth(): Promise<AuthStatus> {
    return (await client.get<AuthStatus>("/auth/me")).data;
  },

  async signIn(username: string, password: string): Promise<AuthStatus> {
    return (
      await client.post<AuthStatus>("/auth/login", { username, password })
    ).data;
  },

  async signUp(username: string, password: string): Promise<AuthStatus> {
    return (
      await client.post<AuthStatus>("/auth/signup", { username, password })
    ).data;
  },

  async signOut(): Promise<void> {
    await client.post("/auth/logout");
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    await client.post("/auth/password", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async summarize(
    documentId: string,
    length: SummaryLength,
    language: ToolLanguage,
  ): Promise<TextResult> {
    const body = { document_id: documentId, length, language };
    return (
      await client.post<TextResult>("/tools/summary", body, {
        timeout: TOOLS_TIMEOUT_MS,
      })
    ).data;
  },

  async makeQuiz(
    documentId: string,
    count: number,
    language: ToolLanguage,
  ): Promise<QuizResult> {
    const body = { document_id: documentId, count, language };
    return (
      await client.post<QuizResult>("/tools/quiz", body, {
        timeout: TOOLS_TIMEOUT_MS,
      })
    ).data;
  },

  async makeFlashcards(
    documentId: string,
    count: number,
    language: ToolLanguage,
  ): Promise<FlashcardsResult> {
    const body = { document_id: documentId, count, language };
    return (
      await client.post<FlashcardsResult>("/tools/flashcards", body, {
        timeout: TOOLS_TIMEOUT_MS,
      })
    ).data;
  },

  async makeNotes(documentId: string, language: ToolLanguage): Promise<TextResult> {
    const body = { document_id: documentId, language };
    return (
      await client.post<TextResult>("/tools/notes", body, {
        timeout: TOOLS_TIMEOUT_MS,
      })
    ).data;
  },

  /** Requests of the last 24 hours. A limit of 0 means there is none. */
  async getUsage(): Promise<{ limit: number; used: number }> {
    return (await client.get<{ limit: number; used: number }>("/usage")).data;
  },

  /** Questions to ask after an answer. */
  async suggestQuestions(conversationId: string, messageId: string): Promise<string[]> {
    const { data } = await client.post<{ questions: string[] }>(
      `/chat/history/${conversationId}/messages/${messageId}/suggestions`,
      undefined,
      { timeout: 120_000 },
    );
    return data.questions;
  },

  async compare(
    documentIds: string[],
    language: ToolLanguage,
  ): Promise<TextResult> {
    const body = { document_ids: documentIds, language };
    return (
      await client.post<TextResult>("/tools/compare", body, {
        timeout: TOOLS_TIMEOUT_MS,
      })
    ).data;
  },

  async getHealth(): Promise<HealthResponse> {
    const response = await client.get<HealthResponse>("/health");
    return response.data;
  },

  /** The dashboard figures for the last `days` days, counted in the browser's time zone. */
  async getDashboard(days: number): Promise<DashboardData> {
    const response = await client.get<DashboardData>("/dashboard", {
      params: { days, utc_offset: -new Date().getTimezoneOffset() },
    });
    return response.data;
  },

  async listDocuments(): Promise<DocumentListResponse> {
    const response = await client.get<DocumentListResponse>("/documents");
    return response.data;
  },

  /**
   * Upload one file. The backend answers right away (status "processing") and
   * indexes in the background, so progress here covers only the file transfer.
   */
  async uploadDocument(
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<DocumentInfo> {
    const form = new FormData();
    form.append("file", file);
    const response = await client.post<DocumentInfo>(
      "/documents/upload",
      form,
      {
        timeout: 120_000,
        onUploadProgress: (event) => {
          if (event.total && onProgress) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      },
    );
    return response.data;
  },

  async deleteDocument(id: string): Promise<DeleteResponse> {
    const response = await client.delete<DeleteResponse>(`/documents/${id}`);
    return response.data;
  },

  /** Put a document in a folder (a new name makes one), or take it out with null. */
  async moveDocument(id: string, folder: string | null): Promise<DocumentInfo> {
    const response = await client.patch<DocumentInfo>(`/documents/${id}`, { folder });
    return response.data;
  },

  /** Rename a folder. The name of another folder merges the two. */
  async renameFolder(name: string, newName: string): Promise<FolderResponse> {
    const response = await client.post<FolderResponse>("/documents/folders/rename", {
      name,
      new_name: newName,
    });
    return response.data;
  },

  /** Remove a folder. Its documents stay, outside any folder. */
  async removeFolder(name: string): Promise<FolderResponse> {
    const response = await client.post<FolderResponse>("/documents/folders/remove", { name });
    return response.data;
  },

  /**
   * Ask a question. `onEvent` gets the progress and the text while the answer is being
   * written; the promise gives the finished answer. Uses fetch, because Axios cannot read a
   * response piece by piece.
   */
  /** Stop a streamed answer. Resolves to false if it had already finished. */
  async stopChat(streamId: string): Promise<boolean> {
    const { data } = await client.post<{ stopped: boolean }>(
      `/chat/stop/${encodeURIComponent(streamId)}`,
    );
    return data.stopped;
  },

  async streamChat(
    payload: ChatRequestPayload,
    onEvent: (event: ChatEvent) => void,
  ): Promise<ChatResponse> {
    let response: Response;
    const connecting = new AbortController();
    const timer = setTimeout(() => connecting.abort(), SILENCE_TIMEOUT_MS);
    try {
      response = await fetch(`${BASE_URL}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
        signal: connecting.signal,
      });
    } catch (error) {
      throw new Error(
        error instanceof DOMException && error.name === "AbortError"
          ? "The request took too long and was cancelled. Please try again."
          : "Cannot reach the backend. Is the FastAPI server running on port 8000?",
      );
    } finally {
      clearTimeout(timer); // only for the start of the reply, not for the whole answer
    }
    if (!response.ok || !response.body) {
      noticeSignedOut(response.status, "/chat/stream");
      const body: unknown = await response.json().catch(() => undefined);
      throw new Error(messageFromBody(body, response.status));
    }

    let result: ChatResponse | undefined;
    let failure: string | undefined;
    let stopped = false;
    try {
      await readLines(response.body, (line) => {
        const event = JSON.parse(line) as ChatEvent;
        if (event.type === "done") result = event.response;
        else if (event.type === "error") failure = event.detail;
        else if (event.type === "stopped") stopped = true;
        else onEvent(event);
      }, SILENCE_TIMEOUT_MS);
    } catch {
      failure ??= "The connection was interrupted. Please try again.";
    }
    if (result) return result;
    if (stopped) throw new ChatStoppedError();
    throw new Error(
      failure ?? "The connection was interrupted. Please try again.",
    );
  },

  /** With `search`, only chats with these words in the title or the messages. */
  async listConversations(search?: string): Promise<ConversationSummary[]> {
    const response = await client.get<HistoryResponse>("/chat/history", {
      params: search ? { q: search } : undefined,
    });
    return response.data.conversations;
  },

  /** Rename or pin a chat. */
  async updateConversation(
    id: string,
    change: { title?: string; pinned?: boolean },
  ): Promise<ConversationSummary> {
    const response = await client.patch<ConversationSummary>(
      `/chat/history/${id}`,
      change,
    );
    return response.data;
  },

  async getConversation(id: string): Promise<ConversationDetail> {
    const response = await client.get<ConversationDetail>(
      `/chat/history/${id}`,
    );
    return response.data;
  },

  async rateAnswer(
    conversationId: string,
    messageId: string,
    feedback: Feedback | null,
  ): Promise<void> {
    await client.put(
      `/chat/history/${conversationId}/messages/${messageId}/feedback`,
      { feedback },
    );
  },

  /** Save an answer as a file. */
  async downloadAnswer(
    conversationId: string,
    messageId: string,
    format: ExportFormat,
  ): Promise<void> {
    try {
      const { data, headers } = await client.get<Blob>(
        `/chat/history/${conversationId}/messages/${messageId}/export`,
        { params: { format }, responseType: "blob" },
      );
      const name = headerFileName(headers["content-disposition"]);
      downloadBlob(data, name ?? `answer.${format}`);
    } catch (error) {
      // The error text arrives as a file too, so read it first.
      if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
        const text = await error.response.data.text();
        try {
          error.response.data = JSON.parse(text);
        } catch {
          // not JSON: the status is shown instead
        }
      }
      throw error;
    }
  },

  async deleteConversation(id: string): Promise<void> {
    await client.delete(`/chat/history/${id}`);
  },

  async clearHistory(): Promise<void> {
    await client.delete("/chat/history");
  },

  async getProfile(): Promise<Profile> {
    return (await client.get<Profile>("/profile")).data;
  },

  async saveProfile(profile: Profile): Promise<Profile> {
    return (await client.put<Profile>("/profile", profile)).data;
  },

  /** Let the profile agent write a summary from the chats. It is not saved. */
  async draftProfile(): Promise<string> {
    const { data } = await client.post<{ summary: string }>(
      "/profile/draft",
      undefined,
      { timeout: TOOLS_TIMEOUT_MS },
    );
    return data.summary;
  },

  async getSettings(): Promise<SettingsResponse> {
    const response = await client.get<SettingsResponse>("/settings");
    return response.data;
  },

  async updateSettings(settings: AppSettings): Promise<SettingsResponse> {
    const response = await client.put<SettingsResponse>("/settings", settings);
    return response.data;
  },

  /** Re-read and re-embed every document with the current chunk settings. */
  async reindexDocuments(): Promise<ReindexResponse> {
    const response = await client.post<ReindexResponse>("/documents/reindex");
    return response.data;
  },
};
