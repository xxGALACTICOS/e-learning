import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroPaperClipMicro,
  heroPencilSquareMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { StudentSubmission } from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-assessments-panel',
  imports: [ReactiveFormsModule, NgIcon],
  viewProviders: [
    provideIcons({
      heroPaperClipMicro,
      heroPencilSquareMicro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './assessments-panel.html',
})
export class AssessmentsPanel {
  private readonly portalService = inject(InstructorPortalService);

  readonly courses = this.portalService.courses;
  readonly submissions = this.portalService.homeworkSubmissions;
  readonly loading = this.portalService.submissionsLoading;
  readonly loadError = this.portalService.submissionsError;
  readonly pendingCount = this.portalService.pendingHomeworkCount;
  readonly gradedCount = computed(
    () => this.submissions().filter((item) => item.status === 'Graded').length,
  );
  readonly averageGrade = this.portalService.averageGradedScore;

  readonly courseOptions = computed(() => {
    const courses = new Map<string, string>();
    for (const submission of this.submissions()) {
      if (!courses.has(submission.courseId)) {
        courses.set(submission.courseId, this.courseTitle(submission.courseId));
      }
    }
    return [...courses.entries()].map(([id, title]) => ({ id, title }));
  });

  readonly selectedCourseFilter = signal<string>('all');
  readonly submissionStatusFilter = signal<'all' | 'Pending' | 'Graded'>('all');
  readonly gradingSubmissionId = signal<string | null>(null);
  readonly savingGrade = signal(false);
  readonly gradeError = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);

  readonly filteredSubmissions = computed(() => {
    const courseFilter = this.selectedCourseFilter();
    const statusFilter = this.submissionStatusFilter();

    return this.submissions().filter((item) => {
      const matchesCourse = courseFilter === 'all' || item.courseId === courseFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesCourse && matchesStatus;
    });
  });

  readonly gradeForm = new FormGroup({
    score: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    feedback: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.portalService.loadHomeworkSubmissions();
  }

  refresh(): void {
    this.portalService.loadHomeworkSubmissions();
  }

  startGrading(submission: StudentSubmission): void {
    this.gradingSubmissionId.set(submission.id);
    this.gradeError.set(null);
    this.gradeForm.reset({
      score: submission.score ?? Math.round(submission.maxScore * 0.8),
      feedback: submission.feedback,
    });
  }

  cancelGrading(): void {
    if (this.savingGrade()) return;
    this.gradingSubmissionId.set(null);
    this.gradeError.set(null);
  }

  submitGrade(submission: StudentSubmission): void {
    if (this.savingGrade()) return;
    if (this.gradeForm.invalid) {
      this.gradeForm.markAllAsTouched();
      return;
    }

    const { score, feedback } = this.gradeForm.getRawValue();
    const bounded = Math.min(submission.maxScore, Math.max(0, Math.round(score)));
    this.savingGrade.set(true);
    this.gradeError.set(null);

    this.portalService
      .gradeSubmission(submission.id, bounded, feedback, submission.maxScore)
      .subscribe({
        next: (saved) => {
          this.savingGrade.set(false);
          this.gradingSubmissionId.set(null);
          this.statusMessage.set(
            `تم حفظ الدرجة (${saved.score}/${saved.maxScore}) للطالب ${saved.studentName}.`,
          );
        },
        error: (err: unknown) => {
          this.savingGrade.set(false);
          const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
          this.gradeError.set(
            httpErr?.error?.detail ?? httpErr?.error?.message ?? 'تعذر حفظ هذه الدرجة.',
          );
        },
      });
  }

  courseTitle(courseId: string): string {
    return (
      this.submissions().find((item) => item.courseId === courseId)?.courseTitle ??
      this.courses().find((item) => item.id === courseId)?.title ??
      'كورس'
    );
  }

  statusFilterLabel(status: string): string {
    if (status === 'Pending') return 'تم التسليم';
    if (status === 'Graded') return 'تم التقييم';
    return 'الكل';
  }

  homeworkTitle(submission: StudentSubmission): string {
    return submission.lessonTitle ?? submission.answerSummary;
  }

  fileMeta(submission: StudentSubmission): string {
    return [submission.fileName, submission.fileSize].filter(Boolean).join(' · ');
  }
}
