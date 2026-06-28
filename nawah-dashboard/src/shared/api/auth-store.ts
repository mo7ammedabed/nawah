/**
 * Access-token store (contract §3).
 *
 * The access token lives ONLY in memory (never localStorage — XSS hardening).
 * The refresh token rides an httpOnly Secure cookie the JS can't read; we get a
 * fresh access token by POST /auth/refresh with `credentials: "include"`.
 *
 * A page reload therefore starts with no access token — call `bootstrapAuth()`
 * (see client.ts) once on app start to silently mint one from the cookie.
 */

type Listener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<Listener>();

export const authStore = {
  get(): string | null {
    return accessToken;
  },
  set(token: string | null): void {
    accessToken = token;
    for (const l of listeners) l(token);
  },
  clear(): void {
    this.set(null);
  },
  isAuthenticated(): boolean {
    return accessToken !== null;
  },
  /** Subscribe to token changes (e.g. to flip the app between signed-in/out). Returns an unsubscribe fn. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
