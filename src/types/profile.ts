/** What the chat knows about the user (mirrors backend/schemas/profile.py). */
export interface Profile {
  /** Empty when there is none. */
  summary: string;
  /** false: the summary is kept, but not used in answers. */
  enabled: boolean;
}

export const SUMMARY_MAX_CHARS = 2000;
