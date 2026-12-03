/** Builds an UNSIGNED JWT-shaped string for unit tests (the client never verifies signatures). */
export function fakeJwt(claims: { sub?: string; role?: string; exp?: number }): string {
  const b64url = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims)}.signature`;
}

export const inMinutes = (m: number) => Math.floor(Date.now() / 1000) + m * 60;
