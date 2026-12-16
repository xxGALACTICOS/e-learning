import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { AdminCodeBatch } from '../../models/admin-code-batch.model';
import { AdminAccessCode } from '../../models/admin-access-code.model';
import {
  AdminApiService,
  ApiAccessCode,
  ApiAccessCodeBatch,
} from '../../services/admin-api.service';
import { CourseService } from '../../../courses/services/course.service';
import { InstructorPortalService } from '../../../instructor-portal/services/instructor-portal.service';

function mapApiCode(code: ApiAccessCode): AdminAccessCode {
  return {
    id: code.id,
    code: code.code,
    courseId: code.courseId,
    batchId: code.batchId ?? '',
    usedLectureId: null,
    usedBy: code.usedBy ?? null,
    createdAt: code.createdAt,
    usedAt: code.usedAt,
    used: code.used,
  };
}

function mapApiBatch(batch: ApiAccessCodeBatch): {
  batch: AdminCodeBatch;
  codes: AdminAccessCode[];
} {
  return {
    batch: {
      id: batch.batchId,
      courseId: batch.courseId,
      createdAt: batch.createdAt,
    },
    codes: batch.codes.map(mapApiCode),
  };
}

function accessCodeErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const payload = (error as { error?: unknown }).error;
    if (typeof payload === 'string' && payload.trim()) return payload.trim();
    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>;
      for (const key of ['message', 'detail', 'error']) {
        const value = record[key];
        if (typeof value === 'string' && value.trim()) return value.trim();
      }
    }
    const status = (error as { status?: number }).status;
    if (status === 403) return 'Only admins can manage access codes.';
    if (status === 404) return 'Course not found.';
    if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
}

@Component({
  selector: 'app-admin-access-codes',
  imports: [ReactiveFormsModule, DatePipe, DialogModule],
  templateUrl: './access-codes.html',
})
export class AccessCodes implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly courseService = inject(CourseService);
  private readonly portal = inject(InstructorPortalService);
  private readonly fb = inject(FormBuilder);

  readonly page = signal(0);
  readonly selected = signal<AdminCodeBatch | null>(null);
  readonly loading = signal(false);
  readonly generating = signal(false);
  readonly allBatches = signal<AdminCodeBatch[]>([]);
  readonly codesList = signal<AdminAccessCode[]>([]);
  readonly error = signal<string | null>(null);
  readonly message = signal('');
  showDetails = false;

  readonly courseOptions = computed(() => this.courseService.courses());
  readonly batches = computed(() =>
    this.allBatches().slice(this.page() * 5, this.page() * 5 + 5),
  );
  readonly selectedCodes = computed(() =>
    this.codesList().filter((code) => code.batchId === this.selected()?.id),
  );

  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    count: [100, [Validators.required, Validators.min(1), Validators.max(1000)]],
  });

  ngOnInit(): void {
    void this.loadInitial();
  }

  private async loadInitial(): Promise<void> {
    this.loading.set(true);
    try {
      await this.portal.loadAllCourses();
      if (this.portal.coursesError()) {
        this.error.set(this.portal.coursesError());
        return;
      }
      await this.loadAllBatches();
    } finally {
      this.loading.set(false);
    }
  }

  private async loadAllBatches(): Promise<void> {
    const courses = this.courseService.courses();
    if (!courses.length) {
      this.allBatches.set([]);
      this.codesList.set([]);
      return;
    }
    try {
      const results = await Promise.all(
        courses.map((course) => this.adminApi.listAccessCodeBatches(course.id)),
      );
      const mapped = results.flat().map(mapApiBatch);
      this.allBatches.set(mapped.map((entry) => entry.batch));
      this.codesList.set(mapped.flatMap((entry) => entry.codes));
    } catch (error) {
      this.error.set(
        accessCodeErrorMessage(error, 'Could not load access-code batches from the server.'),
      );
    }
  }

  async generate(): Promise<void> {
    this.error.set(null);
    this.message.set('');
    const { courseId, count } = this.form.getRawValue();
    if (
      this.form.invalid ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 1000 ||
      !this.courseService.getCourseById(courseId)
    ) {
      this.error.set('Select a course and enter 1 to 1000 cards.');
      return;
    }
    if (this.generating()) return;
    this.generating.set(true);
    try {
      const created = await this.adminApi.generateAccessCodes(courseId, count);
      const mapped = mapApiBatch(created);
      this.allBatches.update((list) => [
        mapped.batch,
        ...list.filter((batch) => batch.id !== mapped.batch.id),
      ]);
      this.codesList.update((list) => [
        ...mapped.codes,
        ...list.filter((code) => code.batchId !== mapped.batch.id),
      ]);
      this.page.set(0);
      this.message.set(`${count} cards generated successfully.`);
    } catch (error) {
      this.error.set(accessCodeErrorMessage(error, 'Could not generate access codes.'));
    } finally {
      this.generating.set(false);
    }
  }

  courseName(courseId: string): string {
    return this.courseService.getCourseById(courseId)?.title ?? courseId;
  }

  codes(batch: AdminCodeBatch): AdminAccessCode[] {
    return this.codesList().filter((code) => code.batchId === batch.id);
  }

  used(batch: AdminCodeBatch): number {
    return this.codes(batch).filter((code) => code.used || code.usedBy !== null).length;
  }

  isUsed(code: AdminAccessCode): boolean {
    return !!code.used || code.usedBy !== null;
  }

  view(batch: AdminCodeBatch) {
    this.selected.set(batch);
    this.showDetails = true;
  }

  exportCsv(batch: AdminCodeBatch) {
    const rows = [
      ['Serial', 'Access Code', 'Course'],
      ...this.codes(batch).map((code) => [
        String(code.id),
        code.code,
        this.courseName(batch.courseId),
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map(
            (value) =>
              '"' + (/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"',
          )
          .join(','),
      )
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'batch-' + batch.id + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  print(batch: AdminCodeBatch) {
    const win = window.open('', '_blank');
    if (!win) {
      this.error.set('Allow popups to print cards.');
      return;
    }
    const doc = win.document;
    doc.title = 'Course access cards';
    const style = doc.createElement('style');
    style.textContent =
      'body{font:14px Arial}.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.card{border:1px dashed #555;padding:20px;break-inside:avoid}strong{font-size:18px}';
    doc.head.append(style);
    const grid = doc.createElement('div');
    grid.className = 'cards';
    for (const code of this.codes(batch)) {
      const card = doc.createElement('div');
      card.className = 'card';
      for (const value of [
        'Edumate',
        this.courseName(batch.courseId),
        'Valid for one lecture',
        'Serial: ' + code.id,
        'Access code: ' + code.code,
      ]) {
        const line = doc.createElement('p');
        line.textContent = value;
        card.append(line);
      }
      grid.append(card);
    }
    doc.body.append(grid);
    win.focus();
    win.print();
  }
}
