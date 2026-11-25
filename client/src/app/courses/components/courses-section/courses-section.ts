import { Component } from '@angular/core';
import { CourseCard } from '../course-card/course-card';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [CourseCard, FormsModule],
  selector: 'app-courses-section',
  styleUrl: './courses-section.css',
  templateUrl: './courses-section.html',
})

export class CoursesSection {
  readonly courses = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=85',
      title: 'Mathematics',
      instructor: 'Ahmed Mohamed',
      year: '3rd Secondary'
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=800&q=85',
      title: 'Physics',
      instructor: 'Mohamed Ali',
      year: '2nd Secondary'
    },
    {
      id: 3,
      image: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
      title: '(Online) English - Eazy Englizy',
      instructor: 'Mr Ibrahim Farid',
      year: '3rd Secondary'
    },
    {
      id: 4,
      image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
      title: 'Chemistry',
      instructor: 'Sara Hassan',
      year: '1st Secondary'
    }
  ];
  userName = ''
}
