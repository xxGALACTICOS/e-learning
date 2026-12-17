import { Component, DOCUMENT, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-hero',
  styleUrl: './hero.css',
  templateUrl: './hero.html',
})
export class Hero {
  private readonly document = inject(DOCUMENT);
  readonly user = inject(AuthService).user;

  readonly workspaceRoute = computed(() => {
    const role = this.user()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'TEACHER') return '/instructor-portal';
    return '/profile';
  });

  readonly workspaceLabel = computed(() => {
    const role = this.user()?.role;
    if (role === 'ADMIN') return 'الانتقال إلى لوحة الإدارة';
    if (role === 'TEACHER') return 'الانتقال إلى بوابة المعلم';
    return 'الانتقال إلى ملفي الشخصي';
  });

  showTeachers(): void {
    this.document.getElementById('teachers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  showGrades(): void {
    this.document.getElementById('grades')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
