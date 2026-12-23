import type { ChatMessage, LiveAnswer, ThreadSummary } from "../types/chat";

/**
 * The browser allows about 6 connections to one server, and every answer being written uses
 * one. Staying below that keeps the rest of the app working.
 */
export const MAX_ANSWERING = 4;

export const NOTHING_YET: LiveAnswer = { status: "", text: "" };

/** One chat that is kept in memory: the open one, and those still answering. */
export interface Thread {
  /** Stays the same for the whole life of the thread, also before the chat is saved. */
  key: string;
  /** null until the first answer has been saved. */
  conversationId: string | null;
  messages: ChatMessage[];
  isLoading: boolean;
  live: LiveAnswer;
  isStopping: boolean;
  /** The id of the answer being streamed, so Stop knows what to stop. */
  streamId: string | null;
  isLoadingConversation: boolean;
  loadError: string | null;
  /** The last request gave no saved answer, so only this copy knows about it. */
  failed: boolean;
}

export interface Threads {
  all: Thread[];
  activeKey: string;
}

export function newThread(key: string, partial: Partial<Thread> = {}): Thread {
  return {
    key,
    conversationId: null,
    messages: [],
    isLoading: false,
    live: NOTHING_YET,
    isStopping: false,
    streamId: null,
    isLoadingConversation: false,
    loadError: null,
    failed: false,
    ...partial,
  };
}

export function findThread(state: Threads, key: string): Thread | undefined {
  return state.all.find((thread) => thread.key === key);
}

/** Change one thread. Nothing happens if it is gone, so late replies are harmless. */
export function patchThread(
  state: Threads,
  key: string,
  change: (thread: Thread) => Partial<Thread>,
): Threads {
  return {
    ...state,
    all: state.all.map((thread) =>
      thread.key === key ? { ...thread, ...change(thread) } : thread,
    ),
  };
}

/** Show `next`. The thread being left is kept only if it is still answering. */
export function showThread(state: Threads, next: Thread): Threads {
  if (next.key === state.activeKey) return state;
  const others = state.all.filter(
    (thread) =>
      thread.key !== next.key &&
      (thread.key !== state.activeKey || thread.isLoading),
  );
  return { all: [...others, next], activeKey: next.key };
}

/** Forget a thread, unless it is on the screen. */
export function dropThread(state: Threads, key: string): Threads {
  if (key === state.activeKey) return state;
  return { ...state, all: state.all.filter((thread) => thread.key !== key) };
}

export function countAnswering(state: Threads): number {
  return state.all.filter((thread) => thread.isLoading).length;
}

/** What the sidebar shows: chats that are answering, failed, or were just saved. */
export function summarizeThreads(state: Threads): ThreadSummary[] {
  return state.all
    .filter((thread) => thread.messages.length > 0)
    .map((thread) => ({
      key: thread.key,
      conversationId: thread.conversationId,
      title:
        thread.messages.find((message) => message.role === "user")?.content ??
        "New chat",
      status: thread.isLoading
        ? "answering"
        : thread.failed
          ? "failed"
          : "saved",
    }));
}
