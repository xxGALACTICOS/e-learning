import { AccessCodes } from './pages/access-codes/access-codes';
import { Courses } from './pages/courses/courses';
import { Students } from './pages/students/students';
import { Routes } from '@angular/router';
import { AdminLayout } from './components/admin-layout/admin-layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { Teachers } from './pages/teachers/teachers';

export const adminRoutes: Routes = [
  {
    path: '', component: AdminLayout,
    children: [
      { path: '', component: Dashboard },
      { path: 'teachers', component: Teachers },
      { path: 'students', component: Students },
      { path: 'courses/new', loadComponent: () => import('../instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page').then(m => m.InstructorCourseEditorPage) },
      { path: 'courses/:courseId/studio/lectures/:lectureId/lessons/new/:type', loadComponent: () => import('../instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(m => m.LessonItemEditorPage) },
      { path: 'courses/:courseId/studio/lectures/:lectureId/lessons/:lessonId/edit', loadComponent: () => import('../instructor-portal/pages/lesson-item-editor-page/lesson-item-editor-page').then(m => m.LessonItemEditorPage) },
      { path: 'courses/:courseId/studio', loadComponent: () => import('../instructor-portal/pages/instructor-course-editor-page/instructor-course-editor-page').then(m => m.InstructorCourseEditorPage) },
      { path: 'courses', component: Courses },
      { path: 'access-codes', component: AccessCodes },
    ],
  },
];
