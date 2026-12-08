import { Component, Input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroAcademicCapMicro, heroPhoneMicro } from '@ng-icons/heroicons/micro';

@Component({
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroAcademicCapMicro, heroPhoneMicro })],
  selector: 'app-profile-header',
  styleUrl: './profile-header.css',
  templateUrl: './profile-header.html',
})
export class ProfileHeader {
  @Input({ required: true }) name!: string;
  @Input({ required: true }) initials!: string;
  @Input({ required: true }) year!: string;
  @Input({ required: true }) phone!: string;
}
