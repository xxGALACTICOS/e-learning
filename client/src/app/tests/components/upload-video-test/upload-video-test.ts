import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { E2eTestStateService } from '../../e2e-test-state.service';

@Component({
  selector: 'app-upload-video-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload-video-test.html',
  styleUrl: './upload-video-test.css',
})
export class UploadVideoTestComponent {
  private readonly http = inject(HttpClient);
  readonly state = inject(E2eTestStateService);

  courseName = signal('E2E Mock Course');
  lessonName = signal('E2E Lesson');
  lessonDescription = signal('Uploaded from e2e test page');
  sectionName = signal('Section 1');
  position = signal(1);
  selectedFileName = signal('');
  status = signal('Idle');
  error = signal('');
  lastPayload = signal<unknown>(null);

  selectedFile: File | null = null;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
    this.selectedFileName.set(this.selectedFile?.name ?? '');
  }

  createCourse() {
    this.error.set('');
    this.status.set('Creating mock course...');
    this.http.post<any>('/api/v1/e2e/courses/mock', {
      name: this.courseName(),
      description: 'Auto-created for e2e upload/watch test',
      grade: 'SEC_1',
      price: 0,
      coverImage: null,
    }).subscribe({
      next: (res) => {
        this.state.courseId.set(res.id);
        this.status.set(`Course ready: ${res.id}`);
        this.lastPayload.set(res);
      },
      error: (e) => this.fail(e),
    });
  }

  async upload() {
    this.error.set('');
    if (!this.state.courseId()) { this.status.set('Create mock course first.'); return; }
    if (!this.selectedFile) { this.status.set('Select a file first.'); return; }
    const file = this.selectedFile;
    try {
      this.status.set('Requesting presigned upload...');
      const intent = await new Promise<any>((resolve, reject) => {
        this.http.post('/api/v1/e2e/uploads', {
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          courseId: this.state.courseId(),
          type: 'TUTORIAL',
          lessonName: this.lessonName(),
          lessonDescription: this.lessonDescription(),
          sectionName: this.sectionName(),
          position: Number(this.position()),
        }, { headers: { 'Idempotency-Key': `e2e-${Date.now()}-${file.size}` } }).subscribe({ next: resolve, error: reject });
      });
      this.state.lastUpload.set(intent);
      this.lastPayload.set(intent);
      this.status.set('Uploading file to S3...');
      const put = await fetch(intent.presignedUrl, { method: intent.method || 'PUT', headers: intent.requiredHeaders ?? {}, body: file });
      if (!put.ok) throw new Error(`S3 upload failed (${put.status})`);
      this.status.set('Upload done. Confirming (creating material+lesson)...');
      this.http.post<any>('/api/v1/e2e/uploads/confirm', { objectKey: intent.objectKey, sizeBytes: file.size, etag: 'e2e-etag' }).subscribe({
        next: (res) => {
          this.lastPayload.set({ intent, confirm: res });
          if (res.lessonId) this.state.lastLessonId.set(res.lessonId);
          this.status.set(`Confirmed (${res.status}). lessonId=${res.lessonId ?? '-'}`);
        },
        error: (e) => this.fail(e),
      });
    } catch (e: any) {
      this.fail(e);
    }
  }

  private fail(e: any) {
    const msg = e?.error?.detail || e?.error?.message || e?.message || 'Request failed';
    this.error.set(msg);
    this.status.set('Error');
    this.lastPayload.set(e?.error ?? e);
  }
}
