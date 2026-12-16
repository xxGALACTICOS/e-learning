import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroAcademicCap,
  heroArrowRightStartOnRectangle,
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
      heroAcademicCap,
      heroArrowRightStartOnRectangle,
      heroBookOpen,
      heroHome,
      heroKey,
      heroUsers,
    }),
  ],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.css',
})
export class AdminSidebar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly links = [
    { label: 'Dashboard', path: '/admin', icon: 'heroHome', enabled: true },
    { label: 'Teachers', path: '/admin/teachers', icon: 'heroUsers', enabled: true },
    { label: 'Students', path: '/admin/students', icon: 'heroAcademicCap', enabled: true },
    { label: 'Courses', path: '/admin/courses', icon: 'heroBookOpen', enabled: true },
    { label: 'Access Codes', path: '/admin/access-codes', icon: 'heroKey', enabled: true },
  ];

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
