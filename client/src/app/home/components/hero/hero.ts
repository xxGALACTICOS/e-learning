import { Component, DOCUMENT, inject } from '@angular/core';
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

  showGrades(): void {
    this.document.getElementById('grades')?.scrollIntoView({ behavior: 'smooth' });
  }
}
