import { Injectable, inject, signal } from '@angular/core';
import { ApiHomeworkSubmission } from '../../courses/models/course-api.model';
import { CourseApiService } from '../../courses/services/course-api.service';
import { HomeworkSubmission } from '../models/homework.model';

function formatTimestamp(date = new Date()): string {
  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

function formatApiTimestamp(value: string | null): string {
  if (!value) return formatTimestamp();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

function adaptHomework(item: ApiHomeworkSubmission): HomeworkSubmission {
  return {
    id: item.id,
    lessonId: item.lessonId,
    lessonTitle: item.lessonTitle ?? '',
    lectureTitle: item.lectureTitle ?? '',
    courseId: item.courseId,
    courseTitle: item.courseTitle ?? '',
    studentName: item.studentName ?? '',
    studentYear: item.studentYear ?? '',
    submittedAt: formatApiTimestamp(item.submittedAt),
    fileName: item.fileName ?? '',
    fileSize: item.fileSize ?? '',
    fileUrl: item.fileUrl ?? '',
    maxScore: item.maxScore ?? 20,
    status: item.status,
    score: item.score,
    feedback: item.feedback ?? '',
  };
}

export interface HomeworkRemoteUploadInput {
  lessonId: string;
  lessonTitle: string;
  lectureTitle: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  studentYear: string;
  maxScore: number;
  file: File;
}

@Injectable({
  providedIn: 'root',
})
export class HomeworkService {
  private readonly courseApi = inject(CourseApiService);
  private readonly submissionsState = signal<HomeworkSubmission[]>([]);

  readonly submissions = this.submissionsState.asReadonly();

  findForStudent(lessonId: string, studentName: string): HomeworkSubmission | undefined {
    return this.submissionsState().find(
      (item) => item.lessonId === lessonId && item.studentName === studentName,
    );
  }

  /** Loads the signed-in student's submissions from `GET /api/v1/homework/me`. */
  async loadMySubmissions(): Promise<HomeworkSubmission[]> {
    const items = await this.courseApi.listMyHomework();
    const mapped = items.map(adaptHomework);
    this.submissionsState.set(mapped);
    return mapped;
  }

  /** Loads one lesson submission from `GET /api/v1/lessons/{lessonId}/homework/me`. */
  async loadMySubmission(lessonId: string): Promise<HomeworkSubmission | null> {
    try {
      const item = adaptHomework(await this.courseApi.getMyHomework(lessonId));
      this.submissionsState.update((list) => {
        const exists = list.some((entry) => entry.id === item.id);
        return exists
          ? list.map((entry) => (entry.id === item.id ? item : entry))
          : [item, ...list.filter((entry) => entry.lessonId !== lessonId)];
      });
      return item;
    } catch {
      return null;
    }
  }

  /** Uploads a homework PDF to S3 via a presigned URL and submits it to the backend. */
  async uploadRemote(input: HomeworkRemoteUploadInput): Promise<HomeworkSubmission> {
    const { file } = input;
    const contentType = file.type || 'application/pdf';
    const intent = await this.courseApi.createHomeworkUploadIntent({
      fileName: file.name,
      contentType,
      sizeBytes: file.size,
    });
    await this.courseApi.uploadFileToPresignedUrl(intent, file);
    const submitted = await this.courseApi.submitHomework(input.lessonId, {
      objectKey: intent.objectKey,
      fileName: file.name,
      fileSize: file.size,
      contentType,
      maxScore: input.maxScore,
    });
    const mapped = adaptHomework(submitted);
    this.submissionsState.update((list) => [
      mapped,
      ...list.filter(
        (entry) => entry.id !== mapped.id && entry.lessonId !== mapped.lessonId,
      ),
    ]);
    return mapped;
  }

  /** Deletes the signed-in student's submission for a lesson. */
  async removeRemote(lessonId: string): Promise<boolean> {
    try {
      await this.courseApi.deleteMyHomework(lessonId);
      this.submissionsState.update((list) =>
        list.filter((entry) => entry.lessonId !== lessonId),
      );
      return true;
    } catch {
      return false;
    }
  }
}
