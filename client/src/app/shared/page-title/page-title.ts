import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ResolveFn, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { CourseService } from '../../courses/services/course.service';
import { INSTRUCTORS } from '../../data/mock-data';
import { InstructorPortalService } from '../../instructor-portal/services/instructor-portal.service';
import { LessonContentType } from '../../lessons/models/lesson.model';
import { QuizService } from '../../quiz/services/quiz.service';

const TYPE_LABELS: Record<LessonContentType, string> = {
  quiz: 'quiz',
  video: 'video',
  article: 'article',
  pdf: 'pdf',
  homework: 'homework',
};

@Injectable({
  providedIn: 'root',
})
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · Edumate` : 'Edumate');
  }
}

function findLecture(
  courseService: CourseService,
  courseId: string | null,
  lectureId: string | null,
) {
  const course = courseId ? courseService.getCourseById(courseId) : undefined;
  const lecture = course?.sections
    .flatMap((section) => section.lectures)
    .find((entry) => entry.id === lectureId);
  return { course, lecture };
}

export const coursePageTitle: ResolveFn<string> = (route) => {
  const courseId = route.paramMap.get('courseID');
  const course = courseId ? inject(CourseService).getCourseById(courseId) : undefined;
  return course?.title ?? 'Course';
};

export const lecturePageTitle: ResolveFn<string> = (route) => {
  const { lecture } = findLecture(
    inject(CourseService),
    route.paramMap.get('courseID'),
    route.paramMap.get('lec_id'),
  );
  return lecture?.title ?? 'Lecture';
};

export const lessonPageTitle: ResolveFn<string> = (route) => {
  const { lecture } = findLecture(
    inject(CourseService),
    route.paramMap.get('courseID'),
    route.paramMap.get('lec_id'),
  );
  const lesson = lecture?.items.find((item) => item.id === route.paramMap.get('lesson_id'));
  return lesson?.title ?? 'Lesson';
};

export const portalCourseTitle: ResolveFn<string> = (route) => {
  const courseId = route.paramMap.get('courseId');
  const course = courseId ? inject(CourseService).getCourseById(courseId) : undefined;
  return course?.title ?? 'Course';
};

export const portalGradeTitle: ResolveFn<string> = (route) => {
  const gradeId = route.paramMap.get('gradeId');
  const grade = gradeId ? inject(InstructorPortalService).getGradeById(gradeId) : undefined;
  return grade?.label ?? 'All courses';
};

export const lessonEditorTitle: ResolveFn<string> = (route) => {
  const { lecture } = findLecture(
    inject(CourseService),
    route.paramMap.get('courseId'),
    route.paramMap.get('lectureId'),
  );
  const lessonId = route.paramMap.get('lessonId');
  const item = lessonId ? lecture?.items.find((entry) => entry.id === lessonId) : undefined;
  if (item) return item.title;

  const type = (route.paramMap.get('type') ?? 'video') as LessonContentType;
  return `New ${TYPE_LABELS[type] ?? 'lesson'}`;
};

export const instructorPageTitle: ResolveFn<string> = (route) => {
  const username = route.paramMap.get('username') ?? '';
  const editable = inject(InstructorPortalService).instructor();
  if (editable.username === username) return editable.name;

  const match = INSTRUCTORS.find((entry) => entry.username === username);
  if (match) return match.name;

  return username
    ? username
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'Instructor';
};

export const quizPageTitle: ResolveFn<string> = (route) => {
  const courseService = inject(CourseService);
  const params = route.queryParamMap;
  const { lecture } = findLecture(courseService, params.get('courseId'), params.get('lectureId'));
  const lessonId = params.get('lessonId');
  const item = lessonId ? lecture?.items.find((entry) => entry.id === lessonId) : undefined;
  if (item?.quiz) return item.quiz.title;
  if (item) return item.title;

  return inject(QuizService).quiz().title || 'Quiz';
};
