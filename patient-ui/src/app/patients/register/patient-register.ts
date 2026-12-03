import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/problem-detail';
import { AadhaarPipe } from '../../shared/aadhaar.pipe';
import { DigitsOnlyDirective } from '../../shared/digits-only.directive';
import { VoiceInput } from '../../shared/voice-input';
import {
  aadhaarValidator,
  indianMobileValidator,
  pastDateValidator,
  pinCodeValidator,
  toE164India,
  todayIso,
} from '../data/india-validators';
import { Patient, PatientRegistration } from '../data/patient.model';
import { PatientService } from '../data/patient.service';
import {
  BLOOD_GROUPS,
  GENDERS,
  INDIAN_STATES,
  LANGUAGES,
  MARITAL_STATUSES,
  RELATIONS,
} from '../data/reference-data';

const MESSAGES: Record<string, string> = {
  required: 'This field is required',
  email: 'Enter a valid email address',
  aadhaar: 'Aadhaar must be 12 digits and cannot start with 0 or 1',
  mobile: 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9',
  pinCode: 'PIN code must be 6 digits and cannot start with 0',
  pastDate: 'Date of birth must be in the past',
};

@Component({
  selector: 'app-patient-register',
  imports: [ReactiveFormsModule, RouterLink, DigitsOnlyDirective, AadhaarPipe, VoiceInput],
  templateUrl: './patient-register.html',
  styleUrl: './patient-register.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRegister {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly patients = inject(PatientService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly auth = inject(AuthService);

  protected readonly genders = GENDERS;
  protected readonly bloodGroups = BLOOD_GROUPS;
  protected readonly maritalStatuses = MARITAL_STATUSES;
  protected readonly languages = LANGUAGES;
  protected readonly states = INDIAN_STATES;
  protected readonly relations = RELATIONS;
  protected readonly today = todayIso();

  protected readonly submitting = signal(false);
  protected readonly saved = signal<Patient | null>(null);
  protected readonly formError = signal<string | null>(null);

  // Typed + non-nullable: form.getRawValue() is fully typed and reset() restores defaults, not nulls.
  protected readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    dateOfBirth: ['', [Validators.required, pastDateValidator]],
    gender: ['', Validators.required],
    bloodGroup: [''],
    maritalStatus: [''],
    occupation: ['', Validators.maxLength(100)],
    preferredLanguage: ['English'],

    aadhaarNumber: ['', [Validators.required, aadhaarValidator]],
    mobileNumber: ['', [Validators.required, indianMobileValidator]],
    email: ['', [Validators.email, Validators.maxLength(100)]],

    houseNo: ['', Validators.maxLength(50)],
    street: ['', Validators.maxLength(150)],
    villageOrCity: ['', [Validators.required, Validators.maxLength(100)]],
    district: ['', [Validators.required, Validators.maxLength(100)]],
    state: ['', Validators.required],
    pinCode: ['', [Validators.required, pinCodeValidator]],

    emergencyContactName: ['', Validators.maxLength(150)],
    emergencyContactRelation: [''],
    emergencyContactMobile: ['', indianMobileValidator],
  });

  // Outside the form group on purpose: not sent to the backend yet.
  protected readonly comments = new FormControl('', { nonNullable: true });

  protected error(name: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[name];
    if (!control.errors || !(control.touched || control.dirty)) {
      return null;
    }
    const errors = control.errors;
    if (typeof errors['server'] === 'string') {
      return errors['server'];
    }
    if (errors['maxlength']) {
      return `Maximum ${errors['maxlength'].requiredLength} characters`;
    }
    const key = Object.keys(errors)[0];
    return MESSAGES[key] ?? 'Invalid value';
  }

  protected submit(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    this.submitting.set(true);
    this.patients
      .register(this.toPayload())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (patient) => {
          this.saved.set(patient);
          this.form.reset();
          this.comments.reset();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (err: unknown) => this.applyServerError(err),
      });
  }

  protected registerAnother(): void {
    this.saved.set(null);
  }

  protected reset(): void {
    this.form.reset();
    this.comments.reset();
    this.formError.set(null);
  }

  /** Form model -> API contract: trim text, add +91, send null (not "") for blank optionals. */
  private toPayload(): PatientRegistration {
    const v = this.form.getRawValue();
    const opt = (s: string) => (s.trim() === '' ? null : s.trim());
    return {
      fullName: v.fullName.trim(),
      dateOfBirth: v.dateOfBirth,
      gender: v.gender,
      bloodGroup: opt(v.bloodGroup),
      maritalStatus: opt(v.maritalStatus),
      occupation: opt(v.occupation),
      preferredLanguage: opt(v.preferredLanguage),
      aadhaarNumber: v.aadhaarNumber,
      mobileNumber: toE164India(v.mobileNumber),
      email: opt(v.email),
      houseNo: opt(v.houseNo),
      street: opt(v.street),
      villageOrCity: v.villageOrCity.trim(),
      district: v.district.trim(),
      state: v.state,
      pinCode: v.pinCode,
      emergencyContactName: opt(v.emergencyContactName),
      emergencyContactRelation: opt(v.emergencyContactRelation),
      emergencyContactMobile: v.emergencyContactMobile ? toE164India(v.emergencyContactMobile) : null,
    };
  }

  /** Puts server-side (Bean Validation / unique-constraint) errors next to the offending input. */
  private applyServerError(err: unknown): void {
    if (!(err instanceof ApiError)) {
      this.formError.set('Unexpected error. Please try again.');
      return;
    }
    if (err.status === 409) {
      this.setServerError('aadhaarNumber', err.detail);
    }
    const unmatched: string[] = [];
    for (const [field, message] of Object.entries(err.fieldErrors)) {
      if (field in this.form.controls) {
        this.setServerError(field as keyof typeof this.form.controls, message);
      } else {
        unmatched.push(message);
      }
    }
    this.formError.set([err.detail, ...unmatched].join(' · '));
    this.focusFirstInvalid();
  }

  private setServerError(name: keyof typeof this.form.controls, message: string): void {
    const control = this.form.controls[name];
    control.setErrors({ ...control.errors, server: message });
    control.markAsTouched();
  }

  private focusFirstInvalid(): void {
    queueMicrotask(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.ng-invalid[formControlName]')?.focus(),
    );
  }
}
