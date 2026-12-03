import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { toApiError } from './problem-detail';

/**
 * One place for cross-cutting HTTP error policy:
 *  - 401 on a protected call => token expired/revoked => log out, remember where the user was
 *  - every HttpErrorResponse => ApiError (parsed ProblemDetail), so components stay simple
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) {
        return throwError(() => err);
      }
      // A 401 from /api/auth/login just means wrong credentials — the login form handles it.
      if (err.status === 401 && !req.url.startsWith('/api/auth/')) {
        auth.logout('expired', router.url);
      }
      return throwError(() => toApiError(err));
    }),
  );
};
