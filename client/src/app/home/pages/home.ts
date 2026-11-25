import { Component } from '@angular/core';
import { Hero } from '../components/hero/hero';
import { InstructorSection } from '../../instructors/components/instructor-section/instructor-section';
import { CoursesSection } from '../../courses/components/courses-section/courses-section';

@Component({
  imports: [Hero, InstructorSection, CoursesSection],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home { }
