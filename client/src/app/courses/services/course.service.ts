import { computed, Injectable, signal } from '@angular/core';
import { Course, CourseStatus } from '../models/course.model';
import {
  ContentPublishStatus,
  LessonContentType,
} from '../../lessons/models/lesson.model';
import type { Quiz } from '../../quiz/models/quiz.model';

export interface CreateCourseInput {
  title: string;
  subject: string;
  year: string;
  instructor: string;
  description: string;
  image: string;
  code?: string;
  term?: string;
  status?: CourseStatus;
  price?: number;
}

export interface CreateLessonItemInput {
  type: LessonContentType;
  title: string;
  duration: number;
  videoId?: string;
  videoUrl?: string;
  fileUrl?: string;
  description?: string;
  fileName?: string;
  fileSize?: string;
  articleContent?: string;
  instructions?: string;
  dueDate?: string;
  maxScore?: number;
  sectionId?: string;
  questionCount?: number;
  passScore?: number;
  status?: ContentPublishStatus;
  quiz?: Quiz;
}

/**
 * Presentation view-model cache populated exclusively from backend API responses
 * via InstructorCourseStore. Do not add local-only domain mutations here.
 */
@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly coursesState = signal<Course[]>([]);

  readonly courses = this.coursesState.asReadonly();
  readonly publishedCourses = computed(() =>
    this.coursesState().filter((course) => (course.status ?? 'Published') === 'Published'),
  );

  getCourses(): Course[] {
    return this.coursesState();
  }

  getCourseById(id: string): Course | undefined {
    return this.coursesState().find((course) => course.id === id);
  }

  /** Merge an API-backed course into the shared view-model cache. */
  upsertCourse(course: Course): void {
    this.coursesState.update((courses) => [
      course,
      ...courses.filter((entry) => entry.id !== course.id),
    ]);
  }

  replaceCourses(courses: Course[]): void {
    this.coursesState.set(courses);
  }

  /** Synchronize presentation fields on an already-cached course after an API update. */
  patchCourse(courseId: string, patch: Partial<CreateCourseInput>): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              ...patch,
              title: patch.title !== undefined ? patch.title.trim() : course.title,
              subject: patch.subject !== undefined ? patch.subject.trim() : course.subject,
              instructor:
                patch.instructor !== undefined ? patch.instructor.trim() : course.instructor,
              description:
                patch.description !== undefined ? patch.description.trim() : course.description,
              image: patch.image !== undefined ? patch.image.trim() : course.image,
              code: patch.code !== undefined ? patch.code.trim() : course.code,
              term: patch.term !== undefined ? patch.term.trim() : course.term,
            }
          : course,
      ),
    );
  }

  deleteCourse(courseId: string): void {
    this.coursesState.update((list) => list.filter((course) => course.id !== courseId));
  }

  clear(): void {
    this.coursesState.set([]);
  }
}
