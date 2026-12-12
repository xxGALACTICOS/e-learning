import { Component, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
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
  readonly isInstructorPortal = signal(false);

  constructor(private readonly router: Router) {
    this.isInstructorPortal.set(this.router.url.startsWith('/instructor-portal'));
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.isInstructorPortal.set(event.urlAfterRedirects.startsWith('/instructor-portal'));
      });
  }
}
