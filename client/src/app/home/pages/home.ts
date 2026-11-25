import { Component } from '@angular/core';
import { Hero } from '../components/hero/hero';
import { InstructorSection } from '../../instructors/components/instructor-section/instructor-section';
import { CoursesSection } from '../../courses/components/courses-section/courses-section';
import { StatsSection } from '../components/stats-section/stats-section';

@Component({
  imports: [Hero, InstructorSection, CoursesSection, StatsSection],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home { }
