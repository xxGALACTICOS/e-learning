# Edumate Frontend ↔ Backend API Integration Report

> Frontend integration pass + matching backend additions. Pre-existing uncommitted server edits
> (`EnrollmentService.java`, `OtpServiceIntegrationTests.java`) were preserved.
>
> Upstream changes already merged before this pass: `8ffa27c` *"fix auth access issues"* (added
> `GET /api/auth/me`, opened grades/materials) and `f227e66` *"another patch"* (admin teacher
> list/update/delete, admin student list, admin stats, access-code generate/list, teacher invites).
> This pass wires those endpoints and adds the remaining backend capabilities the UI needed.

## 1. Summary

| Item | Result |
| --- | --- |
| UI-relevant backend endpoints wired | All explicitly permitted endpoints are consumed by the client; see §2 |
| Backend endpoints added in this pass | Admin students PATCH/DELETE, admin enrollments GET/POST/DELETE, teacher approve/reject, `PATCH /teachers/me`, `PATCH /students/me`, course fields + `mine=true`, lesson `externalUrl`/`content`/`published`, quiz GET/PATCH for instructors, S3 lesson upload confirm (`/uploads/confirm`), student homework upload intent (`/uploads/homework`) + homework submission/grading module, instructor progress, public catalog (`/api/v1/public/**`) |
| S3 video/PDF & homework upload | Browser uploads directly to S3/MinIO with presigned PUT URLs; backend signs and confirms. See §4 |
| Client unit tests | 26 test files / 66 tests passed |
| Client production build | Succeeded (one pre-existing component-style budget warning, see §6) |
| Backend compile | Passed (`./mvnw -q -DskipTests compile`) |

## 2. Connected Backend Endpoints

### Auth, Student & Profile

| Method | Endpoint | Frontend service / method | UI usage & notes |
| --- | --- | --- | --- |
| POST | `/api/auth/otp/send` | `AuthService.sendOtp` | Signup and OTP pages |
| POST | `/api/auth/otp/verify` | `AuthService.verifyOtp` | OTP verification page |
| POST | `/api/auth/register` | `AuthService.signup` | Student signup |
| POST | `/api/auth/login` | `AuthService.login` | Login page |
| POST | `/api/auth/logout` | `AuthService.logout` | Logout calls the backend before clearing the local session |
| POST | `/api/auth/reset-password` | `AuthService.resetPassword` | Reset-password page |
| GET | `/api/auth/me` | `AuthService.verifySession` | Server-side session confirmation for async route guards |
| GET | `/api/v1/students/me` | `StudentApiService.getProfile` | Profile page (server data; empty state/error if unavailable) |
| PATCH | `/api/v1/students/me` | `StudentApiService.updateProfile` | Profile edit modal; updates `AuthService` session via `updateSession` |
| GET | `/api/v1/students/me/dashboard` | `StudentApiService.getDashboard` | Profile dashboard course averages/progress |
| GET | `/api/v1/enrollments/me` | `StudentApiService.listEnrollments` | Profile page and course page enrollment sync |
| GET | `/api/v1/courses/{courseId}/progress` | `StudentApiService.getCourseProgress` | Profile, course, and lesson pages; applied via `CourseService.applyCourseProgress` |
| PUT | `/api/v1/lessons/{lessonId}/complete` | `StudentApiService.completeLesson` | Lesson page completion toggle with rollback on failure |
| POST | `/api/v1/access-codes/redeem` | `StudentApiService.redeemAccessCode` | Access-code dialog with loading/error states |
| GET | `/api/v1/lessons/{lessonId}/quiz` | `QuizService.loadRemoteQuiz` / `CourseApiService.getQuiz` | Student quiz page; answer key hidden by server |
| POST | `/api/v1/lessons/{lessonId}/quiz/submit` | `QuizSessionService.submit` / `CourseApiService.submitQuiz` | Student quiz submit with selected answer texts |
| GET | `/api/v1/lessons/{lessonId}/quiz/results` | `QuizSessionService.restoreResult` / `CourseApiService.getQuizResults` | Restores prior submission; also used on 409 conflict |

### Teachers, Admin, Invites & Access Codes

| Method | Endpoint | Frontend service / method | UI usage & notes |
| --- | --- | --- | --- |
| GET | `/api/v1/teachers/me` | `TeacherApiService.getMyProfile` / `InstructorPortalService.loadTeacherProfile` | Instructor portal + settings profile load |
| PATCH | `/api/v1/teachers/me` | `TeacherApiService.updateMyProfile` / `InstructorPortalService.saveInstructorProfile` | Instructor settings save (name, phone, email, subject, bio, image, optional password); local UI updates immediately |
| POST | `/api/v1/teachers/register` | `TeacherApiService.register` | Legacy service method only; UI uses admin invite completion |
| POST | `/api/v1/admin/teachers` | `TeacherApiService.createTeacher` | Legacy service method only; UI uses invite links |
| POST | `/api/v1/admin/teachers/invites` | `TeacherApiService.createInvite` | Admin Teachers → "Create Instructor" generates a one-time invite token and shows `/signup_ins/:token` link in a copyable modal |
| GET | `/api/v1/teachers/invites/{token}` | `TeacherApiService.getInvite` | Public `/signup_ins/:token` page validates the invite and prefills invited fields |
| POST | `/api/v1/teachers/invites/{token}/complete` | `TeacherApiService.completeInvite` | Instructor signup creates an approved teacher account and consumes the token |
| GET | `/api/v1/admin/teachers` | `AdminApiService.listTeachers` | Admin Teachers table (includes status fields) |
| GET | `/api/v1/admin/teachers/pending` | — | Available backend endpoint; not called (all-teachers view includes status) |
| PATCH | `/api/v1/admin/teachers/{teacherId}` | `AdminApiService.updateTeacher` | Admin Teachers edit dialog persists name/email/phone/subject |
| POST | `/api/v1/admin/teachers/{teacherId}/approve` | `AdminApiService.approveTeacher` | Admin Teachers approve action for pending teachers |
| POST | `/api/v1/admin/teachers/{teacherId}/reject` | `AdminApiService.rejectTeacher` | Admin Teachers reject action for pending teachers |
| DELETE | `/api/v1/admin/teachers/{teacherId}` | `AdminApiService.deleteTeacher` | Admin Teachers delete confirmation removes teacher + linked user |
| GET | `/api/v1/admin/students` | `AdminApiService.listStudents` | Admin Students table loads from backend |
| PATCH | `/api/v1/admin/students/{studentId}` | `AdminApiService.updateStudent` | Admin Students edit dialog (name/phone/email/year/optional password) |
| DELETE | `/api/v1/admin/students/{studentId}` | `AdminApiService.deleteStudent` | Admin Students delete confirmation |
| GET | `/api/v1/admin/enrollments` | `AdminApiService.listEnrollments` | Admin Students loads current enrollments for badges/removal |
| POST | `/api/v1/admin/enrollments` | `AdminApiService.createEnrollment` | Admin Students enroll action |
| DELETE | `/api/v1/admin/enrollments/{enrollmentId}` | `AdminApiService.deleteEnrollment` | Admin Students remove-enrollment action |
| GET | `/api/v1/admin/stats` | `AdminApiService.getStats` | Admin Dashboard metric cards |
| POST | `/api/v1/access-codes/generate` | `AdminApiService.generateAccessCodes` | Admin Access Codes "Generate Batch" |
| GET | `/api/v1/access-codes?courseId=` | `AdminApiService.listAccessCodeBatches` | Admin Access Codes batch/code listing |

### Courses, Lessons, Materials, Quizzes & Homework

| Method | Endpoint | Frontend service / method | UI usage & notes |
| --- | --- | --- | --- |
| GET | `/api/v1/courses?mine=true&page=0&size=100` | `CourseApiService.listMyCourses` | Instructor portal course scope (owned by signed-in teacher) |
| GET | `/api/v1/courses?page=0&size=100[&grade=]` | `CourseApiService.listAllCourses` | Admin catalog listing |
| POST | `/api/v1/courses` | `CourseApiService.createCourse` | Instructor/Admin course creation |
| GET | `/api/v1/courses/{id}` | `CourseApiService.getCourse` | Course editor / list enrichment (includes lessons) |
| PATCH | `/api/v1/courses/{id}` | `CourseApiService.updateCourse` | Course editor updates |
| DELETE | `/api/v1/courses/{id}` | `CourseApiService.deleteCourse` | Course deletion (admin + instructor) |
| GET | `/api/v1/courses/materials` | `CourseApiService.listAllMaterials` | Portal materials metadata |
| GET | `/api/v1/courses/{id}/materials` | `CourseApiService.listCourseMaterials` | `loadCourse` fetches per-course materials |
| GET | `/api/v1/grades` | `CourseApiService.listGrades` | Portal grade options (`apiGrades` signal) |
| POST | `/api/v1/courses/{courseId}/lessons` | `CourseApiService.createLesson` / `createLinkLesson` | Lesson item editor (video/PDF/article/homework/quiz link creation) |
| GET | `/api/v1/courses/{courseId}/lessons` | `CourseApiService.listLessons` | Available in service; covered by unit test |
| GET | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.getLesson` | Available in service; covered by unit test |
| GET | `/api/v1/courses/{courseId}/lessons/{lessonId}/watch` | `CourseApiService.watchLesson` | Lesson page resolves presigned playback URL |
| PATCH | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.updateLesson` | Section rename, reorder, metadata, `externalUrl`, `content`, `published` |
| DELETE | `/api/v1/courses/{courseId}/lessons/{lessonId}` | `CourseApiService.deleteLesson` | Lesson/lecture deletion in editor |
| POST | `/api/v1/courses/{courseId}/quizzes` | `CourseApiService.createQuiz` | Lesson item editor saves quiz lesson via `CreateQuizRequest` |
| GET | `/api/v1/courses/{courseId}/quizzes/{lessonId}` | `CourseApiService.getQuizForEdit` | Instructor quiz editing with answer key |
| PATCH | `/api/v1/courses/{courseId}/quizzes/{lessonId}` | `CourseApiService.updateQuiz` | Lesson editor quiz edit (name/description/position/published/questions incl. `correctAnswer`) and quiz portal "Save quiz" (name/questions); quiz portal requires `courseId` + `lessonId` query params |
| GET | `/api/v1/instructor/progress[?courseId=]` | `CourseApiService.getInstructorProgress` | Instructor progress panel; loaded on portal init |
| GET | `/api/v1/courses/{courseId}/homework/submissions` | `CourseApiService.listCourseHomeworkSubmissions` | Instructor assessments panel (course-scoped homework) |
| GET | `/api/v1/homework/submissions` | `CourseApiService.listAllHomeworkSubmissions` | Instructor assessments panel (all homework submissions) |
| PATCH | `/api/v1/homework/submissions/{submissionId}` | `CourseApiService.gradeHomework` | Instructor grading action (score + feedback) |

### S3 Uploads & Homework Submission

| Method | Endpoint | Frontend service / method | UI usage & notes |
| --- | --- | --- | --- |
| POST | `/api/v1/uploads` | `CourseApiService.createUploadIntent` | Lesson editor upload step 1: authenticated `ADMIN/TEACHER`, requires `Idempotency-Key`, returns presigned S3 PUT URL + `objectKey` + `requiredHeaders` |
| PUT | *(presigned S3 URL)* | `CourseApiService.uploadFileToPresignedUrl` | Lesson editor upload step 2: browser uploads file bytes directly to S3/MinIO with `requiredHeaders`; no JWT header sent to S3; captures `ETag` if exposed |
| POST | `/api/v1/uploads/confirm` | `CourseApiService.confirmUpload` | Lesson editor upload step 3: authenticated `ADMIN/TEACHER`; confirms pending upload and materializes material + lesson (webhook equivalent for local/dev) |
| POST | `/api/v1/uploads/homework` | `CourseApiService.createHomeworkUploadIntent` | Student homework upload step 1: `STUDENT`; returns presigned PUT URL for `homework-submissions/{uuid}/{file}` |
| POST | `/api/v1/lessons/{lessonId}/homework` | `CourseApiService.submitHomework` / `HomeworkService.uploadRemote` | Student homework step 3: submits `objectKey`, file metadata, `maxScore`; backend builds public URL |
| GET | `/api/v1/lessons/{lessonId}/homework/me` | `CourseApiService.getMyHomework` / `HomeworkService.loadMySubmission` | Student lesson page loads own submission |
| GET | `/api/v1/homework/me` | `CourseApiService.listMyHomework` / `HomeworkService.loadMySubmissions` | Service method for a full student homework list (current lesson page uses the per-lesson endpoint above) |
| DELETE | `/api/v1/lessons/{lessonId}/homework/me` | `CourseApiService.deleteMyHomework` / `HomeworkService.removeRemote` | Student removes an ungraded submission |

### Public Catalog

| Method | Endpoint | Frontend service / method | UI usage & notes |
| --- | --- | --- | --- |
| GET | `/api/v1/public/courses[?grade=&subject=&search=]` | `CourseApiService.listPublicCourses` | Home "Latest Courses" section; unauthenticated; shows empty state on failure |
| GET | `/api/v1/public/courses/{courseId}` | `CourseApiService.getPublicCourse` | Public course page loads published course + published lessons |
| GET | `/api/v1/public/instructors` | `CourseApiService.listPublicInstructors` | Home instructor carousel; shows empty list on failure |
| GET | `/api/v1/public/instructors/{username}` | `CourseApiService.getPublicInstructor` | Public instructor profile page + published courses; loading/error state on failure |

### Webhook & E2E Test Endpoints

| Method | Endpoint | Consumer | Notes |
| --- | --- | --- | --- |
| POST | `/api/v1/webhooks/s3` | S3 event notification (server-to-server) | Not callable from browser; same confirmation service as `/api/v1/uploads/confirm` |
| POST | `/api/v1/e2e/courses/mock` | `UploadVideoTest` manual test page | Pre-existing test helper |
| POST | `/api/v1/e2e/uploads` | `UploadVideoTest` manual test page | Pre-existing test helper |
| POST | `/api/v1/e2e/uploads/confirm` | `UploadVideoTest` manual test page | Legacy test helper; main lesson/homework flows use `/api/v1/uploads/confirm` |
| POST | `/api/v1/e2e/uploads/confirm/{*objectKey}` | — | Server variant; not used by UI |
| GET | `/api/v1/e2e/courses/{courseId}/lessons` | `WatchVideoTest` manual test page | Pre-existing test helper |
| GET | `/api/v1/e2e/courses/{courseId}/lessons/{lessonId}` | — | Available for tests |
| GET | `/api/v1/e2e/courses/{courseId}/lessons/{lessonId}/watch` | `WatchVideoTest` manual test page | Pre-existing test helper |

### Backend Authorization (`SecurityConfig`)

All new endpoints are explicitly matched before `.anyRequest().denyAll()`:

- `/api/v1/public/**` GET → `permitAll()`
- `/api/v1/teachers/me` GET/PATCH → `TEACHER`; invite endpoints public
- `/api/v1/admin/**` → `ADMIN` (including students, enrollments, teacher approve/reject)
- `/api/v1/students/**`, `/api/v1/enrollments/**`, `/api/v1/lessons/*/homework`, `/homework/me`, `/uploads/homework`, `/access-codes/redeem`, lesson progress/quiz → `STUDENT`
- `/api/v1/courses/**` authoring (POST/PATCH/DELETE lessons/courses/quizzes, `/uploads`, `/uploads/confirm`), quiz GET/PATCH for edit, homework submissions list/grade, `/instructor/**` → `ADMIN`/`TEACHER`
- Authenticated catalog reads, materials, and `/api/auth/me` → `authenticated()`

## 3. S3 Configuration Notes

- `AWS_S3_BUCKET` is required; upload intent endpoints return 500 when it is empty.
- `AWS_S3_ENDPOINT` + `AWS_S3_PATH_STYLE=true` enable MinIO/LocalStack; `AWS_S3_PUBLIC_BASE_URL` overrides persisted material URLs.
- Browser PUT requires bucket CORS from the frontend origin (`http://localhost:4200`) allowing `PUT` and `Content-Type`, optionally exposing `ETag`. See `README.md`.
- Homework submissions build the persisted `fileUrl` from the uploaded `objectKey` (same public URL builder as lesson materials).
- The S3 presigned upload flow is covered by client unit tests (`course-api.service.spec.ts`); end-to-end upload requires configured bucket credentials/CORS.

## 4. Enrollment Enforcement & Static Catalogs

- Seeded mock files (`data/mock-data.ts`, `data/admin-mock-data.ts`, `quiz/data/mock-quiz.ts`) and
  the legacy mock `AdminService` were deleted. Static UI catalogs (academic years, terms, subject
  options, profile tabs, studio grade metadata, instructor detail options, home display stats)
  live in `shared/constants/catalog.constants.ts`; they are not entity records.
- Frontend `enrolledStudentGuard` validates a server-confirmed STUDENT session and checks
  `GET /api/v1/enrollments/me` for the target course on `/course/:courseID/lesson/:lesson_id` and
  `/quiz/student`. Guests go to `/login?returnUrl=...`; unenrolled students go to
  `/course/:id?unlock=1` (the course page opens the access-code dialog for paid courses).
- Backend enforcement: student requests for course detail/materials/lessons, lesson watch,
  quizzes (fetch/submit/results), homework (submit/read/delete), and progress call
  `EnrollmentService.requireEnrollment`; `CourseController`/`LessonController` permit
  ADMIN/TEACHER authoring/preview without enrollment.
- Direct navigation to lesson and quiz pages loads course/lesson/quiz data from the server and
  renders loading, error, and empty states.
- Legacy teacher creation methods (`TeacherApiService.register/createTeacher`) remain for API
  completeness; the UI uses the admin invite flow.
- Instructor quiz workspace without query params: saving requires `courseId` + `lessonId` query
  params; otherwise it shows a clear validation message and a no-quiz-selected state.

## 5. Key Files Changed

| File | Purpose |
| --- | --- |
| `client/src/app/courses/services/course-api.service.ts` | Central API client: courses, lessons, quizzes, S3 upload intent/PUT/confirm, homework flows, progress, public catalog |
| `client/src/app/courses/services/course-api.adapter.ts` | Adapts backend course/lesson payloads (incl. public catalog) to UI models |
| `client/src/app/courses/models/course-api.model.ts` | Backend DTO interfaces for all endpoints |
| `client/src/app/admin/services/admin-api.service.ts` | Admin API client: teachers incl. approve/reject, students incl. update/delete, enrollments, stats, access codes |
| `client/src/app/admin/pages/teachers/teachers.ts` + `.html` | Backend teacher table, edit/delete, approve/reject, invite creation modal |
| `client/src/app/admin/pages/students/students.ts` + `.html` | Backend students CRUD, admin enrollments, course enrollment actions |
| `client/src/app/instructor-portal/services/instructor-portal.service.ts` | Courses, teacher profile patch, submissions/grading, progress, materials |
| `client/src/app/instructor-portal/services/teacher-api.service.ts` | Teacher profile get/patch, registration, invites |
| `client/src/app/instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page.ts` | Real S3 lesson upload flow (intent → presigned PUT → confirm) + quiz edit/create |
| `client/src/app/instructor-portal/pages/instructor-settings-page/instructor-settings-page.ts` + `.html` | Profile save via `PATCH /api/v1/teachers/me` |
| `client/src/app/instructor-portal/components/assessments-panel/assessments-panel.ts` | Real homework submissions list + grading via PATCH |
| `client/src/app/lessons/services/homework.service.ts` | Student homework load/upload/remove via S3 + backend |
| `client/src/app/lessons/pages/lesson-page/lesson-page.ts` | Student homework upload/remove and lesson watch/progress |
| `client/src/app/quiz/pages/quiz-portal-page/quiz-portal-page.ts` + `.html` | Quiz save via `PATCH /api/v1/courses/{courseId}/quizzes/{lessonId}` |
| `client/src/app/profile/services/student-api.service.ts` | Student profile get/update, dashboard, enrollments, progress, completion, access-code redeem |
| `client/src/app/profile/pages/profile-page/profile-page.ts` + personal panel | Student profile edit wired to `PATCH /api/v1/students/me` |
| `client/src/app/courses/components/courses-section` + `courses/pages/course-page` | Public catalog loading, enrollment sync, access-code unlock flow |
| `client/src/app/instructors/components/instructor-section` + `instructors/pages/instructor-page` | Public instructor directory/profile loading from public API |
| `client/src/app/auth/services/auth.service.ts` | Backend logout + `GET /api/auth/me`; keeps cached user updated after profile patch |
| `server/src/main/java/e_learning/demo/Upload/*` | Presigned PUT intent (lesson + homework) and authenticated confirm endpoint |
| `server/src/main/java/e_learning/demo/homework/*` | Homework submission CRUD + grading |
| `server/src/main/java/e_learning/demo/publiccatalog/*` | Public catalog endpoints |
| `server/src/main/java/e_learning/demo/lessonprogress/InstructorProgress*` | Instructor progress endpoint |
| `server/src/main/java/e_learning/demo/admin/*`, `Course/*`, `Lesson/*`, `student/*`, `teacher/*` | Supporting DTOs/service/controller changes for wired endpoints |
| `server/src/main/java/e_learning/demo/config/SecurityConfig.java` | Authorization for all new endpoints |
| `README.md` | Local run instructions + S3 env/bucket CORS/upload flow documentation |

## 6. Verification

| Check | Command | Result |
| --- | --- | --- |
| Client unit tests | `cd client && npx ng test --watch=false` | 26 test files, 66 tests passed |
| Client production build | `cd client && npm run build` | Succeeded; pre-existing `instructor-hero.css` style budget warning (7.13 kB vs 4 kB) |
| Backend compile | `cd server && ./mvnw -q -DskipTests compile` | Passed |
