import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { AadhaarPipe } from '../../shared/aadhaar.pipe';
import { ageInYears } from '../../shared/age';
import { Patient } from '../data/patient.model';

/** Presentational ("dumb") component: input in, markup out — no services, trivially reusable/testable. */
@Component({
  selector: 'app-patient-card',
  imports: [DatePipe, AadhaarPipe],
  templateUrl: './patient-card.html',
  styleUrl: './patient-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientCard {
  readonly patient = input.required<Patient>();

  protected readonly revealAadhaar = signal(false);
  protected readonly age = computed(() => ageInYears(this.patient().dateOfBirth));
  protected readonly address = computed(() => {
    const p = this.patient();
    return [p.houseNo, p.street, p.villageOrCity, p.district, p.state].filter(Boolean).join(', ') + ` – ${p.pinCode}`;
  });
}
