import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Patient, PatientRegistration } from './patient.model';

// Relative URL on purpose: dev uses proxy.conf.json, prod uses NGINX (Step 9) — same origin
// both ways, so no CORS config and no per-environment API URL baked into the bundle.
const BASE_URL = '/api/patients';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);

  register(patient: PatientRegistration): Observable<Patient> {
    return this.http.post<Patient>(BASE_URL, patient);
  }

  getAll(): Observable<Patient[]> {
    return this.http.get<Patient[]>(BASE_URL);
  }

  getById(id: number): Observable<Patient> {
    return this.http.get<Patient>(`${BASE_URL}/id/${id}`);
  }

  getByAadhaar(aadhaar: string): Observable<Patient> {
    return this.http.get<Patient>(`${BASE_URL}/aadhaar/${encodeURIComponent(aadhaar)}`);
  }
}
