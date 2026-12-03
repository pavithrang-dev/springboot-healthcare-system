import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiError } from '../../core/http/problem-detail';
import { Patient } from '../data/patient.model';
import { PatientService } from '../data/patient.service';
import { PatientCard } from '../patient-card/patient-card';

@Component({
  selector: 'app-patient-detail',
  imports: [RouterLink, PatientCard],
  template: `
    <header class="page-header">
      <h1>Patient record</h1>
      <a routerLink="/patients" class="btn">← All patients</a>
    </header>
    @if (loading()) {
      <p class="muted" aria-live="polite">Loading…</p>
    } @else if (error(); as message) {
      <div class="alert alert-error" role="alert">{{ message }}</div>
    } @else if (patient(); as p) {
      <app-patient-card [patient]="p" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDetail implements OnInit {
  private readonly patientService = inject(PatientService);

  /** Bound from the ":id" route param via withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly patient = signal<Patient | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.id());
    if (!Number.isInteger(id) || id <= 0) {
      this.error.set('Invalid patient ID.');
      this.loading.set(false);
      return;
    }
    this.patientService.getById(id).subscribe({
      next: (p) => {
        this.patient.set(p);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(err instanceof ApiError ? err.detail : 'Could not load patient.');
        this.loading.set(false);
      },
    });
  }
}
