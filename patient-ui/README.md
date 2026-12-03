# patient-ui — Angular frontend (Step 5)

Angular 21 single-page app for the Patient Registration POC (India format: Aadhaar, +91 mobile, PIN code).
Talks to `patient-service` (Spring Boot) over `/api/**` with a JWT issued by `POST /api/auth/login`.

## Run it

```powershell
# 1. Backend (needs PostgreSQL on 5432). JWT_SECRET comes from ../.env
cd ..\patient-service
Get-Content ..\.env | % { if ($_ -match '^([^#=]+)=(.*)$') { Set-Item "env:$($matches[1])" $matches[2] } }
.\mvnw.cmd spring-boot:run

# 2. Frontend (Node >= 20.19 / 22.12 / 24)
cd ..\patient-ui
npm install
npm start            # http://localhost:4200  (proxies /api -> http://localhost:8080)

npm test             # Vitest unit tests (ng test)
npm run build        # production bundle -> dist/patient-ui/browser
```

Demo users (seeded by Flyway `V3`, **POC only**):

| User        | Password       | Role         | Can do                                    |
|-------------|----------------|--------------|-------------------------------------------|
| `reception` | `reception123` | RECEPTIONIST | Register patients                         |
| `doctor`    | `doctor123`    | DOCTOR       | List, view, search by ID                  |
| `admin`     | `admin123`     | ADMIN        | Everything + search by Aadhaar            |

## Structure

```
src/app/
├── core/                       # app-wide singletons, no UI
│   ├── auth/                   # AuthService (signals), JWT decode, interceptor, guards
│   └── http/                   # error interceptor + ProblemDetail -> ApiError
├── patients/
│   ├── data/                   # Patient model, PatientService (HTTP), India validators, reference lists
│   ├── register/               # registration form       (RECEPTIONIST, ADMIN)
│   ├── list/                   # all patients            (DOCTOR, ADMIN)
│   ├── detail/                 # one patient             (DOCTOR, ADMIN)
│   ├── search/                 # by ID / by Aadhaar      (DOCTOR, ADMIN / ADMIN only)
│   └── patient-card/           # presentational component reused by detail + search
├── shared/                     # AadhaarPipe (masking), DigitsOnlyDirective, age()
├── layout/shell.*              # header + role-aware nav for logged-in pages
├── auth/login/                 # login page
└── app.routes.ts               # lazy routes + guards (mirror SecurityConfig.java)
```

## Request flow

```
Component ──► PatientService ──► authInterceptor ──► errorInterceptor ──► fetch('/api/…')
                                   (adds Bearer)      (401 ⇒ logout,        │
                                                       any error ⇒ ApiError) ▼
                    ng serve proxy (dev) / NGINX (prod, Step 9) ──► Spring Security ──► Controller
```

## Design decisions — WHY and WHEN

| Decision | Why | When you'd choose differently |
|---|---|---|
| **Standalone components, no NgModules** | Default since v17; each component declares its own imports, so dependencies are explicit and tree-shakeable. | Only when maintaining a legacy NgModule app. |
| **Signals for state** (`signal`, `computed`, `input()`) | Fine-grained reactivity; Angular 21 is **zoneless** by default, so signals are what tell Angular to re-render. Simple synchronous mental model. | Use **RxJS** for *streams over time* (HTTP, debounced search, websockets). Rule of thumb: RxJS for events/async, signals for state. |
| **Reactive (typed) forms** | 20+ fields, cross-field rules, server-error mapping, unit-testable without the DOM. `NonNullableFormBuilder` gives typed `getRawValue()`. | Template-driven forms for 2–3 field forms. Signal Forms (experimental in v21) once stable. |
| **Validators mirror `@Pattern` in `Patient.java`** | Instant feedback without a round trip. The **server stays the source of truth** — UI validation is UX, not security. | Generate both from one schema (OpenAPI → TS) when many services share contracts. |
| **Server errors mapped onto fields** | Backend returns RFC 9457 `ProblemDetail` with `errors: {field: msg}`; the form shows each message under its input (and 409 → Aadhaar field). | — |
| **Functional interceptors** (`authInterceptor`, `errorInterceptor`) | Cross-cutting concerns in one place; components never touch headers or parse error bodies. | — |
| **Route guards per role** | Hide screens whose API calls would 403. They are **UX only** — anyone can edit JS; `SecurityConfig` is the real gate. | — |
| **Lazy `loadComponent` per route** | A receptionist never downloads list/search code. Initial bundle ≈ 77 kB gzipped. | Eager-load tiny apps where a single bundle is simpler. |
| **Relative `/api` URLs + dev proxy** | Browser sees one origin ⇒ **no CORS** config, no per-env API URL baked into the build. Same build works behind NGINX (Step 9). | Use CORS + absolute URLs when UI and API must live on different domains (e.g. CDN + API Gateway). |
| **JWT in `sessionStorage`** | Survives refresh, cleared when the tab closes (good for shared hospital PCs). Simple for a POC. | **Production:** move to a **BFF + HttpOnly cookie** (Step 4/OIDC). Any token readable by JS can be stolen via XSS. `localStorage` is worse — it persists. |
| **Proactive logout at JWT `exp`** + 401 ⇒ logout | User isn't left on a screen whose next click fails; `returnUrl` brings them back after re-login. | Add **refresh tokens** (silent renew) when sessions must outlive 15 min — comes with OIDC. |
| **Aadhaar masked (`XXXX XXXX 1234`)** | UIDAI guidance: display last 4 digits only; reveal is an explicit action. | Audit-log "reveal" events server-side for real deployments. |
| **No UI library (plain SCSS)** | Keeps the POC dependency-free and the learning focused on Angular itself. | Angular Material / PrimeNG for large apps needing data tables, dialogs, a11y-tested widgets. |
| **Vitest** (Angular 21 default) | Fast, ESM-native; replaced Karma/Jasmine. | — |

## Known backend follow-ups (surfaced while building the UI)

- `GET /api/patients` returns **all** rows — add `Pageable` before data grows.
- `GET /api/patients/aadhaar/{aadhaar}` puts Aadhaar (PII) **in the URL**, so it lands in access logs / proxies. Prefer `POST /api/patients/search` with a body.
- 403s raised by the security filter chain use Spring's default JSON, not `ProblemDetail` (the UI falls back to a generic message). An `AccessDeniedHandler` would unify it.
- `createdBy` is always `null` — set it from the authenticated principal in `PatientService`.
