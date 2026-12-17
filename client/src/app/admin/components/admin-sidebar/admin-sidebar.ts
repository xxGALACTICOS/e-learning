import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroAcademicCap,
  heroArrowRightOnRectangle,
  heroBookOpen,
  heroHome,
  heroKey,
  heroUsers,
} from '@ng-icons/heroicons/outline';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  viewProviders: [
    provideIcons({
      heroHome,
      heroUsers,
      heroAcademicCap,
      heroBookOpen,
      heroKey,
      heroArrowRightOnRectangle,
    }),
  ],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.css',
})
export class AdminSidebar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly links = [
    { label: 'نظرة عامة', path: '/admin', icon: 'heroHome', enabled: true },
    { label: 'المعلمون', path: '/admin/teachers', icon: 'heroUsers', enabled: true },
    { label: 'الطلاب', path: '/admin/students', icon: 'heroAcademicCap', enabled: true },
    { label: 'الكورسات', path: '/admin/courses', icon: 'heroBookOpen', enabled: true },
    { label: 'أكواد الاشتراك', path: '/admin/access-codes', icon: 'heroKey', enabled: true },
  ];

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
