import { Routes } from '@angular/router';
import { Home } from './home/pages/home';
import { Login } from './auth/pages/login/login';
import { Signup } from './auth/pages/signup/signup';
import { Otp } from './auth/pages/otp/otp';
import { ResetPassword } from './auth/pages/reset-password/reset-password';
import { InstructorPage } from './instructors/pages/instructor-page/instructor-page';
import { CoursePage } from './courses/pages/course-page/course-page';
import { LecturePage } from './lectures/pages/lecture-page/lecture-page';
import { LessonPage } from './lessons/pages/lesson-page/lesson-page';
import { ProfilePage } from './profile/pages/profile-page/profile-page';
import { UploadFlowTestPage } from './tests/pages/upload-flow-test-page/upload-flow-test-page';
import { lectureAccessGuard } from './lectures/guards/lecture-access.guard';
import { AssessmentsPanel } from './instructor-portal/components/assessments-panel/assessments-panel';
import { PortalProgressPanel } from './instructor-portal/components/progress-panel/progress-panel';
import { InstructorCoursesPage } from './instructor-portal/pages/instructor-courses-page/instructor-courses-page';
import { InstructorCourseEditorPage } from './instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page';
import { InstructorOverviewPage } from './instructor-portal/pages/instructor-overview-page/instructor-overview-page';
import { InstructorPortalPage } from './instructor-portal/pages/instructor-portal-page/instructor-portal-page';
import { InstructorSettingsPage } from './instructor-portal/pages/instructor-settings-page/instructor-settings-page';

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes) },
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'signup', component: Signup },
  { path: 'otp', component: Otp },
  { path: 'reset-password', component: ResetPassword },
  { path: 'profile', component: ProfilePage },
  {
    path: 'instructor-portal',
    component: InstructorPortalPage,
    children: [
      { path: '', pathMatch: 'full', component: InstructorOverviewPage },
      { path: 'courses/new', component: InstructorCourseEditorPage },
      { path: 'courses/grade/:gradeId', component: InstructorCoursesPage },
      { path: 'courses/:gradeId/:courseId', redirectTo: 'courses/:courseId' },
      { path: 'courses/:courseId', component: InstructorCourseEditorPage },
      { path: 'courses', component: InstructorCoursesPage },
      { path: 'assessments', component: AssessmentsPanel },
      { path: 'progress', component: PortalProgressPanel },
      { path: 'settings', component: InstructorSettingsPage },
      {
        path: 'grade/:gradeId/course/:courseId',
        redirectTo: 'courses/:courseId',
        pathMatch: 'full',
      },
      { path: 'grade/:gradeId', redirectTo: 'courses/grade/:gradeId', pathMatch: 'full' },
    ],
  },
  { path: 'instructor/:username', component: InstructorPage },
  {
    path: 'course/:courseID/lecture/:lec_id/lesson/:lesson_id',
    component: LessonPage,
    canActivate: [lectureAccessGuard],
  },
  {
    path: 'course/:courseID/lecture/:lec_id',
    component: LecturePage,
    canActivate: [lectureAccessGuard],
  },
  { path: 'course/:courseID', component: CoursePage },
  { path: 'tests/upload-flow', component: UploadFlowTestPage },
];
