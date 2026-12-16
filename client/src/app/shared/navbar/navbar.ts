import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/services/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;
  readonly role = this.auth.role;
  readonly homeLink = computed(() => this.auth.homeFor(this.role()));

  readonly initials = computed(() => {
    const user = this.user();

    if (!user) return '';

    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });
}
