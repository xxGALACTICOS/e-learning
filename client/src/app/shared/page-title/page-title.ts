import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ResolveFn, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { CourseService } from '../../courses/services/course.service';
import { InstructorPortalService } from '../../instructor-portal/services/instructor-portal.service';
import { LessonContentType } from '../../lessons/models/lesson.model';
import { QuizService } from '../../quiz/services/quiz.service';

const TYPE_LABELS: Record<LessonContentType, string> = {
  quiz: 'اختبار',
  video: 'فيديو',
  article: 'ملف',
  pdf: 'ملف',
  homework: 'واجب',
};

@Injectable({
  providedIn: 'root',
})
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · corex64` : 'corex64');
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
  return course?.title ?? 'كورس';
};

export const lecturePageTitle: ResolveFn<string> = (route) => {
  const { lecture } = findLecture(
    inject(CourseService),
    route.paramMap.get('courseID'),
    route.paramMap.get('lec_id'),
  );
  return lecture?.title ?? 'محاضرة';
};

export const lessonPageTitle: ResolveFn<string> = (route) => {
  const { lecture } = findLecture(
    inject(CourseService),
    route.paramMap.get('courseID'),
    route.paramMap.get('lec_id'),
  );
  const lesson = lecture?.items.find((item) => item.id === route.paramMap.get('lesson_id'));
  return lesson?.title ?? 'درس';
};

export const portalCourseTitle: ResolveFn<string> = (route) => {
  const courseId = route.paramMap.get('courseId');
  const course = courseId ? inject(CourseService).getCourseById(courseId) : undefined;
  return course?.title ?? 'كورس';
};

export const portalGradeTitle: ResolveFn<string> = (route) => {
  const gradeId = route.paramMap.get('gradeId');
  const grade = gradeId ? inject(InstructorPortalService).getGradeById(gradeId) : undefined;
  return grade?.label ?? 'جميع الكورسات';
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
  return `${TYPE_LABELS[type] ?? 'درس'} جديد`;
};

export const instructorPageTitle: ResolveFn<string> = () => 'المعلم';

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
