import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StudentLearningService } from '../../api/student-learning.service';

@Component({
  selector: 'app-enroll-dialog',
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-[100] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm" (click)="close()">
      <section role="dialog" aria-modal="true" aria-labelledby="enroll-title" class="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-2xl sm:p-9" (click)="$event.stopPropagation()">
        <div class="flex items-start justify-between gap-4">
          <div><p class="text-xs font-extrabold text-blue-600">كورس واحد. وصول كامل.</p><h2 id="enroll-title" class="mt-2 text-2xl font-black text-[#14213d]">تفعيل كود الاشتراك</h2></div>
          <button type="button" aria-label="إغلاق" class="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200" (click)="close()">✕</button>
        </div>
        <p class="mt-4 text-sm leading-6 text-slate-500">أدخل كود الاشتراك الخاص بكورس <strong class="text-slate-800">{{ courseName }}</strong>. كود واحد يفتح لك جميع الأقسام والدروس في هذا الكورس.</p>
        <form (ngSubmit)="submit()" novalidate>
          <label for="enrollment-code" class="mt-7 block text-sm font-bold text-slate-700">كود الاشتراك</label>
          <input id="enrollment-code" name="code" dir="ltr" [(ngModel)]="code" [disabled]="submitting()" autocomplete="off" placeholder="أدخل كود الاشتراك" class="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50" />
          @if (error()) { <p role="alert" class="mt-3 text-sm font-semibold text-rose-600">{{ error() }}</p> }
          <button type="submit" [disabled]="!code.trim() || submitting()" class="mt-6 w-full rounded-full bg-blue-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{{ submitting() ? 'جارٍ التحقق من الكود…' : 'تفعيل كود الاشتراك' }}</button>
          <button type="button" class="mt-3 w-full py-2 text-sm font-bold text-slate-500 hover:text-slate-800" (click)="close()">ربما لاحقًا</button>
        </form>
      </section>
    </div>
  `,
})
export class EnrollDialog {
  private readonly learning = inject(StudentLearningService);
  @Input({ required: true }) courseId = '';
  @Input({ required: true }) courseName = '';
  @Output() closed = new EventEmitter<void>();
  @Output() enrolled = new EventEmitter<void>();
  code = '';
  readonly submitting = signal(false);
  readonly error = signal('');

  close(): void { if (!this.submitting()) this.closed.emit(); }

  submit(): void {
    const code = this.code.trim();
    if (!code || this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    this.learning.redeem(this.courseId, code).subscribe({
      next: () => {
        this.submitting.set(false);
        this.code = '';
        this.enrolled.emit();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.error.set(this.resolveError(err));
      },
    });
  }

  private resolveError(err: unknown): string {
    const httpError = err as HttpErrorResponse & {
      error?: { detail?: string; message?: string };
    };
    const backendMessage = httpError?.error?.detail ?? httpError?.error?.message;
    if (backendMessage && backendMessage.trim()) {
      return backendMessage;
    }
    switch (httpError?.status) {
      case 404:
        return 'كود الاشتراك غير صحيح. تأكّد من الكود وحاول مرة أخرى.';
      case 400:
        return 'هذا الكود غير صالح، أو منتهي الصلاحية، أو يخص كورسًا آخر.';
      case 409:
        return 'تم استخدام هذا الكود من قبل، أو أنك مشترك بالفعل في هذا الكورس.';
      case 401:
      case 403:
        return 'سجّل الدخول بحساب طالب لتفعيل كود الاشتراك.';
      default:
        return 'تعذّر استخدام هذا الكود. تأكّد منه وحاول مرة أخرى.';
    }
  }
}
