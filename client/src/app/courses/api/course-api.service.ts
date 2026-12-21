import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiCourse,
  ApiCourseStatus,
  ApiCourseWithLessons,
  ApiLesson,
  ApiLessonDetail,
  ApiMaterial,
  ApiPage,
  ApiWatchResponse,
  CreateApiCourse,
  CreateApiLesson,
  CreateApiUpload,
  CreateApiQuiz,
  ApiQuizCreated,
  ApiQuizPreview,
  ApiUploadIntent,
  UpdateApiCourse,
  UpdateApiLesson,
  ApiSection,
  CreateApiSection,
  UpdateApiSection,
  UpdateApiQuiz,
} from './course-api.models';

@Injectable({ providedIn: 'root' })
export class CourseApiService {
  private readonly http = inject(HttpClient);
  private readonly coursesUrl = '/api/v1/courses';

  listPublicCourses(options: { grade?: string; page?: number; size?: number } = {}): Observable<ApiPage<ApiCourse>> {
    let params = new HttpParams()
      .set('page', options.page ?? 0)
      .set('size', options.size ?? 100);
    if (options.grade) params = params.set('grade', options.grade);
    return this.http.get<ApiPage<ApiCourse>>('/api/v1/catalog/courses', { params });
  }

  getPublicCourse(courseId: string): Observable<ApiCourseWithLessons> {
    return this.http.get<ApiCourseWithLessons>(
      `/api/v1/catalog/courses/${encodeURIComponent(courseId)}`,
    );
  }

  listCourses(options: { grade?: string; page?: number; size?: number } = {}): Observable<ApiPage<ApiCourse>> {
    let params = new HttpParams()
      .set('page', options.page ?? 0)
      .set('size', options.size ?? 100);
    if (options.grade) params = params.set('grade', options.grade);
    return this.http.get<ApiPage<ApiCourse>>(this.coursesUrl, { params });
  }

  getCourse(courseId: string): Observable<ApiCourseWithLessons> {
    return this.http.get<ApiCourseWithLessons>(`${this.coursesUrl}/${encodeURIComponent(courseId)}`);
  }

  createCourse(input: CreateApiCourse): Observable<ApiCourse> {
    return this.http.post<ApiCourse>(this.coursesUrl, input);
  }

  updateCourse(courseId: string, patch: UpdateApiCourse): Observable<ApiCourse> {
    return this.http.patch<ApiCourse>(`${this.coursesUrl}/${encodeURIComponent(courseId)}`, patch);
  }

  updateCourseStatus(courseId: string, status: ApiCourseStatus): Observable<ApiCourse> {
    return this.http.patch<ApiCourse>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/status`,
      { status },
    );
  }

  deleteCourse(courseId: string): Observable<void> {
    return this.http.delete<void>(`${this.coursesUrl}/${encodeURIComponent(courseId)}`);
  }

  listSections(courseId: string): Observable<ApiSection[]> {
    return this.http.get<ApiSection[]>(`${this.coursesUrl}/${encodeURIComponent(courseId)}/sections`);
  }

  createSection(courseId: string, input: CreateApiSection): Observable<ApiSection> {
    return this.http.post<ApiSection>(`${this.coursesUrl}/${encodeURIComponent(courseId)}/sections`, input);
  }

  updateSection(courseId: string, sectionId: string, patch: UpdateApiSection): Observable<ApiSection> {
    return this.http.patch<ApiSection>(`${this.coursesUrl}/${encodeURIComponent(courseId)}/sections/${encodeURIComponent(sectionId)}`, patch);
  }

  deleteSection(courseId: string, sectionId: string): Observable<void> {
    return this.http.delete<void>(`${this.coursesUrl}/${encodeURIComponent(courseId)}/sections/${encodeURIComponent(sectionId)}`);
  }

  listLessons(courseId: string): Observable<ApiLesson[]> {
    return this.http.get<ApiLesson[]>(`${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons`);
  }

  getLesson(courseId: string, lessonId: string): Observable<ApiLessonDetail> {
    return this.http.get<ApiLessonDetail>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
    );
  }

  getLessonPreviewUrl(courseId: string, lessonId: string): Observable<ApiWatchResponse> {
    return this.http.get<ApiWatchResponse>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/preview`,
    );
  }

  getQuizPreview(courseId: string, lessonId: string): Observable<ApiQuizPreview> {
    return this.http.get<ApiQuizPreview>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(lessonId)}/preview`,
    );
  }

  createQuiz(courseId: string, input: CreateApiQuiz): Observable<ApiQuizCreated> {
    return this.http.post<ApiQuizCreated>(`/api/v1/courses/${encodeURIComponent(courseId)}/quizzes`, input);
  }

  updateQuiz(courseId: string, lessonId: string, input: UpdateApiQuiz): Observable<ApiQuizCreated> {
    return this.http.put<ApiQuizCreated>(`/api/v1/courses/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(lessonId)}`, input);
  }

  createUploadIntent(input: CreateApiUpload, idempotencyKey: string): Observable<ApiUploadIntent> {
    return this.http.post<ApiUploadIntent>('/api/v1/uploads', input, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }

  createLesson(courseId: string, input: CreateApiLesson): Observable<ApiLesson> {
    return this.http.post<ApiLesson>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons`,
      input,
    );
  }

  replaceTutorialMaterial(courseId: string, lessonId: string, url: string): Observable<ApiLesson> {
    return this.http.patch<ApiLesson>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/material`,
      { url },
    );
  }

  updateLesson(courseId: string, lessonId: string, patch: UpdateApiLesson): Observable<ApiLesson> {
    return this.http.patch<ApiLesson>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      patch,
    );
  }

  deleteLesson(courseId: string, lessonId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
    );
  }

  getCourseMaterials(courseId: string): Observable<ApiMaterial[]> {
    return this.http.get<ApiMaterial[]>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/materials`,
    );
  }

  getLessonWatchUrl(courseId: string, lessonId: string): Observable<ApiWatchResponse> {
    return this.http.get<ApiWatchResponse>(
      `${this.coursesUrl}/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/watch`,
    );
  }
}
