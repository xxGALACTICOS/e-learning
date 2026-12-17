import { Routes } from '@angular/router';
import { devOnlyGuard } from './auth/guards/dev-only.guard';
import { roleGuard } from './auth/guards/role.guard';
import {
  instructorPageTitle,
  portalCourseTitle,
  portalGradeTitle,
  quizPageTitle,
} from './shared/page-title/page-title';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] },
    loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
  },
  { path: '', loadComponent: () => import('./home/pages/home').then((m) => m.Home), title: 'الرئيسية' },
  {
    path: 'login',
    loadComponent: () => import('./auth/pages/login/login').then((m) => m.Login),
    title: 'تسجيل الدخول',
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/pages/signup/signup').then((m) => m.Signup),
    title: 'إنشاء حساب',
  },
  {
    path: 'otp',
    loadComponent: () => import('./auth/pages/otp/otp').then((m) => m.Otp),
    title: 'التحقق من الرمز',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./auth/pages/reset-password/reset-password').then((m) => m.ResetPassword),
    title: 'إعادة تعيين كلمة المرور',
  },
  {
    path: 'profile',
    canActivate: [roleGuard],
    data: { roles: ['STUDENT'] },
    loadComponent: () =>
      import('./profile/pages/profile-page/profile-page').then((m) => m.ProfilePage),
    title: 'ملفي الشخصي',
  },
  {
    path: 'instructor-portal',
    canActivate: [roleGuard],
    data: { roles: ['TEACHER', 'ADMIN'] },
    loadComponent: () =>
      import('./instructor-portal/pages/instructor-portal-page/instructor-portal-page').then(
        (m) => m.InstructorPortalPage,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'courses',
      },
      {
        path: 'courses/new',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page').then(
            (m) => m.InstructorCourseEditorPage,
          ),
        title: 'كورس جديد',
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
        path: 'courses/:courseId/sections/:sectionId/lessons/new/:type',
        loadComponent: () =>
          import('./instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(
            (m) => m.LessonItemEditorPage,
          ),
        title: 'محرر الدرس',
      },
      {
        path: 'courses/:courseId/sections/:sectionId/lessons/:lessonId/edit',
        loadComponent: () =>
          import('./instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(
            (m) => m.LessonItemEditorPage,
          ),
        title: 'محرر الدرس',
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
        title: 'الكورسات',
      },
      {
        path: 'assessments',
        loadComponent: () =>
          import('./instructor-portal/components/assessments-panel/assessments-panel').then(
            (m) => m.AssessmentsPanel,
          ),
        title: 'الواجبات والتقييمات',
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./instructor-portal/components/progress-panel/progress-panel').then(
            (m) => m.PortalProgressPanel,
          ),
        title: 'تقدم الطلاب',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./instructor-portal/pages/instructor-settings-page/instructor-settings-page').then(
            (m) => m.InstructorSettingsPage,
          ),
        title: 'الإعدادات',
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
    canActivate: [roleGuard],
    data: { mode: 'instructor', roles: ['TEACHER', 'ADMIN'] },
    loadComponent: () =>
      import('./quiz/pages/quiz-portal-page/quiz-portal-page').then((m) => m.QuizPortalPage),
    title: quizPageTitle,
  },
  {
    path: 'quiz/student',
    canActivate: [roleGuard],
    data: { mode: 'student', roles: ['STUDENT'] },
    loadComponent: () =>
      import('./quiz/pages/quiz-portal-page/quiz-portal-page').then((m) => m.QuizPortalPage),
    title: quizPageTitle,
  },
  {
    path: 'grade/:grade',
    loadComponent: () =>
      import('./courses/pages/grade-page/grade-page').then((m) => m.GradePage),
  },
  {
    path: 'course/:courseID/lesson/:lessonId',
    canActivate: [roleGuard],
    data: { roles: ['STUDENT', 'TEACHER', 'ADMIN'] },
    loadComponent: () =>
      import('./lessons/pages/material-page/material-page').then((m) => m.MaterialPage),
  },
  {
    path: 'course/:courseID/lecture/:lec_id/lesson/:lesson_id',
    redirectTo: ({ params }) => `/course/${params['courseID']}/lesson/${params['lesson_id']}`,
    pathMatch: 'full',
  },
  {
    path: 'course/:courseID/lecture/:lec_id',
    redirectTo: ({ params }) => `/course/${params['courseID']}`,
    pathMatch: 'full',
  },
  {
    path: 'course/:courseID',
    loadComponent: () =>
      import('./courses/pages/course-page/course-page').then((m) => m.CoursePage),
  },
  {
    path: 'tests/upload-flow',
    canActivate: [devOnlyGuard],
    loadComponent: () =>
      import('./tests/pages/upload-flow-test-page/upload-flow-test-page').then(
        (m) => m.UploadFlowTestPage,
      ),
    title: 'Upload flow test',
  },
];
