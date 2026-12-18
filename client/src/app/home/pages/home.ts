import { Component } from '@angular/core';
import { CoursesSection } from '../../courses/components/courses-section/courses-section';
import { InstructorSection } from '../../instructors/components/instructor-section/instructor-section';
import { Hero } from '../components/hero/hero';
import { StatsSection } from '../components/stats-section/stats-section';

@Component({
  imports: [Hero, InstructorSection, CoursesSection, StatsSection],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {}
