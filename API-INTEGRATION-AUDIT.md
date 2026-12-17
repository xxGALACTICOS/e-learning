# Frontend ↔ Backend API Integration Audit

**Project:** e-learning  
**Audit date:** 2026-12-17  
**Scope:** Angular client under `client/src/app`; Spring Boot API under `server/src/main/java/e_learning/demo`. Static source audit; no application files were modified and no live HTTP contract tests were run.

## Executive summary

The suspected response-field mismatch is real in authentication, but it is not the main integration problem. The larger issue is that most of the Angular application is still backed by in-memory mock data and has no HTTP integration with the Spring Boot API. The UI therefore models a much richer, nested course/lecture/lesson domain than the backend currently exposes.

The only production-facing API calls found in the Angular app are the auth/OTP calls in `AuthService`. The other HTTP calls found are isolated E2E test-page calls under `client/src/app/tests`, targeting explicitly public test endpoints. Course, instructor portal, admin, homework, and quiz workflows currently operate on local signals/mock arrays rather than backend endpoints.

## Severity-ranked findings

### P0 — Authentication response contract is incompatible

**Frontend:** `client/src/app/auth/services/auth.service.ts`  
**Backend:** `AuthController`, `AuthService`, `AuthResponse`, `AuthCookieService`

The Angular `AuthResponse` interface requires:

- `token`
- `id`
- `firstName`
- `lastName`
- `phone`
- `year`
- `role`

The backend `AuthResponse` actually returns:

- `id`
- `firstName`
- `lastName`
- `phone`
- `year`
- `role`

There is **no `token` field** in the JSON body. The backend deliberately sends the JWT as an HttpOnly `access_token` cookie. The frontend nevertheless reads `response.token` in `setSession()` and writes it to localStorage. At runtime this stores the string representation of an undefined value, not a usable JWT.

The frontend interceptor then sends `Authorization: Bearer <localStorage token>`. The backend JWT filter does not read the Authorization header; it extracts the JWT exclusively from the `access_token` cookie. Thus the bearer-token code is not part of the actual backend auth contract. Same-origin requests can still carry the cookie automatically, but the localStorage token path is invalid and misleading.

**Impact:** login/register may appear to succeed because the cookie is set by the response, but the client’s declared response contract and token persistence are wrong. Any code expecting a body token or a working bearer header will fail. The client also has no call to `GET /api/auth/me` to rehydrate a server-authoritative session after refresh.

**Fix direction:** choose one auth contract and make both sides explicit. Given the backend's existing HttpOnly-cookie design, remove `token` from the frontend response interface, stop persisting a JWT in localStorage, configure credential handling only if the frontend/backend are cross-origin, and add a startup `/api/auth/me` session restoration flow. Keep the interceptor from attaching a bogus bearer token.

### P0 — The main application features are not wired to the API

**Frontend files:** `courses/services/course.service.ts`, `instructor-portal/services/instructor-portal.service.ts`, `admin/services/admin.service.ts`, `lessons/services/homework.service.ts`, `quiz/services/quiz.service.ts`

These services use signals initialized from `MOCK_COURSES`, `INSTRUCTORS`, `MOCK_INSTRUCTOR_ASSESSMENTS`, `MOCK_STUDENT_PROGRESS`, `MOCK_STUDENT_SUBMISSIONS`, `mockStudents`, `mockTeachers`, and `mockAdminCourses`. The course and instructor services implement create/update/delete operations locally. The admin service likewise mutates local arrays.

A source search found no normal feature-service `HttpClient` calls for courses, instructor portal, admin, homework, or quiz. The HTTP calls found outside auth are in the dedicated E2E upload/watch test components only.

**Impact:** UI operations can look successful while changing only browser memory. Data is lost on reload and is not shared with other users or persisted in the backend. Backend changes will not automatically appear in the UI. This is not merely a missing response property; there is no production request/response mapping for most screens yet.

**Fix direction:** treat this as an integration phase, not a field-renaming patch. Add API clients per domain, explicit transport DTOs, mapping/adaptation into view models, loading/error states, and replace mock-backed mutations one workflow at a time.

### P1 — Course view-model shape does not match backend course resources

**Frontend:** `Course`, `Section`, `Lecture`, `LessonItem` in client models  
**Backend:** `CourseController`, `CourseLessonsResponse`, `LessonResponse`, `LessonDetailResponse`

The frontend course model expects a rich object with fields such as:

- `title`, `instructor`, `year`, `subject`, `image`, `code`, `term`, `status`, `enrolledStudents`, `updatedAt`, `isPurchased`
- nested `sections[]`, each with `lectures[]`
- nested lecture `items[]` with frontend content types such as `video`, `pdf`, `article`, `quiz`, `homework`

The backend `CourseLessonsResponse` is much smaller and flat:

- `id`, `name`, `description`, `grade`, `price`, `coverImage`, `lessons[]`

Backend lesson DTOs expose `id`, `name`, `description`, `type`, `sectionName`, `position`, `materialId`, `courseId`, and, for details, `objectKey`, `url`, `contentType`, `sizeBytes`.

There is no backend response field for frontend `title`, `instructor`, `year`, `subject`, `image`, `sections`, `lectures`, `items`, or the UI-only status/engagement metadata. Conversely, frontend code expects nested sections/lectures while the API returns a flat ordered lesson list with `sectionName` and `position`.

**Impact:** assigning API responses directly to `Course[]` will leave required properties undefined and break templates and nested traversals such as `course.sections.flatMap(...)`.

**Fix direction:** define API DTO interfaces matching backend JSON exactly, then map them to a deliberate frontend view model. Group lessons into sections by `sectionName` and map lesson types explicitly. Do not cast backend JSON directly to `Course`.

### P1 — Course list endpoint is paginated and role-restricted

**Backend:** `GET /api/v1/courses` in `CourseController`

The endpoint returns Spring Data `Page<Course>`, not a plain array. It accepts `grade`, `page` (0-based), and `size`. It requires ADMIN or TEACHER. The frontend's course service currently exposes a synchronous `Course[]` from a local signal and has no pagination or grade-query handling.

The single-course endpoint `GET /api/v1/courses/{id}` also requires ADMIN or TEACHER. However, the public course/lesson UI routes include student-facing pages. A student-facing screen cannot assume that these authoring/catalog endpoints are available to a STUDENT.

**Impact:** even after adding a GET call, a plain-array assumption will be wrong; student screens may receive 403 from endpoints restricted to ADMIN/TEACHER.

**Fix direction:** unwrap the Spring Page structure in the API layer and decide which catalog/detail endpoints should be student-readable. Use student-specific dashboard/enrollment endpoints where that is the intended contract, or change backend authorization deliberately.

### P1 — Lesson type and media representation are incompatible

**Frontend:** `LessonContentType = 'video' | 'pdf' | 'article' | 'quiz' | 'homework'`  
**Backend:** `LessonType` enum and lesson/upload DTOs

The backend uses domain enum values such as `TUTORIAL` and `ATTACHMENT` (and documents QUIZ as unsupported for the upload-intent flow). The frontend uses lowercase UI types. The backend's material data is represented using `materialId`, `objectKey`, `url`, `contentType`, and `sizeBytes`; the frontend expects fields such as `videoId`, `videoUrl`, `fileUrl`, `fileName`, `fileSize`, and embedded `quiz` data.

There is no one-to-one JSON mapping. In particular, an API lesson does not directly contain the frontend's `items[]` structure or its `completed` flag.

**Impact:** lesson rendering and media playback will fail or display incomplete content if API DTOs are cast to `LessonItem`.

**Fix direction:** map backend `LessonType` to frontend content types in one adapter. Use `/watch` for the temporary student playback/download URL; do not treat `objectKey` as a playable URL. Model quiz/homework content separately until the backend has those resource contracts.

### P1 — Upload workflow: E2E request matches, production flow is different

**Frontend E2E:** `tests/components/upload-video-test/upload-video-test.ts`  
**Backend:** `UploadController`, `CreateUploadRequest`, `UploadResponse`, `E2eUploadTestController`

The isolated E2E upload page calls:

- `POST /api/v1/e2e/courses/mock`
- `POST /api/v1/e2e/uploads`
- `POST /api/v1/e2e/uploads/confirm`

Those paths exist in `E2eUploadTestController`, and the upload-intent request fields line up with `CreateUploadRequest`: `fileName`, `contentType`, `sizeBytes`, `courseId`, `type`, `lessonName`, `lessonDescription`, `sectionName`, `position`. The E2E component's expected `presignedUrl`, `method`, `requiredHeaders`, and `objectKey` match `UploadResponse`.

However, the production endpoint is `POST /api/v1/uploads`, requires an ADMIN/TEACHER JWT and the `Idempotency-Key` header. The E2E endpoints are explicitly public test endpoints and must not be used as production integration paths. After upload, production confirmation is driven by the S3 webhook; the normal upload controller does not expose the E2E `/confirm` endpoint.

**Impact:** the test page validates a test-only flow, not the production authorization and lifecycle. Copying its URLs into the actual instructor UI would create a security and environment-contract problem.

**Fix direction:** implement the production client against `POST /api/v1/uploads`, then handle the webhook-driven completion lifecycle and query the resulting course lessons. Keep E2E endpoints isolated and disabled/restricted in production deployments.

### P1 — Watch test response and production watch route differ in authorization and shape assumptions

**Frontend E2E:** `tests/components/watch-video-test/watch-video-test.ts`  
**Backend:** `E2eLessonWatchTestController`, `LessonWatchResponse`

The E2E page calls `GET /api/v1/e2e/courses/{courseId}/lessons` and `GET /api/v1/e2e/courses/{courseId}/lessons/{lessonId}/watch`. These routes exist and return `LessonResponse[]` and `LessonWatchResponse`. The page correctly reads `res.url`, and its local `E2eLesson` interface matches the lesson summary DTO's `id`, `name`, `description`, `type`, `sectionName`, `position`, `materialId`, and `courseId` fields.

The real student watch route is `GET /api/v1/courses/{courseId}/lessons/{lessonId}/watch`, requires STUDENT role and enrollment, and returns `lessonId`, `materialId`, `objectKey`, `url`, `contentType`, `sizeBytes`, and `expiresInSeconds`. The E2E route bypasses enrollment and is explicitly test-only.

**Impact:** relying on the E2E page as proof of production access control or enrollment behavior is insufficient.

**Fix direction:** use the production route from the student lesson flow and test both enrolled and non-enrolled users.

### P2 — Admin UI data model is not the backend admin contract

**Frontend:** `AdminService` and `admin/models/*`  
**Backend:** `AdminController` and `admin/dto/*`

The frontend admin screens use local mock collections and local-only CRUD. The backend exposes specific endpoints for teacher creation/list/review/update/delete, student list, teacher-student list, and stats. The backend stats DTO contains `totalStudents`, `totalTeachers`, `totalCourses`, and `pendingTeachers`; the frontend's computed totals are derived from local mock arrays and its course/student/teacher models should not be assumed to match the server DTOs.

The backend explicitly documents that teacher-to-course ownership is not modeled yet, so `GET /api/v1/admin/teachers/{teacherId}/students` and the teacher's own students endpoint return empty lists until that relationship exists.

**Impact:** admin dashboard counts and CRUD changes are not authoritative; teacher-student views can be empty by backend design, not because the frontend missed a field.

**Fix direction:** map each admin DTO explicitly, replace local CRUD with the corresponding HTTP method, and represent the teacher-student ownership limitation in the UI until the relationship is implemented.

### P2 — Authenticated user/profile identity has multiple meanings

The backend auth response `id` is a role-specific profile ID (student ID, teacher ID, or admin ID), while the JWT identifies the underlying `UserAccount`. The frontend currently models a generic `id` but does not model role-specific profile identity or fetch `/api/auth/me`.

**Impact:** future profile/admin/teacher requests may accidentally use the wrong ID domain, especially where endpoints expect teacher ID versus authenticated user ID.

**Fix direction:** document and model `userId` versus `profileId` explicitly, or change the auth DTO to return both with unambiguous names.

### P2 — Signup/reset validation rules are not fully aligned

Frontend signup validates password length >= 8. Backend registration additionally requires at least one letter and one digit, with a maximum length of 72. Frontend reset-password checks minimum length only; backend reset requires a valid Egyptian phone and 8–72 characters but does not use the same letter+digit regex as registration.

**Impact:** signup can pass client validation but be rejected by the server for a password lacking a letter or digit or exceeding 72 characters.

**Fix direction:** align client validators with the backend rules and display backend validation errors consistently.

## Endpoint coverage matrix

| Backend endpoint | Backend response / contract | Angular production integration found? |
|---|---|---|
| `POST /api/auth/otp/send` | `message`, `expiresInSeconds`, `resendAfterSeconds` | Yes |
| `POST /api/auth/otp/verify` | `verificationToken`, `message` | Yes |
| `POST /api/auth/register` | Auth profile body; JWT in HttpOnly cookie | Yes — response token mismatch |
| `POST /api/auth/login` | Auth profile body; JWT in HttpOnly cookie | Yes — response token mismatch |
| `POST /api/auth/reset-password` | 204, no body | Yes |
| `GET /api/auth/me` | Auth profile body; no token | No |
| `GET /api/v1/courses` | Paginated `Page<Course>`; ADMIN/TEACHER | No |
| `GET /api/v1/courses/{id}` | `CourseLessonsResponse` | No |
| `POST/PATCH/DELETE /api/v1/courses...` | Course entity / 204 | No |
| `GET/POST/PATCH/DELETE /api/v1/courses/{id}/lessons...` | Lesson DTO / 204 | No |
| `POST /api/v1/uploads` | Upload intent; Idempotency-Key required | No — only E2E test path |
| `GET /api/v1/courses/{id}/lessons/{lessonId}/watch` | Presigned watch DTO; enrolled STUDENT | No — only E2E test path |
| `GET /api/v1/students/me` | Student profile DTO | No |
| `GET /api/v1/students/me/dashboard` | Dashboard summary DTO | No |
| `GET /api/v1/enrollments/me` | Enrollment DTO array | No |
| `POST /api/v1/access-codes/redeem` | Enrollment DTO | No |
| `POST /api/v1/access-codes/generate`, `GET /api/v1/access-codes` | Batch DTOs | No |
| `/api/v1/admin/**` listed admin routes | Admin DTOs | No |
| `/api/v1/teachers/me`, `/api/v1/teachers/me/students` | Teacher profile / student list | No |

## Recommended integration order

1. **Stabilize auth first:** settle on HttpOnly cookie auth, remove the phantom body token and localStorage bearer-token flow, implement `/api/auth/me`, and test reload/session expiry.
2. **Define API transport types:** course, page, lesson, material, upload, profile, enrollment, dashboard, and admin DTOs must mirror server JSON exactly. Do not reuse view models as wire contracts.
3. **Build a course/lesson adapter:** transform backend course + flat lesson DTOs into the nested view model the existing Angular screens need, or simplify the view model to reflect the backend domain.
4. **Wire one vertical slice:** instructor create course → request upload → upload object → webhook materialization → retrieve course lessons; then student enrollment → course/lesson view → watch URL.
5. **Wire student/admin/instructor dashboards:** replace mock data only after the relevant DTO mapping and authorization behavior are tested.
6. **Resolve backend domain gaps:** quiz submission/assessment lifecycle, homework submission/grading, instructor ownership of courses/students, and course purchase/enrollment semantics need explicit API contracts before the frontend can implement them reliably.

## Audit limitations

- This is a static source audit of the repository state at the time of inspection.
- No live server requests, browser network traces, or end-to-end test execution were performed.
- A TypeScript generic such as `http.post<AuthResponse>` does not validate the actual JSON at runtime; the auth mismatch was established by comparing the frontend interface with the backend DTO/controller.
- No source code, configuration, database, or deployment settings were changed.


---

## Implementation update — 2026-12-17

The first instructor course/lesson integration slice has now been implemented on branch `fix/api-integration-contracts`.

### Added frontend API boundary

New files under `client/src/app/courses/api/`:

- `course-api.models.ts`: transport DTOs that mirror the backend course, paginated response, lesson, material, upload-watch response, and request shapes.
- `course-api.service.ts`: typed HTTP methods for course CRUD, course details, lesson CRUD, materials, and the enrollment-protected watch URL.
- `course-api.mapper.ts`: explicit mapping from backend grade enums and flat lesson resources into the existing Angular course view model.
- `instructor-course.store.ts`: instructor-facing state and API orchestration for course listing, detail loading, create/update/delete, and lesson mutations.

### Instructor workflow now connected

- Instructor course listing loads `GET /api/v1/courses` and unwraps Spring's `Page.content`.
- Course creation, update, and deletion use the real backend endpoints.
- Opening an instructor course loads `GET /api/v1/courses/{id}` and hydrates the shared UI model.
- YouTube tutorial creation uses the production course-scoped lesson endpoint with `type: TUTORIAL` and `youtubeUrl`.
- Lesson metadata update and lesson deletion use the production lesson endpoints.
- Renaming or deleting a course section/lesson group is translated into updates/deletions of its contained backend lessons.
- The frontend no longer treats backend DTOs as if they were the richer nested UI model.

### Deliberate adapter behavior

The backend has no persisted Section or Lecture entities. It has ordered lessons with `sectionName` and `position`. The adapter therefore groups backend lessons by `sectionName` and exposes one UI lecture container per section. Empty sections and the lecture container are UI-only until a first lesson is created. The editor prevents creating multiple lecture containers for a backend-backed section.

### Known contract gaps still open

1. **File upload is not yet wired into the instructor editor.** Production uploads must use `POST /api/v1/uploads` with `Idempotency-Key`, PUT the file to the presigned S3 URL, then wait for the S3 webhook to materialize the lesson. The public E2E upload endpoints must not be used.
2. **Quiz creation is a separate workflow.** It must use `POST /api/v1/courses/{courseId}/quizzes`; the generic lesson endpoint rejects `QUIZ`.
3. **Article-only content has no backend resource contract.** It is not silently mapped to a lesson.
4. **Course subject, instructor, and publication status are absent from the backend Course entity/DTO.** The frontend keeps these as UI metadata where possible; publication status is not persisted.
5. **Student-facing course catalog/detail and watch screens are not yet fully switched to the production API.** The course list/detail management endpoints are currently ADMIN/TEACHER restricted. Student playback must use the STUDENT enrollment-protected `/watch` endpoint.
6. **Reordering lesson positions and the editor's nested per-lecture subsections still need explicit persistence semantics.**

### Validation after this implementation slice

- Angular production build succeeds.
- Frontend test suite: 50/50 tests pass.
- Mapper tests cover grade conversion, flat-lesson grouping/order, and lesson-type mapping.
- API service tests cover paginated course listing, production lesson creation, and the protected watch URL.
- No live backend/browser contract test has been run yet; the backend/database must be running for that verification.

### Public homepage discovery integration — 2026-12-17

- Replaced the homepage instructor carousel's `INSTRUCTORS` mock array with `GET /api/v1/teachers`; the backend returns only APPROVED teachers and exposes only public profile fields (name, specialization, bio, subject), never phone/email.
- Added a read-only public teacher directory endpoint. `/api/v1/teachers/me` remains TEACHER-protected.
- Replaced the homepage course section's mock-backed `CourseService.publishedCourses` with `GET /api/v1/catalog/courses`, a dedicated public, paginated read-only catalogue endpoint. Existing `/api/v1/courses` management/list endpoints remain role-protected.
- Homepage sections show loading, empty, and API-error states; they do not silently fall back to demo teacher/course data.
- Current backend model limitation: `Course` has no publication status and no teacher-owner relationship. Therefore the public catalogue currently exposes all existing course rows, and course cards cannot truthfully display a teacher name or distinguish drafts from published courses. Add explicit publication state and a teacher-course association before enforcing those semantics. Teacher directory only includes APPROVED, non-soft-deleted accounts.
- Validation: Angular production build succeeded; 25 frontend test files / 50 tests passed; Maven backend compile succeeded. No live API/database test was run in this environment.

## Admin dashboard API integration — 2026-12-17

- Replaced admin mock-backed AdminService collections with HTTP-backed signals and explicit wire DTOs.
- Dashboard overview now reads GET /api/v1/admin/stats; recent student and teacher tables use the real admin list endpoints.
- Student directory now reads GET /api/v1/admin/students, including server-provided profile IDs, phone, email, and grade. Removed edit/delete/enrollment UI because the backend currently exposes no admin student mutation or admin student-enrollment listing endpoints; the previous local-only actions falsely implied persistence.
- Teacher directory now reads GET /api/v1/admin/teachers. Existing teacher update/delete use PATCH/DELETE /api/v1/admin/teachers/{teacherId}. New teacher creation uses the invitation flow described below; the admin no longer chooses or stores a teacher password.
- Course management now reads the paginated GET /api/v1/courses Page contract and uses POST/PATCH/DELETE /api/v1/courses for create/update/delete. Errors from conflicts/related-record deletion are surfaced rather than mutating local arrays.
- Access-code batches now load per course from GET /api/v1/access-codes?courseId=...; generation uses POST /api/v1/access-codes/generate. Batch details/export/print use backend-issued codes and usage state.
- Added loading and error states for admin dashboard, students, teachers, and courses. No fallback to mock admin data.
- Backend gaps remaining: admin student update/delete endpoints are not present; admin student-to-course enrollment listing/management is not exposed (only student /api/v1/enrollments/me); teacher-to-course ownership is not modeled. Those capabilities remain unavailable rather than being simulated locally.
- Validation: Angular production build passed. Admin service HTTP tests passed (2/2). Full frontend suite passed: 25 test files / 50 tests. Live authenticated browser/API verification not performed in this pass.


### Admin-issued teacher signup invitations — 2026-12-17

- The admin Add Teacher action now creates an invitation with POST /api/v1/admin/teachers/invites and displays the backend-generated signup URL with a copy action. Optional name, phone, email, subject, and internal note can be prefilled; the teacher chooses their own password.
- The shared frontend route is retained: `/signup` remains student registration, while `/signup?token=...` activates the teacher invitation flow. No separate teacher signup page or route was introduced.
- The shared signup component validates the token with GET /api/v1/teachers/invites/{token}, prefills available details, and sends invited teachers through the shared OTP screen before completing registration. Student signup continues to use the same OTP flow without an invitation token.
- Backend-generated URLs now use the agreed `token` query parameter. Invitation tokens are cryptographically random, only their SHA-256 hashes are persisted, and invitations expire after 72 hours by default and can only be completed once. Completion creates the UserAccount and Teacher profile transactionally, hashes the password with the shared PasswordEncoder, and approves the invited teacher. A pessimistic row lock serializes concurrent completion attempts.
- The invite completion contract currently requires an Egyptian mobile phone number; email is optional. Admin-prefilled phone/email values are enforced during completion. The token is not an authentication session: the teacher creates a password and logs in normally after registration.
- Validation: Angular development build passed; targeted admin/signup tests passed (2 test files, 3 tests); Maven backend compile passed. Live authenticated browser/API flow has not yet been exercised.


### Teacher invitation + OTP registration hardening — 2026-12-17

- Teacher signup now uses the shared OTP endpoints. `POST /api/auth/otp/send` and `/verify` accept the admin-issued `inviteToken` for teacher signup; both endpoints validate the invitation, and the OTP pending Redis record stores `registrationType=TEACHER` plus the invitation hash alongside the OTP digest; student signup stores `registrationType=STUDENT`.
- OTP verification tickets now encode the registration context: `phone|SIGNUP|STUDENT` for students and `phone|SIGNUP|TEACHER|{inviteHash}` for teachers. Tickets remain single-use and short-lived. Password-reset tickets retain their separate purpose context.
- `POST /api/v1/teachers/invites/{token}/complete` now requires `verificationToken`, validates/locks the invitation, and consumes a ticket bound to the same phone and invitation before creating the `TEACHER` account and profile.
- The public legacy `POST /api/v1/teachers/register` path was removed because it created teacher accounts without OTP or an admin invitation.
- The frontend sends invited teachers through the existing OTP screen and only submits teacher registration after successful OTP verification. Student signup remains unchanged.
- Admin invite generation now uses a signal-backed loading state and validates the server response contains an invitation ID, token, and shareable signup URL.
- The admin client supplies its current browser origin when creating an invitation, so the returned signup URL uses the same reachable frontend host. `APP_FRONTEND_BASE_URL` is the fallback for non-browser callers; local development defaults to `http://localhost:4200`.

## Course authoring alignment — 2026-12-17

- Course authoring now keeps `price` on the course and treats it as an integer. The course API also persists `subject`; `description` is the course overview and `coverImage` is optional.
- The instructor editor renders `Course -> Sections -> Lessons`. It no longer exposes lecture creation, lecture pricing, or lecture descriptions. New section-based lesson routes are used by the editor.
- The backend represents a section through `Lesson.sectionName`; lesson ordering is sent as `position`. There is no standalone Section table or section endpoint, so an empty section is client-side until its first lesson is created.
- Lesson types use the backend enum: `TUTORIAL`, `ATTACHMENT`, `QUIZ`, and `HOMEWORK`. YouTube tutorials use the lesson endpoint; file-backed tutorials, attachments, and homework use the presigned `/api/v1/uploads` flow; quizzes use `/api/v1/courses/{courseId}/quizzes` with question payloads.
- Course catalog/detail and instructor course lists now load from the backend. The `MOCK_COURSES` seed was removed; course API errors no longer fall back to demo courses.
- The legacy lecture-shaped view model remains only as an internal compatibility adapter for older read-only course components. It is not exposed in the authoring UI or API requests.
