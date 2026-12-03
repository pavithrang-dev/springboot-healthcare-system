import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { errorInterceptor } from './error.interceptor';
import { ApiError } from './problem-detail';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let logout: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    logout = vi.spyOn(TestBed.inject(AuthService), 'logout').mockImplementation(() => undefined);
  });

  afterEach(() => backend.verify());

  function capture(url: string): { error?: unknown } {
    const out: { error?: unknown } = {};
    http.get(url).subscribe({ error: (e: unknown) => (out.error = e) });
    return out;
  }

  it('converts a ProblemDetail body into ApiError with field errors', () => {
    const out = capture('/api/patients');
    backend.expectOne('/api/patients').flush(
      { title: 'Invalid request', detail: 'Validation failed', status: 400, errors: { pinCode: 'PIN code is required' } },
      { status: 400, statusText: 'Bad Request' },
    );
    const err = out.error as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.fieldErrors).toEqual({ pinCode: 'PIN code is required' });
  });

  it('falls back to a friendly message when the body is not a ProblemDetail', () => {
    const out = capture('/api/patients');
    backend.expectOne('/api/patients').flush(null, { status: 403, statusText: 'Forbidden' });
    expect((out.error as ApiError).detail).toContain('permission');
  });

  it('logs out on 401 from a protected endpoint', () => {
    capture('/api/patients');
    backend.expectOne('/api/patients').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalledWith('expired', expect.any(String));
  });

  it('does not log out on 401 from the login endpoint (just wrong credentials)', () => {
    capture('/api/auth/login');
    backend.expectOne('/api/auth/login').flush({ detail: 'Invalid username or password' }, { status: 401, statusText: 'Unauthorized' });
    expect(logout).not.toHaveBeenCalled();
  });
});
