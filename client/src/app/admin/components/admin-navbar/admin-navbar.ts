import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroUserCircle } from '@ng-icons/heroicons/outline';

@Component({
  selector: 'app-admin-navbar',
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroUserCircle })],
  templateUrl: './admin-navbar.html',
})
export class AdminNavbar {
  readonly adminName = 'Admin';
}
