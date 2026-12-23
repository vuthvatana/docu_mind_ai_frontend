export type ToolLanguage = "auto" | "en" | "km";
export type SummaryLength = "short" | "detailed";

/** A summary or comparison, in Markdown. */
export interface TextResult {
  content: string;
  /** true when the document was too long to read completely. */
  truncated: boolean;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface FlashcardsResult {
  cards: Flashcard[];
  truncated: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Position of the right option, counted from 0. */
  answer: number;
  explanation: string;
}

export interface QuizResult {
  questions: QuizQuestion[];
  truncated: boolean;
}
