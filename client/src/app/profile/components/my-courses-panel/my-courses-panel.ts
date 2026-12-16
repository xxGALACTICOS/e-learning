import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroArrowRightMicro } from '@ng-icons/heroicons/micro';
import { CourseProgress } from '../../models/profile.model';

@Component({
  imports: [NgIcon, RouterLink],
  selector: 'app-my-courses-panel',
  templateUrl: './my-courses-panel.html',
  viewProviders: [provideIcons({ heroArrowRightMicro })],
})
export class MyCoursesPanel {
  @Input({ required: true }) courses!: CourseProgress[];
}
