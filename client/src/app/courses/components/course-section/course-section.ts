import { Component, Input } from '@angular/core';
import { LectureRow } from '../../../lectures/components/lecture-row/lecture-row';
import { Section } from '../../models/course-section.model';

@Component({
  selector: 'app-course-section',
  imports: [LectureRow],
  templateUrl: './course-section.html',
  styleUrl: './course-section.css',
})
export class CourseSection {
  @Input({ required: true }) section!: Section;
  @Input({ required: true }) courseId!: string;
  @Input() isPurchased = false;
}
