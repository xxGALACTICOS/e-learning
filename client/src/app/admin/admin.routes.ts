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
      { path: '', component: Dashboard, title: 'لوحة الإدارة' },
      { path: 'teachers', component: Teachers, title: 'إدارة المعلمين' },
      { path: 'students', component: Students, title: 'إدارة الطلاب' },
      { path: 'courses', component: Courses, title: 'إدارة الكورسات' },
      { path: 'access-codes', component: AccessCodes, title: 'أكواد الاشتراك' },
    ],
  },
];
