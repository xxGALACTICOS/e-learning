import { Routes } from '@angular/router';
import {
  adminGuard,
  enrolledStudentGuard,
  instructorGuard,
  verifiedStudentGuard,
} from './auth/guards/role.guard';
import {
  coursePageTitle,
  instructorPageTitle,
  lessonEditorTitle,
  lessonPageTitle,
  portalCourseTitle,
  portalGradeTitle,
  quizPageTitle,
} from './shared/page-title/page-title';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
  },
  { path: '', loadComponent: () => import('./home/pages/home').then((m) => m.Home), title: 'Home' },
  {
    path: 'login',
    loadComponent: () => import('./auth/pages/login/login').then((m) => m.Login),
    title: 'Log in',
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/pages/signup/signup').then((m) => m.Signup),
    title: 'Create account',
  },
  {
    path: 'signup_ins/:token',
    loadComponent: () =>
      import('./auth/pages/instructor-signup/instructor-signup').then(
        (m) => m.InstructorSignup,
      ),
    title: 'Instructor registration',
  },
  {
    path: 'otp',
    loadComponent: () => import('./auth/pages/otp/otp').then((m) => m.Otp),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./auth/pages/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'profile',
    canActivate: [verifiedStudentGuard],
    loadComponent: () =>
      import('./profile/pages/profile-page/profile-page').then((m) => m.ProfilePage),
    title: 'My profile',
  },
  {
    path: 'instructor-portal',
    canActivate: [instructorGuard],
    loadComponent: () =>
      import('./instructor-portal/pages/instructor-portal-page/instructor-portal-page').then(
        (m) => m.InstructorPortalPage,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-overview-page/instructor-overview-page').then(
            (m) => m.InstructorOverviewPage,
          ),
        title: 'Overview',
      },
      {
        path: 'courses/new',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page').then(
            (m) => m.InstructorCourseEditorPage,
          ),
        title: 'New course',
      },
      {
        path: 'courses/grade/:gradeId',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-courses-page/instructor-courses-page').then(
            (m) => m.InstructorCoursesPage,
          ),
        title: portalGradeTitle,
      },
      {
        path: 'courses/:courseId/lectures/:lectureId/lessons/new/:type',
        loadComponent: () =>
          import('./instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(
            (m) => m.LessonItemEditorPage,
          ),
        title: lessonEditorTitle,
      },
      {
        path: 'courses/:courseId/lectures/:lectureId/lessons/:lessonId/edit',
        loadComponent: () =>
          import('./instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(
            (m) => m.LessonItemEditorPage,
          ),
        title: lessonEditorTitle,
      },
      { path: 'courses/:gradeId/:courseId', redirectTo: 'courses/:courseId' },
      {
        path: 'courses/:courseId',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page').then(
            (m) => m.InstructorCourseEditorPage,
          ),
        title: portalCourseTitle,
      },
      {
        path: 'courses',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-courses-page/instructor-courses-page').then(
            (m) => m.InstructorCoursesPage,
          ),
        title: 'Courses',
      },
      {
        path: 'assessments',
        loadComponent: () =>
          import('./instructor-portal/components/assessments-panel/assessments-panel').then(
            (m) => m.AssessmentsPanel,
          ),
        title: 'Assessments',
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./instructor-portal/components/progress-panel/progress-panel').then(
            (m) => m.PortalProgressPanel,
          ),
        title: 'Progress',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-settings-page/instructor-settings-page').then(
            (m) => m.InstructorSettingsPage,
          ),
        title: 'Settings',
      },
      {
        path: 'grade/:gradeId/course/:courseId',
        redirectTo: 'courses/:courseId',
        pathMatch: 'full',
      },
      { path: 'grade/:gradeId', redirectTo: 'courses/grade/:gradeId', pathMatch: 'full' },
    ],
  },
  {
    path: 'instructor/:username',
    loadComponent: () =>
      import('./instructors/pages/instructor-page/instructor-page').then((m) => m.InstructorPage),
    title: instructorPageTitle,
  },
  { path: 'quiz', redirectTo: 'quiz/instructor', pathMatch: 'full' },
  {
    path: 'quiz/instructor',
    canActivate: [instructorGuard],
    loadComponent: () =>
      import('./quiz/pages/quiz-portal-page/quiz-portal-page').then((m) => m.QuizPortalPage),
    data: { mode: 'instructor' },
    title: quizPageTitle,
  },
  {
    path: 'quiz/student',
    canActivate: [enrolledStudentGuard],
    loadComponent: () =>
      import('./quiz/pages/quiz-portal-page/quiz-portal-page').then((m) => m.QuizPortalPage),
    data: { mode: 'student' },
    title: quizPageTitle,
  },
  {
    path: 'course/:courseID/lecture/:lec_id/lesson/:lesson_id',
    redirectTo: ({ params }) => `/course/${params['courseID']}/lesson/${params['lesson_id']}`,
  },
  {
    path: 'course/:courseID/lecture/:lec_id',
    redirectTo: ({ params }) => `/course/${params['courseID']}`,
  },
  {
    path: 'course/:courseID/lesson/:lesson_id',
    loadComponent: () =>
      import('./lessons/pages/lesson-page/lesson-page').then((m) => m.LessonPage),
    canActivate: [enrolledStudentGuard],
    title: lessonPageTitle,
  },
  {
    path: 'course/:courseID',
    loadComponent: () =>
      import('./courses/pages/course-page/course-page').then((m) => m.CoursePage),
    title: coursePageTitle,
  },
  {
    path: 'tests/upload-flow',
    loadComponent: () =>
      import('./tests/pages/upload-flow-test-page/upload-flow-test-page').then(
        (m) => m.UploadFlowTestPage,
      ),
    title: 'Upload flow test',
  },
];
