import { BookOpenCheck, Columns2, FileText, Layers, ListChecks } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Tool } from "./tools";

export const TOOL_ICONS: Record<Tool, LucideIcon> = {
  summary: FileText,
  notes: BookOpenCheck,
  flashcards: Layers,
  quiz: ListChecks,
  compare: Columns2,
};
