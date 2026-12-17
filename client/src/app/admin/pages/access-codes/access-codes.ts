import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { AdminCodeBatch, AdminService } from '../../services/admin.service';

@Component({
  selector: 'app-admin-access-codes',
  imports: [ReactiveFormsModule, DatePipe, DialogModule],
  templateUrl: './access-codes.html',
})
export class AccessCodes {
  readonly service = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  readonly page = signal(0);
  readonly selected = signal<AdminCodeBatch | null>(null);
  readonly batches = computed(() => this.service.batches().slice(this.page() * 5, this.page() * 5 + 5));
  readonly selectedCodes = computed(() => this.selected()?.codes ?? []);
  showDetails = false;
  saving = false;
  error = '';
  message = '';
  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    count: [100, [Validators.required, Validators.min(1), Validators.max(1000)]],
  });

  async generate() {
    this.error = '';
    this.message = '';
    const { courseId, count } = this.form.getRawValue();
    if (this.form.invalid || !Number.isInteger(count) || !this.service.getCourseById(courseId)) {
      this.error = 'Select a course and enter 1 to 1000 cards.';
      return;
    }
    this.saving = true;
    try {
      await this.service.generateAccessCodes(courseId, count);
      this.page.set(0);
      this.message = count + ' cards generated successfully.';
    } catch (error) {
      const value = error as { error?: { message?: string }; message?: string };
      this.error = value?.error?.message ?? value?.message ?? 'Could not generate access codes.';
    } finally { this.saving = false; }
  }

  used(batch: AdminCodeBatch) { return batch.codes.filter(code => code.used).length; }
  view(batch: AdminCodeBatch) { this.selected.set(batch); this.showDetails = true; }

  exportCsv(batch: AdminCodeBatch) {
    const rows = [['Serial', 'Access Code', 'Course'], ...batch.codes.map(code =>
      [String(code.id), code.code, this.service.getCourseById(batch.courseId)?.name ?? '']
    )];
    const csv = rows.map(row => row.map(value => '"' + (/^[=+@\\-\\t\\r]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"').join(',')).join('\\r\\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'batch-' + batch.batchId + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  print(batch: AdminCodeBatch) {
    const win = window.open('', '_blank');
    if (!win) { this.error = 'Allow popups to print cards.'; return; }
    const doc = win.document;
    doc.title = 'Course access cards';
    const style = doc.createElement('style');
    style.textContent = 'body{font:14px Arial}.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.card{border:1px dashed #555;padding:20px;break-inside:avoid}strong{font-size:18px}';
    doc.head.append(style);
    const grid = doc.createElement('div');
    grid.className = 'cards';
    for (const code of batch.codes) {
      const card = doc.createElement('div');
      card.className = 'card';
      for (const value of ['Edumate', this.service.getCourseById(batch.courseId)?.name ?? '', 'Valid for one lecture', 'Serial: ' + code.id, 'Access code: ' + code.code]) {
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
