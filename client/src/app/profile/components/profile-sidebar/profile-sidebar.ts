import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroAcademicCapMicro,
  heroArrowRightStartOnRectangleMicro,
  heroChartBarMicro,
  heroClipboardDocumentCheckMicro,
  heroUserMicro,
} from '@ng-icons/heroicons/micro';
import { ProfileTab, ProfileTabItem } from '../../models/profile.model';

@Component({
  imports: [NgIcon, RouterLink],
  viewProviders: [
    provideIcons({
      heroAcademicCapMicro,
      heroArrowRightStartOnRectangleMicro,
      heroChartBarMicro,
      heroClipboardDocumentCheckMicro,
      heroUserMicro,
    }),
  ],
  selector: 'app-profile-sidebar',
  styleUrl: './profile-sidebar.css',
  templateUrl: './profile-sidebar.html',
})
export class ProfileSidebar {
  @Input({ required: true }) tabs!: ProfileTabItem[];
  @Input({ required: true }) activeTab!: ProfileTab;
  @Input() isLoggedIn = false;

  @Output() readonly tabSelected = new EventEmitter<ProfileTab>();
  @Output() readonly logout = new EventEmitter<void>();
}
