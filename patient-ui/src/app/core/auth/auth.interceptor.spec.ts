import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { fakeJwt, inMinutes } from '../../../testing/fake-jwt';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    sessionStorage.setItem('hc.accessToken', fakeJwt({ sub: 'doctor', role: 'ROLE_DOCTOR', exp: inMinutes(10) }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    sessionStorage.clear();
  });

  it('adds the bearer token to protected API calls', () => {
    http.get('/api/patients').subscribe();
    const req = backend.expectOne('/api/patients');
    expect(req.request.headers.get('Authorization')).toMatch(/^Bearer ey/);
    req.flush([]);
  });

  it('does not send the token to the login endpoint', () => {
    http.post('/api/auth/login', {}).subscribe();
    const req = backend.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('never leaks the token to third-party URLs', () => {
    http.get('https://example.com/api/patients').subscribe();
    const req = backend.expectOne('https://example.com/api/patients');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
