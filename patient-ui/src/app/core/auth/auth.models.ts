// Mirrors the backend Role enum (without Spring's "ROLE_" prefix).
export const ROLES = ['ADMIN', 'DOCTOR', 'RECEPTIONIST'] as const;
export type Role = (typeof ROLES)[number];

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface SessionUser {
  username: string;
  role: Role;
  /** Epoch millis taken from the JWT "exp" claim. */
  expiresAt: number;
}
