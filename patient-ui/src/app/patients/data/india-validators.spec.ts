import { FormControl } from '@angular/forms';

import {
  aadhaarValidator,
  indianMobileValidator,
  pastDateValidator,
  pinCodeValidator,
  toE164India,
  todayIso,
} from './india-validators';

const check = (validator: typeof aadhaarValidator, value: string) => validator(new FormControl(value));

describe('India validators (mirror Patient.java @Pattern rules)', () => {
  it.each(['234567890123', '999999999999'])('accepts Aadhaar %s', (v) => {
    expect(check(aadhaarValidator, v)).toBeNull();
  });

  it.each(['123456789012', '012345678901', '23456789012', '2345678901234', '2345 6789 012'])(
    'rejects Aadhaar %s',
    (v) => expect(check(aadhaarValidator, v)).toEqual({ aadhaar: true }),
  );

  it.each(['9876543210', '6000000000'])('accepts mobile %s', (v) => {
    expect(check(indianMobileValidator, v)).toBeNull();
  });

  it.each(['5876543210', '987654321', '+919876543210'])('rejects mobile %s', (v) => {
    expect(check(indianMobileValidator, v)).toEqual({ mobile: true });
  });

  it('validates PIN codes', () => {
    expect(check(pinCodeValidator, '600001')).toBeNull();
    expect(check(pinCodeValidator, '060001')).toEqual({ pinCode: true });
    expect(check(pinCodeValidator, '60001')).toEqual({ pinCode: true });
  });

  it('treats empty values as valid so optional fields stay optional', () => {
    expect(check(indianMobileValidator, '')).toBeNull();
    expect(check(aadhaarValidator, '')).toBeNull();
  });

  it('date of birth must be strictly in the past', () => {
    expect(check(pastDateValidator, '1990-01-01')).toBeNull();
    expect(check(pastDateValidator, todayIso())).toEqual({ pastDate: true });
    expect(check(pastDateValidator, '2999-01-01')).toEqual({ pastDate: true });
  });

  it('todayIso uses the local date, not UTC', () => {
    expect(todayIso(new Date(2026, 0, 5, 1, 0))).toBe('2026-01-05');
  });

  it('formats E.164 India numbers', () => {
    expect(toE164India('9876543210')).toBe('+919876543210');
  });
});
