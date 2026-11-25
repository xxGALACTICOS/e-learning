import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Home } from './pages/home';
import { Hero } from './components/hero/hero';
import { InstructorSection } from '../instructors/components/instructor-section/instructor-section';
import { CoursesSection } from '../courses/components/courses-section/courses-section';

@NgModule({
  imports: [CommonModule, Home, Hero, InstructorSection, CoursesSection],
  exports: [Home, Hero, InstructorSection, CoursesSection],
})
export class HomeModule { }
