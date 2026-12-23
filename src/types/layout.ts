import type { ChatState, HistoryState } from "./chat";
import type { DocumentsState } from "./document";
import type { HealthState } from "./health";

/** Data that AppLayout shares with the pages rendered inside it. */
export interface LayoutContext {
  health: HealthState;
  documents: DocumentsState;
  chat: ChatState;
  history: HistoryState;
  openUploadDialog: () => void;
  /** Deletes every saved conversation and clears the open one. */
  clearHistory: () => Promise<void>;
}
