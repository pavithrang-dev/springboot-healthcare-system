import { fakeJwt, inMinutes } from '../../../testing/fake-jwt';
import { decodeJwt, toSessionUser } from './jwt';

describe('jwt', () => {
  it('decodes the payload of a JWT', () => {
    const token = fakeJwt({ sub: 'doctor', role: 'ROLE_DOCTOR', exp: 2_000_000_000 });
    expect(decodeJwt(token)).toEqual({ sub: 'doctor', role: 'ROLE_DOCTOR', exp: 2_000_000_000 });
  });

  it('returns null for malformed tokens', () => {
    expect(decodeJwt('not-a-jwt')).toBeNull();
    expect(decodeJwt('a.%%%.c')).toBeNull();
  });

  it('maps Spring authority "ROLE_X" to role "X"', () => {
    const user = toSessionUser(fakeJwt({ sub: 'admin', role: 'ROLE_ADMIN', exp: inMinutes(15) }));
    expect(user?.username).toBe('admin');
    expect(user?.role).toBe('ADMIN');
  });

  it('rejects expired tokens', () => {
    expect(toSessionUser(fakeJwt({ sub: 'admin', role: 'ROLE_ADMIN', exp: inMinutes(-1) }))).toBeNull();
  });

  it('rejects unknown roles and missing claims', () => {
    expect(toSessionUser(fakeJwt({ sub: 'x', role: 'ROLE_HACKER', exp: inMinutes(5) }))).toBeNull();
    expect(toSessionUser(fakeJwt({ role: 'ROLE_ADMIN', exp: inMinutes(5) }))).toBeNull();
    expect(toSessionUser(null)).toBeNull();
  });
});
