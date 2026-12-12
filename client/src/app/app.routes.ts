import { Routes } from '@angular/router';
import { Home } from './home/pages/home';
import { Login } from './auth/pages/login/login';
import { Signup } from './auth/pages/signup/signup';
import { InstructorPage } from './instructors/pages/instructor-page/instructor-page';
import { CoursePage } from './courses/pages/course-page/course-page';
import { LecturePage } from './lectures/pages/lecture-page/lecture-page';
import { LessonPage } from './lessons/pages/lesson-page/lesson-page';
import { ProfilePage } from './profile/pages/profile-page/profile-page';
import { UploadFlowTestPage } from './tests/pages/upload-flow-test-page/upload-flow-test-page';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'signup', component: Signup },
  { path: 'profile', component: ProfilePage },
  { path: 'instructor/:username', component: InstructorPage },
  {
    path: 'course/:courseID/lecture/:lec_id/lesson/:lesson_id',
    component: LessonPage,
  },
  { path: 'course/:courseID/lecture/:lec_id', component: LecturePage },
  { path: 'course/:courseID', component: CoursePage },
  { path: 'tests/upload-flow', component: UploadFlowTestPage },
];
