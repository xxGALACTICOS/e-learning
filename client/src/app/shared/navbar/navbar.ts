import { Component, DOCUMENT, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth/services/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  readonly user = this.auth.user;

  readonly showInstructorLink = computed(() => {
    const role = this.user()?.role;
    // Keep protected destinations out of the guest navigation.
    return role === 'TEACHER' || role === 'ADMIN';
  });

  readonly isStudent = computed(() => this.user()?.role === 'STUDENT');

  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  readonly accountRoute = computed(() => {
    const role = this.user()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'TEACHER') return '/instructor-portal';
    return '/profile';
  });

  readonly accountLabel = computed(() => {
    const user = this.user();
    if (!user) return '';
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    if (user.role === 'ADMIN') return `فتح لوحة الإدارة لـ ${fullName}`;
    if (user.role === 'TEACHER') return `فتح بوابة المعلم لـ ${fullName}`;
    return `فتح الملف الشخصي لـ ${fullName}`;
  });

  readonly initials = computed(() => {
    const user = this.user();

    if (!user) return '';

    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  async goToSection(sectionId: 'teachers' | 'grades', event?: Event): Promise<void> {
    event?.preventDefault();
    const scrollToTarget = () => {
      this.document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (this.router.url === '/' || this.router.url.startsWith('/#')) {
      scrollToTarget();
      return;
    }

    await this.router.navigate(['/'], { fragment: sectionId });
    setTimeout(scrollToTarget, 60);
  }
}
