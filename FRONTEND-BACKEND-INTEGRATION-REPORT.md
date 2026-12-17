# Frontend ↔ Backend Integration Report

**Project:** e-learning  
**Audit date:** 17 December 2026  
**Audited branch:** `redesign/warm-ui`  
**Repository:** `/home/the_normal_one/programming/e-learning`  
**Scope:** Angular frontend, Spring Boot API, route guards, authentication, mock-data usage, feature-level API coverage, tests and integration risks.

## 1. Executive summary

The project is no longer in the original state where the majority of the application was driven by mock arrays. A substantial integration pass has connected authentication, public discovery, instructor course authoring, uploads, quizzes, and the admin dashboard to real Spring Boot endpoints.

The integration is nevertheless **partial, not end-to-end complete**. The strongest areas are authentication/session restoration, public course discovery, instructor course/lesson authoring, and admin management. The weakest areas are student account/profile/progress, student homework submission, instructor progress/assessment workflows, instructor profile settings, and older legacy routes/services that still depend on in-memory state.

The most important architectural issue is that the application currently contains **two parallel frontend models**:

1. A newer API-backed path based on explicit API DTOs, `CourseApiService`, mappers, `InstructorCourseStore`, and student learning endpoints.
2. An older UI path based on `CourseService`, the nested Course → Section → Lecture → LessonItem model, `AccessCodeService`, and several mock-data constants.

The newer path is used by the public catalogue, instructor course editor, and the newer material page. Some older pages and services still use the legacy path. This creates inconsistent behaviour depending on which route a user enters and whether the old in-memory cache has been populated.

**Overall assessment:** the core course-management and admin workflows have meaningful backend integration, but the product should not yet be described as fully integrated. The next integration phase should focus on replacing the remaining mock-backed student and instructor workflows and consolidating the legacy course/lesson route model.

## 2. What is genuinely integrated

### 2.1 Authentication and session lifecycle

**Status: API-connected; frontend contract is aligned with cookie authentication.**

The frontend now:

- Sends OTP requests to `POST /api/auth/otp/send` and verifies them through `POST /api/auth/otp/verify`.
- Registers and logs in through `POST /api/auth/register` and `POST /api/auth/login`.
- Uses the backend-issued HttpOnly `access_token` cookie instead of expecting a JWT in the JSON response.
- Adds `withCredentials: true` to API requests through `authInterceptor`.
- Calls `GET /api/auth/me` from an Angular application initializer to restore the session before route activation.
- Calls `POST /api/auth/logout` and clears local session state on logout.
- Uses the invitation-aware signup flow for teachers, including OTP verification and invitation completion.
- Uses the password-reset endpoint with a verified OTP ticket.

The earlier bug where the frontend expected `response.token`, stored it in localStorage, and attached a bearer token was corrected. The backend JWT filter reads the HttpOnly cookie, not a bearer token from local storage.

**Remaining concerns:**

- The frontend role guard relies on the user restored by the startup initializer. This is appropriate while the initializer remains mandatory; tests and future alternate bootstrap paths must preserve that ordering.
- The backend auth response `id` is a role-specific profile ID, not necessarily the underlying `UserAccount` ID. The frontend currently represents it as a generic `id`; keep that distinction explicit when adding profile or ownership endpoints.
- CORS currently allows localhost frontend origins. A deployed frontend origin must be added to backend CORS configuration if the frontend and API are cross-origin.
- No live browser session test was performed as part of this audit.

### 2.2 Public homepage and catalogue

**Status: API-connected for the main course and teacher discovery data.**

- Homepage course discovery uses `GET /api/v1/catalog/courses`.
- Public course details use `GET /api/v1/catalog/courses/{id}`.
- Public teacher discovery uses `GET /api/v1/teachers`.
- The public catalogue and teacher directory have loading, empty, and error states rather than silently falling back to demo course/teacher arrays.
- Public catalogue endpoints are intentionally separate from teacher/admin course-management endpoints.

**Remaining concerns:**

- The backend Course model still has no persisted publication status. The public catalogue therefore cannot reliably distinguish published courses from drafts.
- The backend does not yet model course ownership by teacher. Public course cards cannot reliably identify the owning teacher, and instructor-scoped course lists cannot be enforced by ownership.
- Homepage marketing/statistics content still contains static values (for example, the stats section's `STATS` constant). These should be treated as presentation content, not live backend metrics.
- Some instructor detail/profile pages still use mock instructor/course data even though the homepage directory itself is API-backed.

### 2.3 Instructor course authoring

**Status: substantially API-connected.**

The current implementation includes:

- Typed backend DTOs in `client/src/app/courses/api/course-api.models.ts`.
- HTTP methods in `CourseApiService` for course CRUD, section CRUD, lesson CRUD, material retrieval, quiz operations, upload intents, previews, and watch URLs.
- Explicit mapping from backend grade enums and flat lesson resources into the existing frontend course view model.
- `InstructorCourseStore` to orchestrate API requests and maintain the shared course view-model cache.
- Course list/detail/create/update/delete workflows against `/api/v1/courses`.
- Course authoring aligned to **Course → Sections → Lessons**. Course price belongs to the course, not an individual lecture.
- Section operations represented through the backend's section endpoints. The backend persists sections/section names and lesson ordering according to its current domain model; the frontend should not assume that every legacy lecture-shaped container is a separate persisted entity.
- YouTube tutorial creation and lesson metadata updates through the production lesson endpoints.
- Quiz create/update/preview through the dedicated quiz endpoints rather than treating a quiz as an ordinary uploaded lesson.
- Lesson reorder operations implemented as updates to lesson `position`.

The adapter is important: backend course responses and flat lesson DTOs are not the same shape as the frontend's historical nested model. The frontend now maps between them rather than blindly casting JSON to a UI model.

**Remaining concerns:**

- Some view-model fields remain frontend-only because the backend does not persist them, including publication status and some display metadata.
- The frontend still contains legacy course mutation methods in `CourseService`. They should not be used for production authoring because they mutate only the in-memory cache.
- The compatibility model still includes lecture-shaped containers. This is a transitional adapter, not the canonical backend domain.
- Teacher course ownership is not modelled in the backend, so a teacher's list is not yet a properly tenant/owner-scoped course list.

### 2.4 Instructor file upload and material processing

**Status: production upload path is implemented in the current source.**

The instructor lesson editor now:

1. Requests an upload intent through `POST /api/v1/uploads`.
2. Supplies an `Idempotency-Key`.
3. Uploads the file to the returned presigned S3 URL using the returned method and required headers.
4. Tracks browser upload progress.
5. Opens the authenticated upload-progress SSE endpoint at `GET /api/v1/uploads/{uploadId}/events`.
6. Waits for the backend's S3 webhook confirmation event before showing the lesson as ready.

The production flow is distinct from the public `/api/v1/e2e/**` test endpoints. The E2E endpoints must not be reused by production UI flows.

**Remaining concerns:**

- The browser-to-S3 and S3-webhook lifecycle has not been verified end-to-end against a live configured S3 environment in this audit.
- The non-EventSource fallback uploads the file but does not have the same SSE confirmation UX; it should not be treated as proof that webhook materialization completed.
- Operational failures such as a webhook delay, missing event, expired presigned URL, or SSE disconnect need to be exercised in a real environment.

### 2.5 Admin dashboard

**Status: core dashboard and CRUD flows are API-connected.**

The current `AdminService` reads backend data for:

- Dashboard stats: `GET /api/v1/admin/stats`.
- Students: `GET /api/v1/admin/students`.
- Teachers: `GET /api/v1/admin/teachers`.
- Courses: paginated `GET /api/v1/courses`.
- Access-code batches: `GET /api/v1/access-codes?courseId=...`.

It performs backend mutations for:

- Teacher update/delete.
- Course create/update/delete.
- Access-code batch generation.
- Teacher invitation creation.

The Add Teacher flow now creates a backend invitation and shares the generated signup URL. The invited teacher completes signup through the shared signup/OTP flow and chooses their own password. The admin UI no longer needs to invent or persist a teacher password.

The student directory has been reduced to operations actually supported by the backend. It no longer pretends that unsupported local-only student edit/delete/enrollment operations are persistent.

**Remaining concerns:**

- Backend admin student update/delete endpoints are absent.
- Admin student-to-course enrollment listing/management is not exposed as an admin API.
- Teacher-to-course ownership is not modelled.
- Admin access-code batch loading currently makes a request per course; this can become expensive as the course count grows.
- Admin service tests cover selected HTTP behaviour, but live authenticated admin flows were not exercised in this audit.

## 3. Remaining mock data and local-only behaviour

The repository still contains mock data. Not every constant is a defect: grade labels, static UI copy, and selectable presentation options can legitimately be frontend configuration. The important distinction is whether a value represents persistent business data or merely UI configuration.

### 3.1 Confirmed business-data mocks / local-only workflows

| Area | Current source | What is still local or mocked | Impact |
|---|---|---|---|
| Student profile | `profile/pages/profile-page/profile-page.ts` | Enrolled courses, course progress, grade rows are built from `ENROLLED_COURSES` and `GRADE_ROWS` mock constants. | Profile progress and grades are not authoritative; they do not reflect the student's real enrollments/results. |
| Legacy access-code flow | `lectures/services/access-code.service.ts` | Uses `ACCESS_CODES` from `data/mock-data.ts` and local unlocked-lecture state. | This is not the backend access-code redemption/enrollment contract. It can disagree with real enrollment state. |
| Student homework submissions | `lessons/services/homework.service.ts` | Uploads create an in-memory submission with `URL.createObjectURL(file)`; grading changes only local signals. | Submission disappears on reload and is invisible to the teacher/other sessions. The file is not uploaded to backend storage. |
| Instructor assessments | `instructor-portal/services/instructor-portal.service.ts` | Assessments are derived from homework lesson metadata; submissions come from the local HomeworkService. | It is not a persisted assessment/submission/grading workflow. |
| Instructor progress | `instructor-portal/services/instructor-portal.service.ts` | Progress state starts empty; completion/score/at-risk metrics are calculated from that local state. | No real student roster, progress, engagement, or cohort metrics are loaded. |
| Instructor settings | `instructor-settings-page.ts` and InstructorPortalService | Profile image, bio, and detail badges are local signals; save does not call a backend profile-update endpoint. | Changes disappear on reload and are not visible to public teacher profiles. |
| Instructor public detail page | `instructors/pages/instructor-page/instructor-page.ts` | Uses `INSTRUCTORS`, `INSTRUCTOR_DETAILS`, and `INSTRUCTOR_PAGE_COURSES` mock data. | The public teacher directory can be real while an individual teacher page still displays demo data. |
| Homepage stats | `home/components/stats-section/stats-section.ts` | Uses static `STATS`. | Numbers should not be presented as live platform metrics. |
| Legacy course service | `courses/services/course.service.ts` | Still contains local create/update/duplicate/status/section/lecture/item mutations. | Any production UI still calling these methods can show success without persisting changes. |
| Legacy lesson page | `lessons/pages/lesson-page/lesson-page.ts` | Reads the in-memory CourseService cache and uses local QuizService/HomeworkService. | It is not the current API-backed student material flow. |
| Legacy quiz editor/state | `quiz/services/quiz.service.ts`, `quiz/data/mock-quiz.ts` | QuizService is an in-memory editor/session model; mock quiz data remains in the repository. | Do not mistake this state for persisted quiz data or submitted results. |

### 3.2 Static configuration that is not inherently mock business data

These constants are still imported from `data/mock-data.ts`, but some are UI configuration rather than claims about real users or transactions:

- Academic-year/grade labels used in forms and filters.
- Studio grade definitions and descriptive copy.
- Instructor detail badge options.
- Static navigation or profile tab definitions.

They should eventually move into a clearly named configuration/catalog module, but they do not all need API endpoints.

### 3.3 Test-only mock data

The upload/watch test pages deliberately use `/api/v1/e2e/**` and mock-course creation. They are test utilities, not production integration. Keep them clearly separated and ensure the E2E endpoints are disabled or restricted in production deployments.

## 4. Protected routes and navigation

### 4.1 Current Angular route guard coverage

| Route | Frontend protection | Current behaviour / concern |
|---|---|---|
| `/admin/**` | `roleGuard`, allowed role ADMIN | Correct client-side role gate. Backend also protects `/api/v1/admin/**`. |
| `/instructor-portal/**` | `roleGuard`, allowed role TEACHER | Correct client-side role gate on the parent route; child pages inherit navigation through this parent. |
| `/profile` | None | Accessible without login; page falls back to Guest Student but also shows mock profile/progress content. Decide whether profile should be student-only or intentionally have a guest state. |
| `/course/:courseID` | None | Public course details are intentionally public; enrollment is checked when needed. |
| `/grade/:grade` | None | Public catalogue route; appropriate for discovery. |
| `/course/:courseID/lesson/:lessonId` | No route guard; page performs its own enrollment check | The page manually checks enrollment and then requests the protected watch URL or quiz API. This is not a route-level role gate and must be tested for guest/teacher/admin handling. |
| `/course/:courseID/lecture/:lec_id/**` | `lectureAccessGuard` | Legacy guard uses local CourseService state and mock AccessCodeService, not backend enrollment/access-code state. If course or lecture is missing from cache, it returns `true`. |
| `/quiz/instructor` | None | Instructor-facing route is not protected by the frontend role guard. Backend operations may reject unauthorized API calls, but the UI route itself is reachable. |
| `/quiz/student` | None | Student-facing route is not protected by the frontend role guard. Backend operations may reject unauthorized API calls. |
| `/tests/upload-flow` | None | Test utility route is publicly navigable. Should not be exposed in production builds. |

### 4.2 What the backend protects

Spring Security has a default-deny rule (`anyRequest().denyAll()`) and applies role requirements to sensitive API paths. In particular:

- Admin APIs require ADMIN.
- Teacher profile and authoring endpoints require TEACHER or ADMIN as configured.
- Student dashboard, enrollment, access-code redemption, progress, completion, and quiz operations require STUDENT.
- Student watch URLs require STUDENT.
- Public catalogue, public teacher directory, invite validation/completion, webhooks, and E2E paths are explicitly permitted.

This backend enforcement is the actual security boundary. Angular guards improve navigation and UX; they are not authorization controls and cannot replace backend role checks.

### 4.3 Navigation/auth issues to address

1. Add route-level role guards to `/quiz/instructor` and `/quiz/student`, or remove/restructure these routes if they are no longer part of the intended user journeys.
2. Decide the intended policy for `/profile`; if it is a real account page, require authentication and redirect guests to login with a return URL.
3. Retire or fully rewire the legacy lecture routes and `lectureAccessGuard`. The current guard trusts an in-memory cache and demo access codes; importantly, it allows navigation when it cannot find the course/lecture.
4. Make the new material page explicitly distinguish STUDENT from TEACHER/ADMIN. It currently calls the student enrollment endpoint for any visitor and then the student-only watch endpoint. A teacher/admin preview should use the separate preview endpoint rather than the student watch route.
5. Keep public course discovery public, but ensure every operation that reveals protected material is gated by backend enrollment/role checks.
6. Hide or remove E2E test routes in production builds and review whether the backend's public `/api/v1/e2e/**` matcher is acceptable in production.

## 5. Student learning workflow

**Status: partially integrated; this is the largest remaining product gap.**

The newer student-facing path has real API calls for:

- Checking current enrollments with `GET /api/v1/enrollments/me`.
- Redeeming a course access code with `POST /api/v1/access-codes/redeem`.
- Loading quiz questions, quiz results, and submitting quiz answers through the student quiz endpoints.
- Loading a public course and its lesson summaries.
- Requesting a protected watch URL after enrollment.

However:

- The profile dashboard does not use `GET /api/v1/students/me`, `GET /api/v1/students/me/dashboard`, `GET /api/v1/enrollments/me`, or course progress endpoints to populate its visible progress/grade information.
- Frontend code does not currently call the backend lesson-completion or course-progress endpoints.
- Homework submission still uses local object URLs and in-memory state; there is no connected student homework submission API lifecycle.
- The old `/course/:courseID/lecture/:lec_id/lesson/:lesson_id` page still reads the legacy in-memory course cache, while the newer API-backed course page links to `/course/:courseID/lesson/:lessonId` (MaterialPage). These are separate flows and should not be confused.
- MaterialPage currently checks enrollment before retrieving a watch URL, but the route itself is not guarded. It should handle guest and non-student roles deliberately instead of treating every authenticated role as a student.

**Practical consequence:** a student may browse a real course and redeem a real code, but their profile progress, completion history, homework submission, and parts of the legacy lesson experience are not yet a reliable reflection of backend state.

## 6. Backend domain/API gaps

The following are backend capability gaps, not frontend field-mapping mistakes:

1. **Teacher-course ownership:** no durable association between a teacher and their courses. Teacher course scoping and course-owner authorization cannot be implemented correctly until this exists.
2. **Publication lifecycle:** Course has no persisted draft/published/archived status. Public catalogue filtering cannot enforce publication policy.
3. **Teacher student roster:** `TeacherStudentsService` currently returns an empty list because the relationship is not modelled.
4. **Admin student operations:** no admin student update/delete endpoints and no admin enrollment listing/management endpoint.
5. **Homework workflow:** no complete API for student submission, teacher review/grading, feedback, and file lifecycle is wired into the frontend.
6. **Student progress:** backend progress/completion endpoints exist, but frontend dashboard and lesson flows do not yet consume them consistently.
7. **Instructor profile metadata:** current frontend settings are local; a persistent teacher profile update endpoint/DTO and public profile contract are needed.
8. **Assessment lifecycle:** quiz authoring and student quiz submission exist as separate API areas, but broader assessment scheduling, roster results, and reporting are not a complete instructor assessment dashboard contract.

These gaps should be resolved as explicit domain/API work rather than hidden with fabricated frontend metrics.

## 7. API coverage snapshot

| Domain | Frontend integration | Assessment |
|---|---|---|
| OTP, login, signup, reset, logout, session restore | Yes | Good source-level alignment; live cookie test still needed. |
| Public teacher directory | Yes | Connected. |
| Public course catalogue and details | Yes | Connected; publication/ownership semantics missing. |
| Instructor course list/detail/CRUD | Yes | Connected; ownership model missing. |
| Section and lesson authoring | Yes | Connected through API DTOs and adapters. |
| Quiz authoring/preview | Yes | Connected through dedicated endpoints. |
| Production file upload + SSE confirmation | Yes | Implemented in source; live S3/webhook verification outstanding. |
| Admin stats/students/teachers/courses | Yes | Connected, subject to backend endpoint gaps. |
| Admin teacher invitation | Yes | Connected; end-to-end invitation + OTP test still needed. |
| Admin access-code generation/list | Yes | Connected. |
| Student enrollment/code redemption | Partial/yes | Connected in newer course flow; legacy access-code service remains mock-backed. |
| Student quiz retrieval/submission/results | Yes in service layer | Needs complete route/UX and role testing. |
| Student material/watch | Partial | New material page calls API; role/route handling needs hardening. |
| Student profile/progress/completion | No/partial | Still mock-backed; progress endpoints not consumed. |
| Student homework submission | No | In-memory only. |
| Instructor progress/roster | No | Empty/local state; backend teacher roster returns empty by design. |
| Instructor settings/public profile editing | No | Local-only. |
| Instructor homework grading | No | In-memory only. |

## 8. Validation performed during this audit

### Frontend

Command:

`cd client && npm test -- --watch=false`

Result:

- **27 test files passed**
- **68 tests passed**
- Exit code 0.

Command:

`cd client && npm run build -- --configuration development`

Result:

- Angular development build completed successfully.
- Exit code 0.
- Output: `client/dist/client`.

The test output included Angular warning NG0956 in instructor hero tests about tracking by object identity recreating a collection. This is a performance warning, not a test failure.

### Backend

Command executed:

`cd server && ./mvnw test -q`

The Maven test process completed successfully with explicit marker `MAVEN_TEST_EXIT:0`. The test suite started the Spring Boot context against the local PostgreSQL database; no Maven test failure was reported.

### Not performed

- No live browser login/session test.
- No live authenticated requests against the running backend.
- No browser network-trace audit.
- No live S3 upload + webhook confirmation test.
- No real teacher-invite → OTP → account activation test.
- No role matrix test across STUDENT, TEACHER, ADMIN, and anonymous users.
- No production deployment/CORS verification.

Passing unit tests and a successful Angular build establish compile/test health, not end-to-end integration correctness.

## 9. Prioritized remediation plan

### P0 — Consolidate and secure the student material route

- Make the new API-backed MaterialPage the single student lesson/material route.
- Retire the legacy nested lesson route or migrate it to API-backed data.
- Add deliberate guest/student/teacher/admin handling.
- Ensure student watch access always depends on backend enrollment and role checks.
- Ensure teacher/admin preview uses the dedicated preview endpoint.

### P0 — Remove remaining local-only student transactions

- Implement student homework submission using a real upload/submission API.
- Connect lesson completion and course progress to the existing backend endpoints.
- Replace profile mock enrollment, progress, and grade rows with student dashboard/enrollment/progress APIs.
- Remove or quarantine the legacy mock AccessCodeService from production navigation.

### P1 — Finish instructor workflows

- Add persistent teacher profile metadata endpoints and connect settings.
- Implement teacher-owned course association and authorization.
- Implement real student roster and progress APIs.
- Implement persisted homework submission review/grading.
- Replace local assessment/submission/progress state with API-backed state and explicit empty/error states.

### P1 — Finish domain semantics

- Add course publication status and enforce it in the public catalogue.
- Add course ownership by teacher.
- Add admin student operations and enrollment visibility if they are product requirements.
- Clarify whether sections are first-class persisted entities or merely names/groups over ordered lessons; keep frontend DTOs consistent with that decision.

### P2 — Route and deployment hardening

- Protect quiz routes by role.
- Decide whether profile is private or guest-accessible.
- Hide test routes from production builds.
- Disable/restrict public E2E backend endpoints in production.
- Configure deployed frontend origins in CORS.
- Add integration tests for cookie auth, route role matrix, upload/webhook lifecycle, and student enrollment/watch flow.

## 10. Repository state and audit caveats

- This report was produced from a static inspection of the current working tree on `redesign/warm-ui`.
- The current branch contains uncommitted warm-UI changes in the client. Those changes are separate from the API integration baseline; do not discard them as part of integration cleanup.
- The repository's existing `API-INTEGRATION-AUDIT.md` contains historical notes from earlier passes. Some of its earlier statements (notably that production uploads were not yet wired) are superseded by the current source inspected for this report.
- No application source, backend configuration, database, or deployment configuration was modified as part of this audit. This report file is the only intended addition.
- Static inspection cannot prove that runtime configuration, cookies, database migrations, S3 credentials, CORS, or deployed backend behaviour are correct. Those require live environment tests.
