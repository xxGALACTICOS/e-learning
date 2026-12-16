# AGENTS.md

Project map for AI coding agents (OpenCode, Claude Code, Cursor, etc.).
Read this first — it should replace most initial codebase exploration.

Canonical location: repository root. `CLAUDE.md` is a symlink to this file.

---

## 1. What this project is

**Edumate** — an e-learning platform for Egyptian school students, built as two apps:

| App | Stack | Location |
| --- | --- | --- |
| Frontend | Angular 22 (standalone components, signals), Tailwind CSS 4, PrimeNG 22, ng-icons, Vitest + jsdom | `client/` |
| Backend | Spring Boot 4.2, Java 21, Spring Security + JWT, JPA/PostgreSQL, Redis, Lombok, AWS S3, Authevo WhatsApp OTP | `server/` |

Also: `docker-compose.yml` (full stack), `figma/` (design references, ignored by git in client).

---

## 2. Commands

### Client (`client/`)

```bash
npm install
npm start                 # ng serve → http://localhost:4200, proxies /api → :8080
npx ng test --watch=false # Vitest, all 44 tests
npm run build             # production build (dist/client)
npx ng build --configuration development  # faster compile check
```

The dev proxy is defined in `client/proxy.conf.json`; the Docker image uses `client/nginx.conf`,
which also proxies `/api/` to `backend:8080` and falls back to `index.html`.

### Server (`server/`)

```bash
./mvnw spring-boot:run            # needs PostgreSQL + Redis (see docker-compose.yml)
./mvnw -q -DskipTests compile     # fast compile check
./mvnw test                       # backend tests
```

### Full stack

```bash
cp .env.example .env   # root .env is the canonical env file; fill secrets
docker compose up --build
```

Defaults: frontend `:4200`, API `:8080`, PostgreSQL `:5432`, Redis `:6379`.
`server/src/main/resources/application.properties` imports `../.env`, `./.env`, and
`server/.env`. `JWT_SECRET` must be a Base64 secret (≥32 bytes) or the app fails at startup.
OTP delivery needs `AUTHEVO_API_KEY`; S3 upload features need the `AWS_*` values.

---

## 3. Repository map

### Client (`client/src/app/`)

| Path | Responsibility |
| --- | --- |
| `main.ts`, `app.config.ts` | Bootstrap; providers: `HttpClient` + `authInterceptor`, router, `PageTitleStrategy` |
| `app.routes.ts` | **All top-level routes.** Lazy `loadComponent`; guards live here |
| `app.ts` / `app.html` | Shell; hides navbar/footer on `/admin`, `/instructor-portal`, `/quiz*` |
| `auth/` | Login, signup, OTP, reset password; `services/auth.service.ts`, `auth.interceptor.ts`, `guards/role.guard.ts` |
| `admin/` | `admin.routes.ts`, `AdminLayout`, dashboard/teachers/students/courses/access-codes pages; mock-data backed |
| `instructor-portal/` | Instructor studio: layout/sidebar, overview, courses, course editor, lesson-item editor, assessments, progress, settings; mock-data backed |
| `courses/` | Public course pages + `CourseService` (in-memory signal store seeded from `data/mock-data.ts`) |
| `lectures/` | Lecture pages, `access-code.service.ts`, `guards/lecture-access.guard.ts` (purchase/access-code unlock) |
| `lessons/` | Lesson playback page, homework service, lesson models |
| `instructors/` | Public instructor profile pages |
| `profile/` | Student profile with mock progress/grades |
| `quiz/` | Instructor and student quiz workspaces (`/quiz/instructor`, `/quiz/student`); mock |
| `shared/` | `navbar/`, `footer/`, `page-title/` (route `title` resolvers) |
| `data/` | `mock-data.ts`, `admin-mock-data.ts` — seeded UI data |
| `tests/` | Manual upload/watch test pages using `/api/v1/e2e/*` |

### Server (`server/src/main/java/e_learning/demo/`)

Package-by-feature: `auth/` (JWT, OTP, current user), `user/` (`UserAccount`, `Role`),
`student/`, `teacher/`, `admin/`, `Course/`, `Lesson/` (+ `Lesson/Types/Quiz/`),
`lessonprogress/`, `enrollment/`, `accesscode/`, `Upload/`, `Webhook/`, `dashboard/`,
`e2e_tests/`, `config/SecurityConfig.java`, `constants/GradeEnum.java`, `common/`.
DTOs live in each feature's `dto/` package.

---

## 4. Auth, roles and route guards (critical)

### Roles

Backend enum `e_learning.demo.user.Role`: `ADMIN`, `TEACHER`, `STUDENT`.
The UI calls `TEACHER` **instructor** — same role, different label.

- Signup (`/signup`) creates **students only**. Password reset and signup require a phone OTP.
- Teachers are created/approved by admins; there is no public teacher signup route in the UI.
- Admins are seeded by `AdminBootstrap` from `APP_BOOTSTRAP_ADMIN_*` env vars.
- `GET /api/auth/login` returns `{ token, id, firstName, lastName, phone, year, role }`.
- `GET /api/auth/me` confirms the live session server-side and returns the same shape without a token.

### Client auth state

`client/src/app/auth/services/auth.service.ts`:

- `AuthUser` = `{ id, firstName, lastName, phone, year, role }`.
- Persists user in `localStorage['e-learning.session']` and JWT in `localStorage['e-learning.token']`.
  Sessions without a valid `role` are discarded on read.
- `authInterceptor` adds `Authorization: Bearer <token>` to every `/api/*` request.
- Signals: `user`, `isLoggedIn`, `role`, `isAdmin`, `isInstructor`, `isStudent`.
- `verifySession()` calls `GET /api/auth/me`, refreshes the stored user/role, caches success for
  5 minutes, and calls `logout()` on failure.
- `homeFor(role)` → `/admin`, `/instructor-portal`, or `/`.
- Login redirects to `?returnUrl=` when present, otherwise to the role home.

### Guards (`client/src/app/auth/guards/role.guard.ts`)

| Guard | Protects |
| --- | --- |
| `authGuard` | Any server-confirmed session (currently unused directly, available for new routes) |
| `adminGuard` | `/admin/**` (applied in `admin/admin.routes.ts`) |
| `instructorGuard` | `/instructor-portal/**`, `/quiz/instructor` |
| `verifiedStudentGuard` | `/profile`, `/quiz/student`, lesson playback route |

All guards are async, validate against the server, redirect guests to
`/login?returnUrl=<url>`, and redirect role mismatches to the role's home.
When adding a protected route, add the matching guard in `app.routes.ts` (or the child
routes file) and keep `navbar.ts` visibility in sync.

### Backend security

`server/.../config/SecurityConfig.java` ends with `.anyRequest().denyAll()`.
**Every new endpoint must be explicitly permitted or authorized there.**
`/api/auth/me` is `authenticated()`. Admin APIs use `hasRole("ADMIN")`, authoring uses
`ADMIN`/`TEACHER`, student progress/watch uses `hasRole("STUDENT")`.

JWT principal quirk: for `STUDENT` the Spring principal is the **phone**; for staff it is the
user **id**. Prefer `@CurrentUser AuthenticatedUser` (id + phone + role) over
`@AuthenticationPrincipal String` in new controllers.

---

## 5. Data-layer reality check

**Most of the UI is mock data, not REST.** Only these use `HttpClient` today:

- `auth/services/auth.service.ts` → `/api/auth/*` (real)
- `tests/components/upload-video-test` and `watch-video-test` → `/api/v1/e2e/*` (no-auth test endpoints)

All admin, instructor portal, course, lecture, lesson, quiz, profile, instructor and home data
come from in-memory signals seeded by `src/app/data/mock-data.ts` and `data/admin-mock-data.ts`.
State resets on reload unless persisted to `localStorage`.

The backend **does** expose real REST endpoints for courses/lessons/quizzes/enrollments/access
codes/uploads, but the client does not consume most of them yet. Before adding a client API call,
check whether the feature is already mock-backed and decide whether to migrate it or stay consistent.

See `INTEGRATION_PLAN.md` for the endpoint-by-endpoint gap inventory, decisions, and phased
backend→frontend migration plan.

---

## 6. Conventions

### Angular

- Standalone components only; no NgModules.
- Prefer `signal`, `computed`, `inject()`; use RxJS only where it already fits.
- Folder per feature/component: `name.ts` + `name.html` (+ `name.css` only when needed).
- Selector prefix `app-`. Tailwind utilities inline; brand palette:
  primary `#4378ea`, text `#263650`, soft bg `#f5f7ff`, borders `#dce3ed`.
  Font is Plus Jakarta Sans (set in `src/styles.css`).
- Specs are co-located `*.spec.ts` (Vitest + jsdom).
- `app.routes.ts` is the single source of truth for top-level routes; component-level pages
  are lazy-loaded. Add `title` via a static string or a resolver in `shared/page-title`.
- Route guards are async — never assume `AuthService.role()` is populated before verification.

### Spring Boot

- Package by feature; controller → service → repository.
- Lombok `@Getter`/`@Setter`/`@RequiredArgsConstructor`; constructor injection.
- DTOs are classes or records in `dto/`; validate requests with `@Valid`.
- Throw `ResponseStatusException` for HTTP errors.
- `spring.jpa.hibernate.ddl-auto=update`; no migration tool — be deliberate about schema changes.
- Grades use `GradeEnum` (`PREP_1`…`SEC_3`); the client maps display labels
  (`"3rd Secondary"` ↔ `SEC_3`) in `AuthService`.

---

## 7. Where to make common changes

| Task | Files |
| --- | --- |
| Add a page / route | `client/src/app/app.routes.ts` + new feature folder |
| Protect a route | `auth/guards/role.guard.ts` + route `canActivate` + `shared/navbar/navbar.{ts,html}` |
| Change nav links / auth links | `shared/navbar/navbar.html`, `navbar.ts`, `navbar.css` |
| Add a backend endpoint | feature `*Controller`/`*Service` + `config/SecurityConfig.java` |
| Change API base / auth header | `auth/services/auth.service.ts`, `auth/services/auth.interceptor.ts`, `client/proxy.conf.json` |
| Global styles / dialogs | `client/src/styles.css` |
| Env/secrets | root `.env` (canonical), `server/src/main/resources/application.properties`, `docker-compose.yml` |

---

## 8. Verification before finishing

```bash
cd client && npx ng test --watch=false && npm run build
cd server && ./mvnw -q -DskipTests compile
```

- The production build currently emits one **pre-existing** warning:
  `instructor-hero.css` exceeds the 4 kB component-style budget. It is not caused by your change.
- When writing guard tests, seed `localStorage` with a valid session and flush
  `/api/auth/me` via `HttpTestingController`; see `auth/guards/role.guard.spec.ts`.
- Route-level instructor portal tests override `AuthService` with a stub because the real guard
  validates against the API; see `instructor-portal-page.spec.ts`.

---

## 9. Gotchas

- `app.ts` hides navbar/footer by checking the URL path. New full-screen areas must be added there.
- Legacy sessions without a `role` are dropped on purpose; users must log in again.
- Admin has no dedicated `/me` endpoint; `/api/auth/me` is the shared session check.
- `AUTHEVO_API_KEY` is the current OTP provider (see `auth/otp/provider/`).
  `server/.env.example` and `OTP_SETUP.md` still document an older Meta WhatsApp setup —
  the root `.env.example` is the current template.
- CORS on the server only allows `http://localhost:4200`; use the dev proxy or Docker (nginx proxy)
  instead of calling the backend from another origin.

