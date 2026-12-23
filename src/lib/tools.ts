export type Tool = "summary" | "notes" | "flashcards" | "quiz" | "compare";

/** What the document tools page can do, in the order it is offered. */
export const TOOLS: { value: Tool; label: string; description: string; action: string }[] = [
  {
    value: "summary",
    label: "Summary",
    description: "Read the main points of a whole document.",
    action: "Summarize",
  },
  {
    value: "notes",
    label: "Study notes",
    description: "Get the main ideas, key terms and facts to remember from a document.",
    action: "Write study notes",
  },
  {
    value: "flashcards",
    label: "Flashcards",
    description: "Learn a document with cards you turn over.",
    action: "Make flashcards",
  },
  {
    value: "quiz",
    label: "Quiz",
    description: "Test yourself with multiple-choice questions about a document.",
    action: "Make a quiz",
  },
  {
    value: "compare",
    label: "Compare",
    description: "See what two documents share and where they differ.",
    action: "Compare",
  },
];

/** The address of a tool, with a document already chosen if one is given. */
export function toolLink(tool: Tool, documentId?: string): string {
  return `/tools?${new URLSearchParams({ tool, ...(documentId && { doc: documentId }) })}`;
}
