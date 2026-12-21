import { Component, Input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroInformationCircleMicro } from '@ng-icons/heroicons/micro';
import { ProfileField } from '../../models/profile.model';

@Component({
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroInformationCircleMicro })],
  selector: 'app-personal-panel',
  styleUrl: './personal-panel.css',
  templateUrl: './personal-panel.html',
})
export class PersonalPanel {
  @Input({ required: true }) fields!: ProfileField[];
  @Input() isLoggedIn = false;
}
