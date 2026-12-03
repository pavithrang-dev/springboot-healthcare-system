import { Directive, ElementRef, inject, input, numberAttribute } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Strips anything that isn't 0-9 as the user types, then caps the digit count —
 * so pasted values like "2345 6789 0123" or "98765-43210" become valid.
 * Use maxDigits instead of HTML maxlength: maxlength counts spaces/dashes and truncates before they're stripped.
 */
@Directive({
  selector: 'input[appDigitsOnly]',
  host: { '(input)': 'onInput()' },
})
export class DigitsOnlyDirective {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly ngControl = inject(NgControl, { self: true, optional: true });

  readonly maxDigits = input(Infinity, { transform: (v: unknown) => numberAttribute(v, Infinity) });

  onInput(): void {
    const raw = this.el.nativeElement.value;
    const digits = raw.replace(/\D/g, '').slice(0, this.maxDigits());
    if (digits !== raw) {
      if (this.ngControl?.control) {
        this.ngControl.control.setValue(digits);
      } else {
        this.el.nativeElement.value = digits;
      }
    }
  }
}
