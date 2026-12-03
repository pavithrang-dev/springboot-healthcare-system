import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Same regexes as the @Pattern annotations on Patient.java. Client-side validation is for
// instant feedback; the server's Bean Validation remains the source of truth.
export const INDIA_PATTERNS = {
  /** UIDAI: 12 digits, first digit 2-9. */
  aadhaar: /^[2-9]\d{11}$/,
  /** TRAI: 10-digit mobile numbers start with 6, 7, 8 or 9 (entered without +91). */
  mobile: /^[6-9]\d{9}$/,
  /** India Post: 6 digits, first digit 1-9. */
  pinCode: /^[1-9]\d{5}$/,
} as const;

function patternValidator(pattern: RegExp, errorKey: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (value === null || value === '') {
      return null; // emptiness is Validators.required's job, so optional fields stay optional
    }
    return pattern.test(value) ? null : { [errorKey]: true };
  };
}

export const aadhaarValidator = patternValidator(INDIA_PATTERNS.aadhaar, 'aadhaar');
export const indianMobileValidator = patternValidator(INDIA_PATTERNS.mobile, 'mobile');
export const pinCodeValidator = patternValidator(INDIA_PATTERNS.pinCode, 'pinCode');

/** Mirrors @Past: strictly before today (in the user's local time zone). */
export const pastDateValidator: ValidatorFn = (control) => {
  const value = control.value as string | null;
  if (!value) {
    return null;
  }
  return value < todayIso() ? null : { pastDate: true };
};

/** yyyy-MM-dd in local time — toISOString() would be UTC and off by a day before 05:30 IST. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function toE164India(tenDigits: string): string {
  return `+91${tenDigits}`;
}
