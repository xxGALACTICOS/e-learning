import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MATERIAL_LABELS } from '../../catalog';
import { CurriculumSection, formatSize } from '../../curriculum';

@Component({
  selector: 'app-course-section',
  imports: [RouterLink],
  templateUrl: './course-section.html',
  styleUrl: './course-section.css',
})
export class CourseSection {
  readonly section = input.required<CurriculumSection>();
  readonly courseId = input.required<string>();
  readonly number = input(1);
  readonly unlocked = input(false);

  readonly labels = MATERIAL_LABELS;
  readonly formatSize = formatSize;
}
