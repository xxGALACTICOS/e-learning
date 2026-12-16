# Edumate Frontend ↔ Backend API Integration Report

> Frontend-only integration pass. No files under `server/` were modified by the frontend integration.
> Pre-existing server edits (`EnrollmentService.java`, `OtpServiceIntegrationTests.java`) were left untouched.
>
> **Upstream updates (after `git pull`):**
> - Merged `origin/main` commit `8ffa27c` *"fix auth access issues"* in merge commit `5b90a2a`. It added the missing auth `/me` endpoint and opened the previously denied grades/materials routes (see §3).
> - Merged `origin/main` commit `f227e66` *"another patch"* in merge commit `c35429b`. It added admin teacher list/update/delete, admin student list, admin stats, access-code generation/list, and teacher invite create/validate/complete endpoints (see §3). Frontend pages that were previously mock-only were wired to these endpoints in this follow-up pass.

## 1. Summary

| Item | Result |
| --- | --- |
| Backend endpoints wired or consumed from frontend | 50 (all currently permitted by backend) |
| Backend endpoints blocked by missing/denied server rules | 0 (3 previously blocked; all resolved by upstream `8ffa27c`) |
| Existing admin/auth endpoints available but not called by UI | 2 (`GET /api/v1/admin/teachers/pending`, `POST /api/v1/teachers/register`) |
| Server-to-server / test-only endpoints not callable or not needed | 3 |
| Client unit tests | 27 files / 65 tests passed |
| Client production build | Passed |
| Backend compile check | Passed (`./mvnw -q -DskipTests compile`) |

## 2. Connected Backend Endpoints

### Auth & OTP

| Method | Endpoint | Frontend service / method | UI usage & notes | Status |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/otp/send` | `AuthService.sendOtp` | Signup and OTP pages | Connected (pre-existing) |
| POST | `/api/auth/otp/verify` | `AuthService.verifyOtp` | OTP verification page | Connected (pre-existing) |
| POST | `/api/auth/register` | `AuthService` register flow | Student signup | Connected (pre-existing) |
| POST | `/api/auth/login` | `AuthService` login flow | Login page | Connected (pre-existing) |
| POST | `/api/auth/logout` | `AuthService.logout` | Logout calls the backend before clearing local session | **Connected in this pass** |
| POST | `/api/auth/reset-password` | `AuthService` reset flow | Reset-password page | Connected (pre-existing) |
| GET | `/api/auth/me` | `AuthService.verifySession` | Server-side session confirmation for async route guards | **Connected (endpoint added upstream in `8ffa27c`; `authenticated()`)** |

### Student

| Method | Endpoint | Frontend service / method | UI usage & notes | Status |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me` | `StudentApiService.getProfile` | Profile page; falls back to mock on failure | **Connected in this pass** |
| GET | `/api/v1/students/me/dashboard` | `StudentApiService.getDashboard` | Profile dashboard stats; falls back to mock | **Connected in this pass** |
| GET | `/api/v1/enrollments/me` | `StudentApiService.listEnrollments` | Profile page and course page enrollment sync | **Connected in this pass** |
| GET | `/api/v1/courses/{courseId}/progress` | `StudentApiService.getCourseProgress` | Profile, course, and lesson pages; applied via `CourseService.applyCourseProgress` | **Connected in this pass** |
| PUT | `/api/v1/lessons/{lessonId}/complete` | `StudentApiService.completeLesson` | Lesson page completion toggle with rollback on failure | **Connected in this pass** |
| POST | `/api/v1/access-codes/redeem` | `StudentApiService.redeemAccessCode` | Access-code dialog with loading/error states | **Connected in this pass** |
| GET | `/api/v1/lessons/{lessonId}/quiz` | `QuizService.loadRemoteQuiz` / `CourseApiService.getQuiz` | Student quiz page for API-backed lessons; answer key stays hidden | **Connected in this pass** |
| POST | `/api/v1/lessons/{lessonId}/quiz/submit` | `QuizSessionService.submit` / `CourseApiService.submitQuiz` | Student quiz submit with selected choice texts; server-returned score | **Connected in this pass** |
| GET | `/api/v1/lessons/{lessonId}/quiz/results` | `QuizSessionService.restoreResult` / `CourseApiService.getQuizResults` | Restores prior submission; also used on 409 conflict | **Connected in this pass** |

### Teachers, Admin, Invites & Access Codes

| Method | Endpoint | Frontend service / method | UI usage & notes | Status |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/teachers/me` | `TeacherApiService.getMyProfile` via `InstructorPortalService.loadTeacherProfile` | Instructor portal profile loading on init | **Connected in this pass** |
| POST | `/api/v1/teachers/register` | `TeacherApiService.register` | Public legacy teacher registration; UI now uses the admin invite completion flow instead | **Service method only** |
| POST | `/api/v1/admin/teachers` | `TeacherApiService.createTeacher` | Legacy manual admin teacher creation; Admin Teachers page switched to invite links | **Service method only** |
| POST | `/api/v1/admin/teachers/invites` | `TeacherApiService.createInvite` | Admin Teachers → "Create Instructor" generates a server one-time invite token and shows `/signup_ins/:token` link in a copyable modal | **Connected in this pass** |
| GET | `/api/v1/teachers/invites/{token}` | `TeacherApiService.getInvite` | Public `/signup_ins/:token` page validates the invite and prefills invited fields | **Connected in this pass** |
| POST | `/api/v1/teachers/invites/{token}/complete` | `TeacherApiService.completeInvite` | Instructor signup form creates the approved teacher account and consumes the one-time token | **Connected in this pass** |
| GET | `/api/v1/admin/teachers` | `AdminApiService.listTeachers` | Admin Teachers table now loads from backend; includes teacher status fields | **Connected in this pass** |
| GET | `/api/v1/admin/teachers/pending` | — | Available backend endpoint; Teachers page lists all teachers (status included), so no separate pending view is used | **Not called** |
| PATCH | `/api/v1/admin/teachers/{teacherId}` | `AdminApiService.updateTeacher` | Admin Teachers edit dialog persists name/email/phone/subject to backend | **Connected in this pass** |
| DELETE | `/api/v1/admin/teachers/{teacherId}` | `AdminApiService.deleteTeacher` | Admin Teachers delete confirmation removes teacher + user account | **Connected in this pass** |
| GET | `/api/v1/admin/students` | `AdminApiService.listStudents` | Admin Students table loads from backend; reports list, search/filter, total count | **Connected in this pass** |
| GET | `/api/v1/admin/stats` | `AdminApiService.getStats` | Admin Dashboard metric cards (students/teachers/courses) load from backend | **Connected in this pass** |
| POST | `/api/v1/access-codes/generate` | `AdminApiService.generateAccessCodes` | Admin Access Codes "Generate Batch" creates real backend batches | **Connected in this pass** |
| GET | `/api/v1/access-codes?courseId=` | `AdminApiService.listAccessCodeBatches` | Admin Access Codes loads generated batches/codes for each loaded course | **Connected in this pass** |

### Courses, Lessons, Materials & Grades

| Method | Endpoint | Frontend service / method | UI usage & notes | Status |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/courses?page=0&size=100[&grade=]` | `CourseApiService.listAllCourses` / `listMyCourses` | Admin courses and instructor portal listings | **Connected in this pass** |
| POST | `/api/v1/courses` | `CourseApiService.createCourse` | Instructor/Admin course creation | Connected (pre-existing, path verified) |
| GET | `/api/v1/courses/{id}` | `CourseApiService.getCourse` | `InstructorPortalService.loadCourse` and list enrichment (includes lessons) | **Connected in this pass** |
| PATCH | `/api/v1/courses/{id}` | `CourseApiService.updateCourse` | Course editor updates | Connected (pre-existing, path verified) |
| DELETE | `/api/v1/courses/{id}` | `CourseApiService.deleteCourse` | Course deletion | Connected (pre-existing, path verified) |
| GET | `/api/v1/courses/materials` | `CourseApiService.listAllMaterials` | Portal materials metadata; explicit authenticated matcher added upstream | **Connected** |
| GET | `/api/v1/courses/{id}/materials` | `CourseApiService.listCourseMaterials` | `loadCourse` fetches per-course materials | **Connected (unblocked upstream in `8ffa27c`)** |
| GET | `/api/v1/grades` | `CourseApiService.listGrades` | Portal grade options (`apiGrades` signal) | **Connected (unblocked upstream in `8ffa27c`, ADMIN/TEACHER)** |
| POST | `/api/v1/courses/{courseId}/lessons` | `CourseApiService.createLesson` / `createLinkLesson` | Lesson item editor (videos, PDFs, homework, articles) | **Connected in this pass** |
| GET | `/api/v1/courses/{courseId}/lessons` | `CourseApiService.listLessons` | Available in service; covered by unit test | **Connected in service** |
| GET | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.getLesson` | Available in service; covered by unit test | **Connected in service** |
| GET | `/api/v1/courses/{courseId}/lessons/{lessonId}/watch` | `CourseApiService.watchLesson` | Lesson page resolves presigned playback URL | **Connected in this pass** |
| PATCH | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.updateLesson` | Section rename, reorder, metadata edits; strips unsupported fields before sending | **Connected in this pass** |
| DELETE | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.deleteLesson` | Lesson/lecture deletion in editor | **Connected in this pass** |
| POST | `/api/v1/courses/{courseId}/quizzes` | `CourseApiService.createQuiz` | Lesson item editor saves quiz lesson via `CreateQuizRequest` | **Connected in this pass** |
| POST | `/api/v1/uploads` | `CourseApiService.createUploadIntent` | Upload intent step with `Idempotency-Key` | Connected (pre-existing, verified) |

### Webhook & E2E Test Endpoints

| Method | Endpoint | Frontend service / method | UI usage & notes | Status |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/webhooks/s3` | — | Server-to-server S3 confirmation; not callable from browser | Server-side only |
| POST | `/api/v1/e2e/courses/mock` | inline in `UploadVideoTest` | Manual upload test page | Connected (pre-existing) |
| POST | `/api/v1/e2e/uploads` | inline in `UploadVideoTest` | Manual upload test page | Connected (pre-existing) |
| POST | `/api/v1/e2e/uploads/confirm` | `CourseApiService.confirmUpload` + `UploadVideoTest` | Local upload confirmation replacing S3 webhook | Connected (pre-existing) |
| POST | `/api/v1/e2e/uploads/confirm/{*objectKey}` | — | Server variant of confirm | Not needed by browser |
| GET | `/api/v1/e2e/courses/{courseId}/lessons` | inline in `WatchVideoTest` | Manual watch test page | Connected (pre-existing) |
| GET | `/api/v1/e2e/courses/{courseId}/lessons/{lessonId}` | — | Available for tests | Not called |
| GET | `/api/v1/e2e/courses/{courseId}/lessons/{lessonId}/watch` | inline in `WatchVideoTest` | Manual watch test page | Connected (pre-existing) |

## 3. Previously Backend-Blocked Endpoints (Resolved by Upstream Pulls)

### Resolved by `8ffa27c` *"fix auth access issues"*

| Method | Endpoint | Previous blocker | Upstream change in `8ffa27c` | Current status |
| --- | --- | --- | --- | --- |
| GET | `/api/auth/me` | Endpoint did not exist in `AuthController`; also denied by `SecurityConfig` | Added `GET /api/auth/me` in `AuthController` + `AuthService.me(...)`; added `.requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()` | Working; `AuthService.verifySession()` succeeds for authenticated sessions |
| GET | `/api/v1/grades` | No `SecurityConfig` matcher, fell through to `denyAll()` | Added `.requestMatchers(HttpMethod.GET, "/api/v1/grades").hasAnyRole("ADMIN", "TEACHER")` | Working for instructors/admins; expected 403 for students |
| GET | `/api/v1/courses/{id}/materials` | No matcher for `/courses/*/materials` | Added `/api/v1/courses/*/materials` to the authenticated GET matchers | Working for authenticated users |

Also updated by `8ffa27c`:
- `GET /api/v1/courses/materials` now has an explicit authenticated matcher.
- OpenAPI access-control description updated to reflect `/api/auth/me` and grades/materials rules.

### Newly available endpoints from `f227e66` *"another patch"* (now wired)

| Method | Endpoint | Backend behavior | Frontend consumer |
| --- | --- | --- | --- |
| GET | `/api/v1/admin/teachers` | ADMIN; lists all teachers (`PendingTeacherResponse`) | `AdminApiService.listTeachers` → Admin Teachers page |
| GET | `/api/v1/admin/teachers/pending` | ADMIN; lists pending teachers | Not called (list-all includes status) |
| PATCH | `/api/v1/admin/teachers/{teacherId}` | ADMIN; updates teacher/user fields (`UpdateTeacherRequest`) | `AdminApiService.updateTeacher` → Edit Teacher dialog |
| DELETE | `/api/v1/admin/teachers/{teacherId}` | ADMIN; deletes teacher + linked user account (204) | `AdminApiService.deleteTeacher` → Delete Teacher dialog |
| GET | `/api/v1/admin/students` | ADMIN; lists students (`AdminStudentResponse`; no creation date) | `AdminApiService.listStudents` → Admin Students page |
| GET | `/api/v1/admin/stats` | ADMIN; returns students/teachers/courses/pending counts | `AdminApiService.getStats` → Admin Dashboard |
| POST | `/api/v1/access-codes/generate` | ADMIN; generates 1..1000 codes for a course, returns batch | `AdminApiService.generateAccessCodes` → Access Codes page |
| GET | `/api/v1/access-codes?courseId=` | ADMIN; returns batches for one course, newest first | `AdminApiService.listAccessCodeBatches` → Access Codes page |
| POST | `/api/v1/admin/teachers/invites` | ADMIN; creates one-time hashed invite token + expiry (default 72h) | `TeacherApiService.createInvite` → Create Instructor modal |
| GET | `/api/v1/teachers/invites/{token}` | Public; validates token, returns prefill fields / 404 / 409 used / 410 expired | `TeacherApiService.getInvite` → `/signup_ins/:token` |
| POST | `/api/v1/teachers/invites/{token}/complete` | Public; validates token, creates **APPROVED** teacher account, marks invite used | `TeacherApiService.completeInvite` → instructor signup form |

Note: backend's generated `signupUrl` uses `/signup?invite=<token>`, while the client uses the requested `/signup_ins/<token>` route by combining `window.location.origin` with the returned token.

Remaining backend-blocked endpoints: **none**. `POST /api/v1/webhooks/s3` remains intentionally server-to-server.

## 4. Remaining Frontend Mock-Only / Local-Only Areas

| Area | Location | Reason / missing backend capability |
| --- | --- | --- |
| Admin student edit/delete/enroll actions | `admin/pages/students` | `GET /api/v1/admin/students` lists real students, but backend exposes no endpoint to update/delete a student, list admin enrollments, or enroll a student from admin. Those three actions remain local-only (enroll course list is loaded from real courses). Created date is not returned by backend and renders `—`. |
| Admin legacy pending-teacher management | `admin/pages/teachers` | `GET /api/v1/admin/teachers/pending` exists, but no approve/reject endpoint exists. New invite completion auto-approves invited teachers, so the UI does not need approval actions. |
| Admin teacher direct creation | `admin/pages/teachers` | UI uses `POST /api/v1/admin/teachers/invites`; legacy `POST /api/v1/admin/teachers` and public `POST /api/v1/teachers/register` remain service-only. |
| Instructor overview, progress, assessments, grading, settings | `instructor-portal` components/pages | No matching backend endpoints; panels remain mock-data backed. |
| Instructor quiz workspace "Save" button | `quiz/components/quiz-workspace` | `saveQuiz()` only shows a local confirmation toast. Quiz persistence works only through the lesson item editor calling `POST /api/v1/courses/{courseId}/quizzes`. |
| Public course catalog, home page, instructor directory & profiles | `courses`, `home`, `instructors` | Backend course catalog requires authentication and there are no public instructor directory endpoints; pages use local/mock data. |
| Lesson homework submission | `lessons/pages/lesson-page` | No homework-submission endpoint; only lesson completion via `PUT /api/v1/lessons/{lessonId}/complete`. |
| Local-only lesson fields | `courses/services/course.service.ts`, lesson editors | Backend `PATCH /lessons/{id}` accepts only `name`, `description`, `sectionName`, `position`; article content, `published`, and external URL edits stay local. |
| Mock quiz fallback | `quiz/services/quiz.service.ts`, `quiz/pages/quiz-portal-page` | If a lesson is not API-backed or quiz loading fails, the UI falls back to the seeded `MOCK_QUIZ` or course-embedded quiz. |
| Legacy `AdminService` mock store | `admin/services/admin.service.ts` | Still covered by its unit test; admin pages now call `AdminApiService` directly rather than this seeded mock store. |

## 5. Verification

| Check | Command | Result |
| --- | --- | --- |
| Client unit tests | `cd client && npx ng test --watch=false` | 27 test files, 65 tests passed |
| Client production build | `cd client && npm run build` | Succeeded (pre-existing `instructor-hero.css` budget warning only) |
| Backend compile | `cd server && ./mvnw -q -DskipTests compile` | Succeeded after pulling `f227e66`; local pre-existing edits preserved |

## 6. Key Frontend Files Changed

| File | Purpose |
| --- | --- |
| `client/src/app/courses/services/course-api.service.ts` | Central API client: courses, materials, grades, lessons, watch, quizzes, uploads |
| `client/src/app/courses/services/course-api.adapter.ts` | Adapts backend course/lesson payloads to UI models |
| `client/src/app/courses/models/course-api.model.ts` | Backend DTO interfaces incl. `ApiCourseWithLessons` and quiz types |
| `client/src/app/admin/services/admin-api.service.ts` | Admin API client: teachers list/update/delete, students list, stats, access-code generate/list |
| `client/src/app/admin/pages/teachers/teachers.ts` + `.html` | Backend teacher table/edit/delete + backend invite creation modal with copy link |
| `client/src/app/admin/pages/students/students.ts` + `.html` | Backend student listing; local-only edit/delete/enroll fallback |
| `client/src/app/admin/pages/dashboard/dashboard.ts` + `.html` | Backend stats, recent students, recent teachers |
| `client/src/app/admin/pages/access-codes/access-codes.ts` + `.html` | Backend batch generation/listing + local CSV/print card tools |
| `client/src/app/instructor-portal/services/teacher-api.service.ts` + `.spec.ts` | Teacher profile, registration, invite create/validate/complete, admin teacher creation |
| `client/src/app/auth/pages/instructor-signup/instructor-signup.ts` + `.html` + `.spec.ts` | Public `/signup_ins/:token` invite validation + instructor registration form |
| `client/src/app/shared/invite-token.ts` | Lightweight URL-safe token format check before server validation |
| `client/src/app/app.routes.ts` | Added `/signup_ins/:token` route |
| `client/src/app/profile/services/student-api.service.ts` | Student profile, dashboard, enrollments, progress, completion, access-code API calls |
| `client/src/app/instructor-portal/services/instructor-portal.service.ts` | Portal loading of courses, teacher profile, grades, materials |
| `client/src/app/quiz/services/quiz.service.ts` | Remote quiz loading and answer-text mapping |
| `client/src/app/quiz/services/quiz-session.service.ts` | Start/submit/result restoration with API grading and error handling |
| `client/src/app/quiz/components/quiz-workspace/quiz-workspace.ts` + `.html` | Async submit, hidden-answer-key state, server score display |
| `client/src/app/quiz/pages/quiz-portal-page/quiz-portal-page.ts` | Loads remote quiz/results for query-param lesson context |
| `client/src/app/lessons/pages/lesson-page/lesson-page.ts` | Watch URL, progress sync, completion toggle, quiz result score |
| `client/src/app/profile/pages/profile-page/profile-page.ts` | Loads student profile/dashboard/enrollments/progress with mock fallback |
| `client/src/app/courses/pages/course-page/course-page.ts` | Syncs enrollment and course progress |
| `client/src/app/courses/services/access-code.service.ts` + dialog | Redemption through backend |
| `client/src/app/auth/services/auth.service.ts` | Backend logout call |
