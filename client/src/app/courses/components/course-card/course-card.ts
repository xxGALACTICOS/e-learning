import { Component, Input } from '@angular/core';

@Component({
  imports: [],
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
