import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/problem-detail';
import { DigitsOnlyDirective } from '../../shared/digits-only.directive';
import { aadhaarValidator } from '../data/india-validators';
import { Patient } from '../data/patient.model';
import { PatientService } from '../data/patient.service';
import { PatientCard } from '../patient-card/patient-card';

@Component({
  selector: 'app-patient-search',
  imports: [ReactiveFormsModule, DigitsOnlyDirective, PatientCard],
  templateUrl: './patient-search.html',
  styleUrl: './patient-search.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSearch {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly patients = inject(PatientService);
  private readonly router = inject(Router);
  // Only ADMIN may call GET /api/patients/aadhaar/** — hide what the API would reject anyway.
  protected readonly canSearchAadhaar = inject(AuthService).hasAnyRole('ADMIN');

  protected readonly idForm = this.fb.group({ id: ['', [Validators.required, Validators.pattern(/^[1-9]\d*$/)]] });
  protected readonly aadhaarForm = this.fb.group({ aadhaar: ['', [Validators.required, aadhaarValidator]] });

  protected readonly searching = signal(false);
  protected readonly result = signal<Patient | null>(null);
  protected readonly error = signal<string | null>(null);

  protected searchById(): void {
    if (this.idForm.invalid) {
      this.idForm.markAllAsTouched();
      return;
    }
    void this.router.navigate(['/patients', this.idForm.getRawValue().id]);
  }

  protected searchByAadhaar(): void {
    if (this.aadhaarForm.invalid) {
      this.aadhaarForm.markAllAsTouched();
      return;
    }
    this.searching.set(true);
    this.error.set(null);
    this.result.set(null);
    this.patients
      .getByAadhaar(this.aadhaarForm.getRawValue().aadhaar)
      .pipe(finalize(() => this.searching.set(false)))
      .subscribe({
        next: (p) => this.result.set(p),
        error: (err: unknown) =>
          this.error.set(err instanceof ApiError ? err.detail : 'Search failed. Please try again.'),
      });
  }
}
