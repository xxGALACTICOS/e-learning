import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  ApiCourse,
  ApiCourseWithLessons,
  ApiCreateCoursePayload,
  ApiCreateLessonLinkPayload,
  ApiCreateLessonPayload,
  ApiCreateQuizPayload,
  ApiGrade,
  ApiGradeOption,
  ApiLesson,
  ApiLessonWatchResponse,
  ApiMaterial,
  ApiPage,
  ApiQuizMaterialResponse,
  ApiQuizResponse,
  ApiQuizResult,
  ApiUpdateCoursePayload,
  ApiUpdateLessonPayload,
  ApiUploadIntentPayload,
  ApiUploadResponse,
  ApiWebhookResponse,
} from '../models/course-api.model';

const API = '/api/v1';

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `upload-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

@Injectable({ providedIn: 'root' })
export class CourseApiService {
  private readonly http = inject(HttpClient);

  /**
   * Instructor listing. The backend has no per-instructor filter endpoint, so the
   * catalog listing is used and the UI filters to the signed-in instructor.
   */
  listMyCourses(): Promise<ApiCourse[]> {
    return this.listAllCourses();
  }

  /** Catalog listing used by admins/teachers: every course, flattened from the paged response. */
  async listAllCourses(grade?: ApiGrade): Promise<ApiCourse[]> {
    const params = new URLSearchParams({ page: '0', size: '100' });
    if (grade) params.set('grade', grade);
    const response = await firstValueFrom(
      this.http.get<ApiPage<ApiCourse> | ApiCourse[]>(`${API}/courses?${params.toString()}`),
    );
    return Array.isArray(response) ? response : (response.content ?? []);
  }

  getCourse(courseId: string): Promise<ApiCourseWithLessons> {
    return firstValueFrom(this.http.get<ApiCourseWithLessons>(`${API}/courses/${courseId}`));
  }

  listAllMaterials(): Promise<ApiMaterial[]> {
    return firstValueFrom(this.http.get<ApiMaterial[]>(`${API}/courses/materials`));
  }

  listCourseMaterials(courseId: string): Promise<ApiMaterial[]> {
    return firstValueFrom(
      this.http.get<ApiMaterial[]>(`${API}/courses/${courseId}/materials`),
    );
  }

  listGrades(): Promise<ApiGradeOption[]> {
    return firstValueFrom(this.http.get<ApiGradeOption[]>(`${API}/grades`));
  }

  createCourse(payload: ApiCreateCoursePayload): Promise<ApiCourse> {
    return firstValueFrom(this.http.post<ApiCourse>(`${API}/courses`, payload));
  }

  updateCourse(courseId: string, payload: ApiUpdateCoursePayload): Promise<ApiCourse> {
    return firstValueFrom(this.http.patch<ApiCourse>(`${API}/courses/${courseId}`, payload));
  }

  async deleteCourse(courseId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${API}/courses/${courseId}`));
  }

  listLessons(courseId: string): Promise<ApiLesson[]> {
    return firstValueFrom(this.http.get<ApiLesson[]>(`${API}/courses/${courseId}/lessons`));
  }

  getLesson(courseId: string, lessonId: string): Promise<ApiLesson> {
    return firstValueFrom(
      this.http.get<ApiLesson>(`${API}/courses/${courseId}/lessons/${lessonId}`),
    );
  }

  watchLesson(courseId: string, lessonId: string): Promise<ApiLessonWatchResponse> {
    return firstValueFrom(
      this.http.get<ApiLessonWatchResponse>(
        `${API}/courses/${courseId}/lessons/${lessonId}/watch`,
      ),
    );
  }

  createLesson(courseId: string, payload: ApiCreateLessonPayload): Promise<ApiLesson> {
    return firstValueFrom(
      this.http.post<ApiLesson>(`${API}/courses/${courseId}/lessons`, payload),
    );
  }

  createLinkLesson(
    courseId: string,
    payload: ApiCreateLessonLinkPayload,
  ): Promise<ApiLesson> {
    return this.createLesson(courseId, {
      name: payload.name,
      description: payload.description,
      type: payload.type,
      sectionName: payload.sectionName,
      position: payload.position,
      youtubeUrl: payload.youtubeUrl ?? payload.externalUrl,
      materialId: payload.materialId,
      objectKey: payload.objectKey,
      sizeBytes: payload.sizeBytes,
      contentType: payload.contentType,
      content: payload.content,
      published: payload.published,
    });
  }

  reuseLesson(
    courseId: string,
    payload: { sourceCourseId: string; sourceLessonId: string; sectionName: string; position: number },
  ): Promise<ApiLesson> {
    return this.createLesson(courseId, {
      name: payload.sourceLessonId,
      description: payload.sourceLessonId,
      type: 'TUTORIAL',
      sectionName: payload.sectionName,
      position: payload.position,
      materialId: payload.sourceLessonId,
    });
  }

  updateLesson(
    courseId: string,
    lessonId: string,
    payload: ApiUpdateLessonPayload,
  ): Promise<ApiLesson> {
    // The backend UpdateLessonRequest only accepts metadata fields; strip any
    // content/published/externalUrl keys the UI keeps locally.
    const body: ApiUpdateLessonPayload = {};
    if (payload.name !== undefined) body.name = payload.name;
    if (payload.description !== undefined) body.description = payload.description;
    if (payload.sectionName !== undefined) body.sectionName = payload.sectionName;
    if (payload.position !== undefined) body.position = payload.position;
    return firstValueFrom(
      this.http.patch<ApiLesson>(`${API}/courses/${courseId}/lessons/${lessonId}`, body),
    );
  }

  async deleteLesson(courseId: string, lessonId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${API}/courses/${courseId}/lessons/${lessonId}`),
    );
  }

  createQuiz(courseId: string, payload: ApiCreateQuizPayload): Promise<ApiQuizMaterialResponse> {
    return firstValueFrom(
      this.http.post<ApiQuizMaterialResponse>(`${API}/courses/${courseId}/quizzes`, payload),
    );
  }

  getQuiz(lessonId: string): Promise<ApiQuizResponse> {
    return firstValueFrom(this.http.get<ApiQuizResponse>(`${API}/lessons/${lessonId}/quiz`));
  }

  submitQuiz(lessonId: string, answers: string[]): Promise<ApiQuizResult> {
    return firstValueFrom(
      this.http.post<ApiQuizResult>(`${API}/lessons/${lessonId}/quiz/submit`, { answers }),
    );
  }

  getQuizResults(lessonId: string): Promise<ApiQuizResult> {
    return firstValueFrom(
      this.http.get<ApiQuizResult>(`${API}/lessons/${lessonId}/quiz/results`),
    );
  }

  /** Step 1 of the upload flow: register the upload intent and receive a presigned S3 PUT URL. */
  createUploadIntent(payload: ApiUploadIntentPayload): Promise<ApiUploadResponse> {
    return firstValueFrom(
      this.http.post<ApiUploadResponse>(`${API}/uploads`, payload, {
        headers: new HttpHeaders({ 'Idempotency-Key': newIdempotencyKey() }),
      }),
    );
  }

  /**
   * Step 2: upload the file bytes directly to S3/MinIO using the presigned URL.
   * Returns the ETag header when S3 exposes it (CORS may hide it).
   */
  async uploadFileToPresignedUrl(upload: ApiUploadResponse, file: File): Promise<string | null> {
    const headers = new HttpHeaders(upload.requiredHeaders ?? {});
    const response = await firstValueFrom(
      this.http.put(upload.presignedUrl, file, {
        headers,
        responseType: 'text',
        observe: 'response',
      }),
    );
    return response.headers.get('ETag');
  }

  /**
   * Step 3: confirm the upload. In production the S3 webhook fires automatically;
   * locally we invoke the same confirmation handler through the e2e endpoint so
   * the material + lesson are created deterministically.
   */
  confirmUpload(objectKey: string, sizeBytes: number, etag?: string): Promise<ApiWebhookResponse> {
    return firstValueFrom(
      this.http.post<ApiWebhookResponse>(`${API}/e2e/uploads/confirm`, {
        objectKey,
        sizeBytes,
        etag: etag ?? null,
      }),
    );
  }
}
