// Minimal shared-password gate. Good enough to keep a personal/small-team
// app from being wide open; not a replacement for real auth (SSO, per-user
// accounts) if HOZIANA ever needs individual logins or audit trails.

export const AUTH_COOKIE = "hoziana_auth";

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Deterministic token derived from ACCESS_PASSWORD + AUTH_SECRET.
 * Returns null when ACCESS_PASSWORD isn't set, which intentionally
 * disables the auth gate (useful for local dev).
 */
export async function expectedAuthToken(): Promise<string | null> {
  const password = process.env.ACCESS_PASSWORD;
  if (!password) return null;
  const secret = process.env.AUTH_SECRET || "hoziana-default-secret-change-me";
  return sha256Hex(`${secret}:${password}`);
}

/** Returns the auth token to set as a cookie if `candidate` is correct, else null. */
export async function checkPassword(candidate: string): Promise<string | null> {
  const password = process.env.ACCESS_PASSWORD;
  if (!password) return null;
  if (candidate !== password) return null;
  return expectedAuthToken();
}
