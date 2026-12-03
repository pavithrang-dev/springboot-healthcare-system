import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../core/http/error.interceptor';
import { PatientRegister } from './patient-register';

describe('PatientRegister', () => {
  let fixture: ComponentFixture<PatientRegister>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined); // jsdom has no layout engine
    await TestBed.configureTestingModule({
      imports: [PatientRegister],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PatientRegister);
    backend = TestBed.inject(HttpTestingController);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => backend.verify());

  function type(name: string, value: string) {
    const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(`[formControlName="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function fillRequired() {
    type('fullName', '  Priya Sharma ');
    type('dateOfBirth', '1992-03-15');
    type('gender', 'Female');
    type('aadhaarNumber', '2345 6789 0123');
    type('mobileNumber', '98765 43210');
    type('villageOrCity', 'Pune');
    type('district', 'Pune');
    type('state', 'Maharashtra');
    type('pinCode', '411001');
  }

  async function submit() {
    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('does not call the API when the form is invalid', async () => {
    await submit();
    backend.expectNone('/api/patients');
    expect(el.querySelectorAll('small.error').length).toBeGreaterThan(0);
  });

  it('sends the API contract: trimmed text, +91 mobile, null for blank optionals', async () => {
    fillRequired();
    await submit();

    const req = backend.expectOne({ method: 'POST', url: '/api/patients' });
    expect(req.request.body).toMatchObject({
      fullName: 'Priya Sharma',
      aadhaarNumber: '234567890123',
      mobileNumber: '+919876543210',
      email: null,
      emergencyContactMobile: null,
      preferredLanguage: 'English',
    });
    req.flush({ ...req.request.body, id: 42, createdAt: '2026-01-01T10:00:00', isActive: true });
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="new-patient-id"]')?.textContent).toBe('42');
  });

  it('shows server-side validation messages next to the matching field', async () => {
    fillRequired();
    await submit();

    backend.expectOne('/api/patients').flush(
      { title: 'Invalid request', detail: 'Validation failed', status: 400, errors: { pinCode: 'PIN code is not serviceable' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    const pinField = el.querySelector('[formControlName="pinCode"]')!.closest('label')!;
    expect(pinField.querySelector('small.error')?.textContent).toContain('PIN code is not serviceable');
    expect(el.querySelector('[data-testid="form-error"]')?.textContent).toContain('Validation failed');
  });

  it('maps a 409 duplicate onto the Aadhaar field', async () => {
    fillRequired();
    await submit();

    backend.expectOne('/api/patients').flush(
      { title: 'Duplicate record', detail: 'A patient with this Aadhaar number is already registered', status: 409 },
      { status: 409, statusText: 'Conflict' },
    );
    await fixture.whenStable();

    const aadhaarField = el.querySelector('[formControlName="aadhaarNumber"]')!.closest('label')!;
    expect(aadhaarField.querySelector('small.error')?.textContent).toContain('already registered');
  });
});
