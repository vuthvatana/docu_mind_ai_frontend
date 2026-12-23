import { useCallback, useMemo, useRef, useState } from "react";

import {
  countAnswering,
  dropThread,
  findThread,
  MAX_ANSWERING,
  newThread,
  NOTHING_YET,
  patchThread,
  showThread,
  summarizeThreads,
} from "../lib/threads";
import type { Thread, Threads } from "../lib/threads";
import { api, ChatStoppedError, getErrorMessage } from "../services/api";
import type {
  ChatEvent,
  ChatMessage,
  ChatResponse,
  ChatSendOptions,
  ChatState,
  Feedback,
  LiveAnswer,
  StoredMessage,
} from "../types/chat";

interface UseChatOptions {
  /** Called when the first answer of a new conversation was saved while it is open. */
  onConversationCreated: (id: string) => void;
  /** Called after every saved answer, so the history list can refresh. */
  onSaved: () => Promise<void>;
}

function makeId(): string {
  // crypto.randomUUID needs a secure context, so build a simple unique id instead.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeMessage(
  partial: Pick<ChatMessage, "role" | "content"> & Partial<ChatMessage>,
): ChatMessage {
  return {
    id: makeId(),
    sources: [],
    retrieved: [],
    answered: true,
    isError: false,
    search_query: null,
    question: null,
    origin: "documents",
    web_sources: [],
    stopped: false,
    feedback: null,
    file: null,
    backup: false,
    suggestions: null,
    isNew: false,
    created_at: new Date().toISOString(),
    ...partial,
  };
}

function fromStored(message: StoredMessage): ChatMessage {
  return { ...message, isError: false, isNew: false };
}

function fromReply(reply: ChatResponse): ChatMessage {
  return {
    id: reply.message_id,
    role: "assistant",
    content: reply.answer,
    sources: reply.sources,
    retrieved: reply.retrieved,
    answered: reply.answered,
    isError: false,
    search_query: reply.search_query,
    question: reply.question,
    origin: reply.origin,
    web_sources: reply.web_sources,
    stopped: reply.stopped,
    feedback: null,
    file: reply.file,
    backup: reply.backup,
    suggestions: null,
    isNew: true,
    created_at: reply.created_at,
  };
}

function addEvent(live: LiveAnswer, event: ChatEvent): LiveAnswer {
  if (event.type === "status") return { ...live, status: event.text };
  if (event.type === "delta") return { ...live, text: live.text + event.text };
  if (event.type === "reset") return { ...live, text: event.text ?? "" };
  return live;
}

function startThreads(): Threads {
  const first = newThread(makeId());
  return { all: [first], activeKey: first.key };
}

/**
 * Holds the open conversation and talks to the chat and history APIs. A chat that is left
 * while it is answering keeps going in the background, and can be opened again at any time.
 */
export function useChat({
  onConversationCreated,
  onSaved,
}: UseChatOptions): ChatState {
  const [threads, setThreads] = useState<Threads>(startThreads);
  // The latest threads, readable from callbacks without making them depend on state.
  const latest = useRef(threads);
  const callbacks = useRef({ onConversationCreated, onSaved });
  callbacks.current = { onConversationCreated, onSaved };

  const commit = useCallback((next: Threads) => {
    latest.current = next;
    setThreads(next);
  }, []);

  const patch = useCallback(
    (key: string, change: (thread: Thread) => Partial<Thread>) =>
      commit(patchThread(latest.current, key, change)),
    [commit],
  );

  /** The open thread, or null if it cannot take a question now. */
  const readyThread = useCallback((): Thread | null => {
    const state = latest.current;
    const thread = findThread(state, state.activeKey);
    if (!thread || thread.isLoading || thread.isLoadingConversation) return null;
    return countAnswering(state) < MAX_ANSWERING ? thread : null;
  }, []);

  /** Ask `question` in a thread. `messages` is what it shows while the answer is written. */
  const run = useCallback(
    async (
      { key, conversationId }: Thread,
      messages: ChatMessage[],
      question: string,
      regenerate: boolean,
      options: ChatSendOptions = {},
      resumeFrom?: ChatMessage,
    ) => {
      const { documentIds, mode = "documents" } = options;
      const streamId = makeId();
      patch(key, () => ({
        messages,
        isLoading: true,
        isStopping: false,
        streamId,
        failed: false,
        // When continuing, the stopped text stays on the screen and grows.
        live: resumeFrom
          ? { status: "", text: resumeFrom.content }
          : NOTHING_YET,
      }));

      const finish = (added: ChatMessage[], change: Partial<Thread>) =>
        patch(key, (thread) => ({
          messages: [...thread.messages, ...added],
          isLoading: false,
          isStopping: false,
          streamId: null,
          ...change,
        }));

      let reply: ChatResponse;
      try {
        reply = await api.streamChat(
          {
            message: question,
            conversation_id: conversationId,
            regenerate,
            document_ids:
              mode === "documents" && documentIds && documentIds.length > 0
                ? documentIds
                : undefined,
            mode,
            stream_id: streamId,
            resume: resumeFrom ? true : undefined,
          },
          (event) =>
            patch(key, (thread) => ({ live: addEvent(thread.live, event) })),
        );
      } catch (error) {
        // Continuing failed: the stopped answer is still saved, so show it again.
        const before = resumeFrom ? [resumeFrom] : [];
        if (error instanceof ChatStoppedError) {
          // Stopped before anything was written: show that, nothing was saved.
          const stopped = makeMessage({
            role: "assistant",
            content: "",
            stopped: true,
          });
          finish(resumeFrom ? before : [stopped], { failed: !resumeFrom });
          return;
        }
        const failure = makeMessage({
          role: "assistant",
          content: getErrorMessage(error),
          isError: true,
        });
        finish([...before, failure], { failed: true });
        return;
      }

      // The id is set first, so opening the new URL does not load the conversation again.
      finish([fromReply(reply)], { conversationId: reply.conversation_id });
      if (conversationId === null && latest.current.activeKey === key)
        callbacks.current.onConversationCreated(reply.conversation_id);
      await callbacks.current.onSaved();
      // Finished in the background: it is in the history now, and is loaded from there.
      if (!findThread(latest.current, key)?.isLoading)
        commit(dropThread(latest.current, key));
    },
    [commit, patch],
  );

  const sendMessage = useCallback(
    async (text: string, options?: ChatSendOptions) => {
      const question = text.trim();
      const thread = readyThread();
      if (!question || !thread) return;
      const asked = makeMessage({ role: "user", content: question });
      await run(thread, [...thread.messages, asked], question, false, options);
    },
    [readyThread, run],
  );

  const regenerate = useCallback(
    async (options?: ChatSendOptions) => {
      const thread = readyThread();
      if (!thread) return;
      // Find the last question, and drop the answer (or error) that followed it.
      const current = thread.messages;
      const lastUser = [...current]
        .reverse()
        .find((message) => message.role === "user");
      if (!lastUser) return;
      const kept =
        current[current.length - 1]?.role === "assistant"
          ? current.slice(0, -1)
          : current;
      await run(thread, kept, lastUser.content, true, options);
    },
    [readyThread, run],
  );

  const continueAnswer = useCallback(async () => {
    const thread = readyThread();
    if (!thread) return;
    const current = thread.messages;
    const last = current[current.length - 1];
    const question = current[current.length - 2];
    if (!last?.stopped || !last.content || question?.role !== "user") return;
    await run(thread, current.slice(0, -1), question.content, true, {}, last);
  }, [readyThread, run]);

  const openConversation = useCallback(
    async (id: string) => {
      const known = latest.current.all.find(
        (thread) => thread.conversationId === id,
      );
      if (known) {
        commit(showThread(latest.current, known));
        return;
      }
      const { key } = newThread(makeId());
      commit(
        showThread(
          latest.current,
          newThread(key, { conversationId: id, isLoadingConversation: true }),
        ),
      );
      try {
        const detail = await api.getConversation(id);
        patch(key, () => ({
          messages: detail.messages.map(fromStored),
          isLoadingConversation: false,
        }));
      } catch (error) {
        patch(key, () => ({
          conversationId: null,
          loadError: getErrorMessage(error),
          isLoadingConversation: false,
        }));
      }
    },
    [commit, patch],
  );

  const openThread = useCallback(
    (key: string) => {
      const thread = findThread(latest.current, key);
      if (thread) commit(showThread(latest.current, thread));
    },
    [commit],
  );

  const reset = useCallback(
    () => commit(showThread(latest.current, newThread(makeId()))),
    [commit],
  );

  const forgetConversations = useCallback(
    (id?: string) => {
      const isGone = (thread: Thread) =>
        thread.conversationId !== null &&
        (id === undefined || thread.conversationId === id);
      const gone = latest.current.all.filter(isGone);
      for (const { streamId } of gone)
        if (streamId) api.stopChat(streamId).catch(() => undefined);
      if (gone.some((thread) => thread.key === latest.current.activeKey))
        reset();
      commit({
        ...latest.current,
        all: latest.current.all.filter((thread) => !isGone(thread)),
      });
    },
    [commit, reset],
  );

  const rateAnswer = useCallback(
    async (messageId: string, feedback: Feedback | null) => {
      const { activeKey } = latest.current;
      const thread = findThread(latest.current, activeKey);
      const rated = thread?.messages.find((item) => item.id === messageId);
      if (!thread?.conversationId || !rated) return;
      const show = (value: Feedback | null) =>
        patch(activeKey, ({ messages }) => ({
          messages: messages.map((item) =>
            item.id === messageId ? { ...item, feedback: value } : item,
          ),
        }));
      show(feedback);
      try {
        await api.rateAnswer(thread.conversationId, messageId, feedback);
      } catch (error) {
        show(rated.feedback);
        throw error;
      }
    },
    [patch],
  );

  const stop = useCallback(() => {
    const { activeKey } = latest.current;
    const streamId = findThread(latest.current, activeKey)?.streamId;
    if (!streamId) return;
    patch(activeKey, () => ({ isStopping: true }));
    // The backend ends the stream itself, keeping what was written so far.
    api
      .stopChat(streamId)
      .catch(() => patch(activeKey, () => ({ isStopping: false })));
  }, [patch]);

  const active = findThread(threads, threads.activeKey) ?? threads.all[0];
  const summaries = useMemo(() => summarizeThreads(threads), [threads]);

  return {
    threadKey: active.key,
    threads: summaries,
    atLimit: !active.isLoading && countAnswering(threads) >= MAX_ANSWERING,
    messages: active.messages,
    conversationId: active.conversationId,
    isLoading: active.isLoading,
    live: active.live,
    isLoadingConversation: active.isLoadingConversation,
    loadError: active.loadError,
    sendMessage,
    regenerate,
    openConversation,
    openThread,
    reset,
    forgetConversations,
    rateAnswer,
    stop,
    isStopping: active.isStopping,
    continueAnswer,
  };
}
