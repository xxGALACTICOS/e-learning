import { Injectable, signal } from '@angular/core';

export interface E2eUploadIntent {
  presignedUrl: string;
  objectKey: string;
  method: string;
  requiredHeaders: Record<string, string>;
}

export interface E2eLesson {
  id: string;
  name: string;
  description: string;
  type: string;
  sectionName: string;
  position: number;
  materialId: string | null;
  courseId: string;
}

@Injectable({ providedIn: 'root' })
export class E2eTestStateService {
  readonly courseId = signal('');
  readonly lastUpload = signal<E2eUploadIntent | null>(null);
  readonly lastLessonId = signal('');
  readonly lastWatchUrl = signal('');
}
