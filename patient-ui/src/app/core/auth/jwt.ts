import { ROLES, Role, SessionUser } from './auth.models';

export interface JwtPayload {
  sub?: string;
  role?: string;
  iat?: number;
  exp?: number;
}

/**
 * Decodes (does NOT verify) a JWT payload. The browser never holds the signing key,
 * so this is for UX only (show username, hide menus); the backend re-verifies on every call.
 */
export function decodeJwt(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload;
  } catch {
    return null;
  }
}

/** Returns null for malformed, role-less or expired tokens. */
export function toSessionUser(token: string | null, now = Date.now()): SessionUser | null {
  if (!token) {
    return null;
  }
  const payload = decodeJwt(token);
  if (!payload?.sub || !payload.exp || !payload.role) {
    return null;
  }
  const role = payload.role.replace(/^ROLE_/, '');
  if (!(ROLES as readonly string[]).includes(role)) {
    return null;
  }
  const expiresAt = payload.exp * 1000;
  if (expiresAt <= now) {
    return null;
  }
  return { username: payload.sub, role: role as Role, expiresAt };
}
