import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { fakeJwt, inMinutes } from '../../../testing/fake-jwt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  afterEach(() => sessionStorage.clear());

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    return {
      auth: TestBed.inject(AuthService),
      backend: TestBed.inject(HttpTestingController),
      router: TestBed.inject(Router),
    };
  }

  it('stores the token and exposes the user after login', () => {
    const { auth, backend } = setup();
    let role: string | undefined;
    auth.login({ username: 'reception', password: 'pw' }).subscribe((u) => (role = u.role));
    backend
      .expectOne({ method: 'POST', url: '/api/auth/login' })
      .flush({ token: fakeJwt({ sub: 'reception', role: 'ROLE_RECEPTIONIST', exp: inMinutes(15) }) });

    expect(role).toBe('RECEPTIONIST');
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.homeRoute()).toBe('/patients/register');
    expect(sessionStorage.getItem('hc.accessToken')).toBeTruthy();
  });

  it('restores a valid session from sessionStorage on startup', () => {
    sessionStorage.setItem('hc.accessToken', fakeJwt({ sub: 'doctor', role: 'ROLE_DOCTOR', exp: inMinutes(5) }));
    const { auth } = setup();
    expect(auth.user()?.username).toBe('doctor');
    expect(auth.hasAnyRole('DOCTOR', 'ADMIN')).toBe(true);
    expect(auth.hasAnyRole('RECEPTIONIST')).toBe(false);
  });

  it('discards an expired stored token', () => {
    sessionStorage.setItem('hc.accessToken', fakeJwt({ sub: 'doctor', role: 'ROLE_DOCTOR', exp: inMinutes(-5) }));
    const { auth } = setup();
    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('hc.accessToken')).toBeNull();
  });

  it('logout clears the session and navigates to /login with a reason', () => {
    sessionStorage.setItem('hc.accessToken', fakeJwt({ sub: 'admin', role: 'ROLE_ADMIN', exp: inMinutes(5) }));
    const { auth, router } = setup();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    auth.logout('expired', '/patients/7');

    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('hc.accessToken')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'expired', returnUrl: '/patients/7' },
    });
  });
});
