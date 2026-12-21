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
      this.error = 'يرجى اختيار كورس وإدخال عدد بطاقات بين 1 و1000.';
      return;
    }
    this.saving = true;
    try {
      await this.service.generateAccessCodes(courseId, count);
      this.page.set(0);
      this.message = `تم إنشاء ${count} كود اشتراك بنجاح.`;
    } catch (error) {
      const value = error as { error?: { detail?: string; message?: string }; message?: string };
      this.error = value?.error?.detail ?? value?.error?.message ?? value?.message ?? 'تعذر إنشاء أكواد الاشتراك.';
    } finally { this.saving = false; }
  }

  used(batch: AdminCodeBatch) { return batch.codes.filter(code => code.used).length; }
  view(batch: AdminCodeBatch) { this.selected.set(batch); this.showDetails = true; }

  exportCsv(batch: AdminCodeBatch) {
    const rows = [['الرقم التسلسلي', 'كود الاشتراك', 'الكورس'], ...batch.codes.map(code =>
      [String(code.id), code.code, this.service.getCourseById(batch.courseId)?.name ?? '']
    )];
    const csv = rows.map(row => row.map(value => '"' + (/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'batch-' + batch.batchId + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  print(batch: AdminCodeBatch) {
    const win = window.open('', '_blank');
    if (!win) { this.error = 'يرجى السماح بالنوافذ المنبثقة لطباعة البطاقات.'; return; }
    const doc = win.document;
    doc.documentElement.lang = 'ar';
    doc.documentElement.dir = 'rtl';
    doc.title = 'بطاقات أكواد الاشتراك';
    const style = doc.createElement('style');
    style.textContent = 'body{font:14px Arial,Tahoma,sans-serif;direction:rtl;text-align:right}.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.card{border:1px dashed #555;padding:20px;break-inside:avoid}.brand{font-weight:bold;font-size:16px;direction:ltr;display:inline-block}.code{font-family:monospace;font-weight:bold;font-size:16px;direction:ltr;display:inline-block}';
    doc.head.append(style);
    const grid = doc.createElement('div');
    grid.className = 'cards';
    const courseName = this.service.getCourseById(batch.courseId)?.name ?? '';
    for (const code of batch.codes) {
      const card = doc.createElement('div');
      card.className = 'card';

      const brandLine = doc.createElement('p');
      const brandSpan = doc.createElement('span');
      brandSpan.className = 'brand';
      brandSpan.dir = 'ltr';
      brandSpan.textContent = 'corex64';
      brandLine.append(brandSpan);
      card.append(brandLine);

      const courseLine = doc.createElement('p');
      courseLine.textContent = courseName;
      card.append(courseLine);

      const validLine = doc.createElement('p');
      validLine.textContent = 'صالح لتفعيل الاشتراك في الكورس';
      card.append(validLine);

      const serialLine = doc.createElement('p');
      serialLine.textContent = 'الرقم التسلسلي: ' + code.id;
      card.append(serialLine);

      const codeLine = doc.createElement('p');
      codeLine.append('كود الاشتراك: ');
      const codeSpan = doc.createElement('span');
      codeSpan.className = 'code';
      codeSpan.dir = 'ltr';
      codeSpan.textContent = code.code;
      codeLine.append(codeSpan);
      card.append(codeLine);

      grid.append(card);
    }
    doc.body.append(grid);
    win.focus();
    win.print();
  }
}
