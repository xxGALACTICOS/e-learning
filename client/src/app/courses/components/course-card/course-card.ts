import { Component, Input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroBookmarkMicro } from '@ng-icons/heroicons/micro';
import { RouterLink } from '@angular/router';

@Component({
  imports: [NgIcon, RouterLink],
  viewProviders: [provideIcons({ heroBookmarkMicro })],
  selector: 'app-course-card',
  styleUrl: './course-card.css',
  templateUrl: './course-card.html',
})
export class CourseCard {
  @Input() id: string | number = '';
  @Input() image = '';
  @Input() title = '';
  @Input() instructor = '';
  @Input() year = '';
}
