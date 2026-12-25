export type Tool = "summary" | "notes" | "flashcards" | "quiz" | "compare";

/** What the document tools page can do, in the order it is offered. */
export const TOOLS: { value: Tool; label: string; short: string; description: string; action: string }[] = [
  {
    value: "summary",
    label: "Summary",
    short: "The main points on one page",
    description: "Read the main points of a whole document.",
    action: "Summarize",
  },
  {
    value: "notes",
    label: "Study notes",
    short: "Key ideas, terms and facts",
    description: "Get the main ideas, key terms and facts to remember from a document.",
    action: "Write study notes",
  },
  {
    value: "flashcards",
    label: "Flashcards",
    short: "Cards to learn from",
    description: "Learn a document with cards you turn over.",
    action: "Make flashcards",
  },
  {
    value: "quiz",
    label: "Quiz",
    short: "Multiple-choice questions",
    description: "Test yourself with multiple-choice questions about a document.",
    action: "Make a quiz",
  },
  {
    value: "compare",
    label: "Compare",
    short: "Two files, side by side",
    description: "See what two documents share and where they differ.",
    action: "Compare",
  },
];

/** The address of a tool, with a document already chosen if one is given. */
export function toolLink(tool: Tool, documentId?: string): string {
  return `/tools?${new URLSearchParams({ tool, ...(documentId && { doc: documentId }) })}`;
}
