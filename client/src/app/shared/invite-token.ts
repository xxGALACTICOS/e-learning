const INVITE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

/**
 * Backend invite tokens are URL-safe base64 strings (usually 43 characters).
 * Kept as a light client-side sanity check; the server validates the token.
 */
export function isValidInviteToken(token: string | null | undefined): token is string {
  return !!token && INVITE_TOKEN_PATTERN.test(token);
}
