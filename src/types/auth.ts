/** Response of GET /api/auth/me and of signing in or up. */
export interface AuthStatus {
  /** false when the backend runs without accounts. */
  auth_enabled: boolean;
  signup_allowed: boolean;
  /** null when nobody is signed in. */
  username: string | null;
}
