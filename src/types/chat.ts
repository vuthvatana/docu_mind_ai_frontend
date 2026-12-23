import type { AnswerOrigin, ChatMode, WebSource } from "./agent";

/** A passage that supports an answer (mirrors backend/schemas/chat.py). */
export interface SourceReference {
  /** Matches the [n] citation number in the answer text. */
  index: number;
  document_id: string;
  filename: string;
  /** null for TXT files, which have no pages. */
  page: number | null;
  excerpt: string;
  /** Similarity to the question, 0-1. */
  score: number;
}

/** Body of POST /api/chat. */
export interface ChatRequestPayload {
  message: string;
  conversation_id?: string | null;
  /** Replace the last answer instead of adding a new question. */
  regenerate?: boolean;
  /** Only search these documents (omit to search all). */
  document_ids?: string[];
  /** Defaults to "documents". */
  mode?: ChatMode;
  /** Lets POST /chat/stop/{stream_id} stop this answer. */
  stream_id?: string;
  /** Continue the last answer, which was stopped. `message` is its question. */
  resume?: boolean;
}

/** How to ask: which documents to search, or general chat. */
export interface ChatSendOptions {
  documentIds?: string[];
  mode?: ChatMode;
}

/** Response of POST /api/chat. */
export interface ChatResponse {
  conversation_id: string;
  message_id: string;
  created_at: string;
  answer: string;
  /** false when the documents do not contain the answer. */
  answered: boolean;
  sources: SourceReference[];
  /** Every passage that was searched and sent to Gemini. */
  retrieved: SourceReference[];
  /** The complete question that was searched, when a follow-up was rewritten. */
  search_query: string | null;
  /** The message as a correct sentence, if it had mistakes. */
  question: string | null;
  origin: AnswerOrigin;
  web_sources: WebSource[];
  /** The user pressed Stop: `answer` is the part written until then. */
  stopped: boolean;
  file: FileOffer | null;
  /** Gemini answered, because the local model could not be reached. */
  backup: boolean;
  model: string;
}

/** One line of the response of POST /api/chat/stream. */
export type ChatEvent =
  | { type: "status"; text: string }
  | { type: "delta"; text: string }
  /** The request failed halfway and starts again: forget the text so far. */
  /** `text`: what stays on the screen (the stopped answer being continued). */
  | { type: "reset"; text?: string }
  | { type: "done"; response: ChatResponse }
  | { type: "error"; detail: string }
  /** Stopped before any text was written: nothing was saved. */
  | { type: "stopped" };

/** The answer that is being written right now. */
export interface LiveAnswer {
  /** What the backend is doing. */
  status: string;
  text: string;
}

export type Feedback = "up" | "down";

/** The files an answer can be saved as (mirrors backend/services/answer_export.py). */
export type ExportFormat = "docx" | "pdf" | "md";

/** The user asked for an answer as a file: a button downloads it. */
export interface FileOffer {
  format: ExportFormat;
  /** The answer to save; null: the answer that has this offer. */
  message_id: string | null;
}

/** A message as the UI shows it. */
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: SourceReference[];
  /** Assistant only: all passages that were searched for this answer. */
  retrieved: SourceReference[];
  /** Assistant only: false when the documents had no answer. */
  answered: boolean;
  /** Answered just now, not opened from the history. */
  isNew: boolean;
  /** Assistant only: true when the request itself failed. */
  isError: boolean;
  /** Assistant only: what was searched, if it differs from the question as typed. */
  search_query: string | null;
  /** The message as a correct sentence, if it had mistakes. */
  question: string | null;
  origin: AnswerOrigin;
  web_sources: WebSource[];
  /** The user pressed Stop while this answer was written. */
  stopped: boolean;
  /** The user's rating of this answer. */
  feedback: Feedback | null;
  file: FileOffer | null;
  /** Gemini answered, because the local model could not be reached. */
  backup: boolean;
  /** Questions to ask next; null: not made yet. */
  suggestions: string[] | null;
  created_at: string;
}

/** A message as the backend saves it. */
export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  answered: boolean;
  sources: SourceReference[];
  retrieved: SourceReference[];
  search_query: string | null;
  /** The message as a correct sentence, if it had mistakes. */
  question: string | null;
  origin: AnswerOrigin;
  web_sources: WebSource[];
  /** The user pressed Stop while this answer was written. */
  stopped: boolean;
  /** The user's rating of this answer. */
  feedback: Feedback | null;
  file: FileOffer | null;
  /** Gemini answered, because the local model could not be reached. */
  backup: boolean;
  /** Questions to ask next; null: not made yet. */
  suggestions: string[] | null;
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  /** Kept at the top of the list. */
  pinned: boolean;
}

export interface ConversationDetail extends ConversationSummary {
  messages: StoredMessage[];
}

export interface HistoryResponse {
  conversations: ConversationSummary[];
}

/** A chat that is kept in memory, as the sidebar shows it. */
export interface ThreadSummary {
  key: string;
  /** null until the first answer has been saved. */
  conversationId: string | null;
  title: string;
  status: "answering" | "failed" | "saved";
}

/** What the useChat hook gives to the components. */
export interface ChatState {
  /** Identifies the open chat, also before it is saved. */
  threadKey: string;
  /** The open chat and the ones answering in the background. */
  threads: ThreadSummary[];
  /** Too many other chats are answering to ask something now. */
  atLimit: boolean;
  messages: ChatMessage[];
  conversationId: string | null;
  isLoading: boolean;
  /** Progress of the current request. Only meaningful while isLoading is true. */
  live: LiveAnswer;
  isLoadingConversation: boolean;
  /** Set when a saved conversation could not be opened. */
  loadError: string | null;
  sendMessage: (text: string, options?: ChatSendOptions) => Promise<void>;
  /** Re-ask the last question and replace the last answer. */
  regenerate: (options?: ChatSendOptions) => Promise<void>;
  openConversation: (id: string) => Promise<void>;
  /** Show a chat from `threads`. */
  openThread: (key: string) => void;
  /** Start a new chat. One that is still answering continues in the background. */
  reset: () => void;
  /** Saved conversations were deleted (one, or all): stop and forget them. */
  forgetConversations: (id?: string) => void;
  /** Rate an answer, or take the rating back with null. Throws if it was not saved. */
  rateAnswer: (messageId: string, feedback: Feedback | null) => Promise<void>;
  /** Stop the answer that is being written. What was written so far is kept. */
  stop: () => void;
  /** Stop was pressed and the backend has not finished yet. */
  isStopping: boolean;
  /** Continue the last answer, if it was stopped, from where it stopped. */
  continueAnswer: () => Promise<void>;
}

/** What the useHistory hook gives to the components. */
export interface HistoryState {
  conversations: ConversationSummary[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  rename: (id: string, title: string) => Promise<void>;
  setPinned: (id: string, pinned: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
}
