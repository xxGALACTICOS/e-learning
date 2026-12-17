import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroArrowRightOnRectangle, heroUserCircle } from '@ng-icons/heroicons/outline';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-admin-navbar',
  imports: [NgIcon, RouterLink],
  viewProviders: [provideIcons({ heroUserCircle, heroArrowRightOnRectangle })],
  templateUrl: './admin-navbar.html',
})
export class AdminNavbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly adminName = computed(() => {
    const user = this.auth.user();
    return user ? [user.firstName, user.lastName].filter(Boolean).join(' ') || 'المشرف' : 'المشرف';
  });

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
