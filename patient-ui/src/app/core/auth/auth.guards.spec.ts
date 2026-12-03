import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { fakeJwt, inMinutes } from '../../../testing/fake-jwt';
import { authGuard, roleGuard } from './auth.guards';

describe('auth guards', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/patients' } as RouterStateSnapshot;

  function run(guard: typeof authGuard, role?: string) {
    sessionStorage.clear();
    if (role) {
      sessionStorage.setItem('hc.accessToken', fakeJwt({ sub: 'u', role: `ROLE_${role}`, exp: inMinutes(5) }));
    }
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const result = TestBed.runInInjectionContext(() => guard(route, state));
    const router = TestBed.inject(Router);
    return result instanceof UrlTree ? router.serializeUrl(result) : result;
  }

  afterEach(() => sessionStorage.clear());

  it('authGuard sends anonymous users to login with a returnUrl', () => {
    expect(run(authGuard)).toBe('/login?returnUrl=%2Fpatients');
  });

  it('roleGuard allows permitted roles', () => {
    expect(run(roleGuard('DOCTOR', 'ADMIN'), 'DOCTOR')).toBe(true);
  });

  it('roleGuard sends other roles to /forbidden', () => {
    expect(run(roleGuard('DOCTOR', 'ADMIN'), 'RECEPTIONIST')).toBe('/forbidden');
  });
});
