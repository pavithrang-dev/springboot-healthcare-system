import { Pipe, PipeTransform } from '@angular/core';

/**
 * "234567890123" -> "XXXX XXXX 0123" (masked) or "2345 6789 0123" (revealed).
 * Masking by default follows UIDAI guidance: only the last 4 digits are shown on screen.
 */
@Pipe({ name: 'aadhaar' })
export class AadhaarPipe implements PipeTransform {
  transform(value: string | null | undefined, reveal = false): string {
    if (!value) {
      return '';
    }
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 12) {
      return reveal ? value : 'XXXX XXXX XXXX';
    }
    const groups = reveal
      ? [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8)]
      : ['XXXX', 'XXXX', digits.slice(8)];
    return groups.join(' ');
  }
}
