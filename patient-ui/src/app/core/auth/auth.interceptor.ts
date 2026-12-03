import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthService } from './auth.service';

/**
 * Attaches "Authorization: Bearer <jwt>" to our own API calls only.
 * Never to third-party URLs (token leakage) and never to /api/auth/** (login must be anonymous).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isOwnApi = req.url.startsWith('/api/') && !req.url.startsWith('/api/auth/');
  const token = isOwnApi ? inject(AuthService).accessToken() : null;
  if (!token) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
