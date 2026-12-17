import { Component, Input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink, DecimalPipe],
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
  @Input() description = '';
  @Input() subject = '';
  @Input() price: number | null | undefined = null;
}
