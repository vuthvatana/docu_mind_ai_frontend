import type { DashboardData } from "../types/dashboard";
import type { DocumentInfo } from "../types/document";

export interface Todo {
  /** Changes when there is something new to do, so a hidden task can come back. */
  id: string;
  tone: "danger" | "warn" | "info";
  title: string;
  detail: string;
  action: string;
  /** Where the action goes; "upload" opens the upload dialog. */
  to: string;
}

const MIN_QUESTIONS = 5; // with fewer, a share says nothing
const NOT_FOUND_SHARE = 0.2;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What the user can do to get better answers, the most urgent first. */
export function dashboardTodos(
  data: DashboardData,
  documents: Pick<DocumentInfo, "id" | "filename" | "status" | "shared">[],
): Todo[] {
  const todos: Todo[] = [];
  const own = documents.filter((doc) => !doc.shared);

  const failed = own.filter((doc) => doc.status === "failed");
  if (failed.length > 0)
    todos.push({
      id: `failed:${failed.map((doc) => doc.id).sort().join(",")}`,
      tone: "danger",
      title: `${count(failed.length, "document")} could not be read`,
      detail: failed.map((doc) => doc.filename).join(", "),
      action: "Upload again",
      to: "upload",
    });

  if (data.documents.total === 0 && documents.length === 0)
    todos.push({
      id: "first-document",
      tone: "info",
      title: "Upload your first document",
      detail: "Then you can ask questions about it and get answers with sources.",
      action: "Upload",
      to: "upload",
    });

  const { documents: found, web, not_found: missing } = data.outcomes;
  const asked = found + web + missing;
  if (asked >= MIN_QUESTIONS && missing / asked >= NOT_FOUND_SHARE)
    todos.push({
      // Comes back when the number of unanswered questions has doubled.
      id: `not-found:${Math.floor(Math.log2(missing))}`,
      tone: "warn",
      title: `${count(missing, "question")} had no answer`,
      detail: `Out of ${asked} in Documents mode. A document about those subjects would help.`,
      action: "Add a document",
      to: "upload",
    });

  const [latest] = data.low_rated;
  if (latest)
    todos.push({
      id: `rated-down:${latest.created_at}`,
      tone: "warn",
      title: `Check ${count(data.ratings_down, "answer")} you rated down`,
      detail: `Latest: ${latest.question || "(question not saved)"}`,
      action: "Open chat",
      to: `/c/${latest.conversation_id}`,
    });

  const unused = own.find((doc) => doc.status === "indexed" && data.never_cited.includes(doc.filename));
  if (unused)
    todos.push({
      id: `unused:${unused.id}`,
      tone: "info",
      title: `Try asking about ${unused.filename}`,
      detail: `No answer used it in the last ${data.days} days.`,
      action: "Ask about it",
      to: `/?doc=${encodeURIComponent(unused.id)}`,
    });
  return todos;
}
