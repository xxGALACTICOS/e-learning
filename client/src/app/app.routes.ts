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

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'signup', component: Signup },
  { path: 'otp', component: Otp },
  { path: 'reset-password', component: ResetPassword },
  { path: 'profile', component: ProfilePage },
  { path: 'instructor/:username', component: InstructorPage },
  {
    path: 'course/:courseID/lecture/:lec_id/lesson/:lesson_id',
    component: LessonPage,
  },
  { path: 'course/:courseID/lecture/:lec_id', component: LecturePage },
  { path: 'course/:courseID', component: CoursePage },
];
