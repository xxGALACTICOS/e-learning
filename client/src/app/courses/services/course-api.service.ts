import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  ApiCourse,
  ApiCreateCoursePayload,
  ApiCreateLessonLinkPayload,
  ApiCreateQuizPayload,
  ApiLesson,
  ApiQuizMaterialResponse,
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

  listMyCourses(): Promise<ApiCourse[]> {
    return firstValueFrom(this.http.get<ApiCourse[]>(`${API}/courses/mine`));
  }

  getCourse(courseId: string): Promise<ApiCourse> {
    return firstValueFrom(this.http.get<ApiCourse>(`${API}/courses/${courseId}`));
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

  createLinkLesson(
    courseId: string,
    payload: ApiCreateLessonLinkPayload,
  ): Promise<ApiLesson> {
    return firstValueFrom(
      this.http.post<ApiLesson>(`${API}/courses/${courseId}/lessons/link`, payload),
    );
  }

  reuseLesson(
    courseId: string,
    payload: { sourceCourseId: string; sourceLessonId: string; sectionName: string; position: number },
  ): Promise<ApiLesson> {
    return firstValueFrom(
      this.http.post<ApiLesson>(`${API}/courses/${courseId}/lessons/reuse`, payload),
    );
  }

  updateLesson(
    courseId: string,
    lessonId: string,
    payload: ApiUpdateLessonPayload,
  ): Promise<ApiLesson> {
    return firstValueFrom(
      this.http.patch<ApiLesson>(`${API}/courses/${courseId}/lessons/${lessonId}`, payload),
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
