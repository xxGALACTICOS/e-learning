import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Navbar } from './shared/navbar/navbar';
import { Footer } from './shared/footer/footer';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [RouterOutlet, Navbar, Footer, FormsModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('client');
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly path = computed(() => this.url().split(/[?#]/)[0]);
  readonly isAdmin = computed(() => this.path() === '/admin' || this.path().startsWith('/admin/'));
  readonly isInstructorPortal = computed(() => this.path() === '/instructor-portal' || this.path().startsWith('/instructor-portal/'));
  readonly isQuizPortal = computed(() => this.path() === '/quiz' || this.path().startsWith('/quiz/'));
}
