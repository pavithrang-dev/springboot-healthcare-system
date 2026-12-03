import { HttpErrorResponse } from '@angular/common/http';

/** RFC 9457 body produced by the backend's GlobalExceptionHandler. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Bean Validation failures: field name -> message. */
  errors?: Record<string, string>;
}

/** The single error type components deal with — they never see raw HttpErrorResponse. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly title: string,
    readonly detail: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(detail);
    this.name = 'ApiError';
  }
}

const DEFAULT_DETAIL: Record<number, string> = {
  0: 'Cannot reach the server. Check that the backend is running and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested record was not found.',
  409: 'This record conflicts with an existing one.',
  500: 'Something went wrong on the server. Please try again later.',
};

export function toApiError(err: HttpErrorResponse): ApiError {
  const body: ProblemDetail =
    err.error !== null && typeof err.error === 'object' ? (err.error as ProblemDetail) : {};
  const detail = body.detail ?? DEFAULT_DETAIL[err.status] ?? 'Unexpected error.';
  const title = body.title ?? (err.status === 0 ? 'Network error' : err.statusText || 'Error');
  return new ApiError(err.status, title, detail, body.errors ?? {});
}
