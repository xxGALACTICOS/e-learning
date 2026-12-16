import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-hero',
  styleUrl: './hero.css',
  templateUrl: './hero.html',
})
export class Hero {
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;
  readonly isVerified = this.auth.isVerified;
  readonly firstName = computed(() => this.user()?.firstName ?? '');

  constructor() {
    void this.auth.verifySession();
  }
}
