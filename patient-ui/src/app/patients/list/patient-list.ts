import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../core/http/problem-detail';
import { AadhaarPipe } from '../../shared/aadhaar.pipe';
import { ageInYears } from '../../shared/age';
import { Patient } from '../data/patient.model';
import { PatientService } from '../data/patient.service';

@Component({
  selector: 'app-patient-list',
  imports: [DatePipe, RouterLink, AadhaarPipe],
  templateUrl: './patient-list.html',
  styleUrl: './patient-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientList implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly router = inject(Router);

  protected readonly patients = signal<Patient[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly query = signal('');

  // Client-side filter: fine for a POC. At scale, move to server-side paging/search (Spring Data Pageable).
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) {
      return this.patients();
    }
    return this.patients().filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.villageOrCity.toLowerCase().includes(q) ||
        p.mobileNumber.includes(q) ||
        String(p.id) === q,
    );
  });

  protected readonly ageOf = ageInYears;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.patientService.getAll().subscribe({
      next: (list) => {
        this.patients.set([...list].sort((a, b) => b.id - a.id));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(err instanceof ApiError ? err.detail : 'Could not load patients.');
        this.loading.set(false);
      },
    });
  }

  protected open(patient: Patient): void {
    void this.router.navigate(['/patients', patient.id]);
  }
}
