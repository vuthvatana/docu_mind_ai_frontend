/** Response of GET /api/dashboard (mirrors backend/schemas/dashboard.py). */

export type Outcome = "documents" | "web" | "general" | "not_found";

export interface CountItem {
  name: string;
  count: number;
}

export interface DayCount {
  /** YYYY-MM-DD in the browser's time zone. */
  date: string;
  count: number;
}

export interface DocumentStats {
  total: number;
  indexed: number;
  processing: number;
  failed: number;
  passages: number;
  size_bytes: number;
  folders: number;
  by_type: CountItem[];
}

export interface CitedDocument {
  id: string;
  filename: string;
  count: number;
}

export interface LowRatedAnswer {
  conversation_id: string;
  question: string;
  created_at: string;
}

export interface DashboardData {
  days: number;
  documents: DocumentStats;
  questions: number;
  /** In the same number of days before the period. Missing from an older backend. */
  questions_before?: number;
  questions_per_day: DayCount[];
  outcomes: Record<Outcome, number>;
  ratings_up: number;
  ratings_down: number;
  low_rated: LowRatedAnswer[];
  most_cited: CitedDocument[];
  never_cited: string[];
}
