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
          <div><p class="text-xs font-extrabold uppercase tracking-[.2em] text-blue-600">One course. Full access.</p><h2 id="enroll-title" class="mt-2 text-2xl font-black text-[#14213d]">Unlock your learning</h2></div>
          <button type="button" aria-label="Close" class="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200" (click)="close()">✕</button>
        </div>
        <p class="mt-4 text-sm leading-6 text-slate-500">Enter the enrollment code for <strong class="text-slate-800">{{ courseName }}</strong>. One code unlocks every section and lesson in this course.</p>
        <label for="enrollment-code" class="mt-7 block text-sm font-bold text-slate-700">Enrollment code</label>
        <input id="enrollment-code" name="code" [(ngModel)]="code" autocomplete="off" placeholder="Enter your code" class="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        @if (error()) { <p role="alert" class="mt-3 text-sm font-semibold text-rose-600">{{ error() }}</p> }
        <button type="button" [disabled]="!code.trim() || submitting()" (click)="submit()" class="mt-6 w-full rounded-full bg-blue-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{{ submitting() ? 'Checking code…' : 'Enroll in this course' }}</button>
        <button type="button" class="mt-3 w-full py-2 text-sm font-bold text-slate-500 hover:text-slate-800" (click)="close()">Maybe later</button>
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
      next: () => { this.submitting.set(false); this.enrolled.emit(); },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(err?.error?.message ?? 'That code could not be used. Check it and try again.');
      },
    });
  }
}
