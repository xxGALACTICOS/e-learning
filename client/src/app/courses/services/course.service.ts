import { Injectable } from '@angular/core';
import { Course } from '../models/course.model';
import { MOCK_COURSES } from '../../data/mock-data';

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly courses: Course[] = MOCK_COURSES;

  getCourses(): Course[] {
    return this.courses;
  }

  getCourseById(id: string): Course | undefined {
    return this.courses.find((course) => course.id === id);
  }
}
