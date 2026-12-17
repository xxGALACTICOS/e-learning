import { Component } from '@angular/core';
import { CoursesSection } from '../../courses/components/courses-section/courses-section';

@Component({
  imports: [CoursesSection],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {}
