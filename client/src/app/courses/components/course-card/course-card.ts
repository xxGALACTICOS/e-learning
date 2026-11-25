import { Component, Input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroBookmarkMicro } from '@ng-icons/heroicons/micro';

@Component({
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroBookmarkMicro })],
  selector: 'app-course-card',
  styleUrl: './course-card.css',
  templateUrl: './course-card.html',
})
export class CourseCard {
  @Input() image = '';
  @Input() title = '';
  @Input() instructor = '';
  @Input() year = '';
}
