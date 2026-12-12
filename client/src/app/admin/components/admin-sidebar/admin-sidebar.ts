import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroHome, heroUsers, heroAcademicCap, heroBookOpen, heroKey } from '@ng-icons/heroicons/outline';

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  viewProviders: [provideIcons({ heroHome, heroUsers, heroAcademicCap, heroBookOpen, heroKey })],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.css',
})
export class AdminSidebar {
  readonly links = [
    { label: 'Dashboard', path: '/admin', icon: 'heroHome', enabled: true },
    { label: 'Teachers', path: '/admin/teachers', icon: 'heroUsers', enabled: true },
    { label: 'Students', path: '/admin/students', icon: 'heroAcademicCap', enabled: true },
    { label: 'Courses', path: '/admin/courses', icon: 'heroBookOpen', enabled: true },
    { label: 'Access Codes', path: '/admin/access-codes', icon: 'heroKey', enabled: true },
  ];
}
