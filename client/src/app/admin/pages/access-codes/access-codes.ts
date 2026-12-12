import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { AdminService } from '../../services/admin.service';
import { AdminCodeBatch } from '../../models/admin-code-batch.model';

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
  readonly batches = computed(() => this.service.batches().slice(this.page()*5, this.page()*5+5));
  readonly selectedCodes = computed(() => this.service.codes().filter(c => c.batchId === this.selected()?.id));
  showDetails = false;
  error = '';
  message = '';
  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    count: [100, [Validators.required, Validators.min(1), Validators.max(1000)]],
  });

  generate() {
    this.error = '';
    this.message = '';
    const { courseId, count } = this.form.getRawValue();
    if (this.form.invalid || !Number.isInteger(count) || !this.service.getCourseById(courseId)) {
      this.error = 'Select a course and enter 1 to 1000 cards.';
      return;
    }
    this.service.generateCodes(courseId, count);
    this.page.set(0);
    this.message = count + ' cards generated successfully.';
  }

  codes(batch: AdminCodeBatch) {
    return this.service.codes().filter(c => c.batchId === batch.id);
  }

  used(batch: AdminCodeBatch) {
    return this.codes(batch).filter(c => c.usedBy !== null).length;
  }

  view(batch: AdminCodeBatch) {
    this.selected.set(batch);
    this.showDetails = true;
  }

  exportCsv(batch: AdminCodeBatch) {
    const rows = [['Serial', 'Access Code', 'Course'], ...this.codes(batch).map(c =>
      [String(c.id), c.code, this.service.getCourseById(batch.courseId)?.name ?? '']
    )];
    const csv = rows.map(row => row.map(value => '"' + (/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'batch-' + batch.id + '.csv';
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
    for (const code of this.codes(batch)) {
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

