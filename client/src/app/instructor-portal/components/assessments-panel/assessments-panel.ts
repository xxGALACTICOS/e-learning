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
  readonly pendingCount = this.portalService.pendingHomeworkCount;
  readonly gradedCount = computed(
    () => this.submissions().filter((item) => item.status === 'Graded').length,
  );
  readonly averageGrade = computed(() => {
    const graded = this.submissions().filter(
      (item) => item.status === 'Graded' && item.score !== null && item.maxScore > 0,
    );
    if (!graded.length) return 0;

    const totalPercent = graded.reduce(
      (sum, item) => sum + Math.round(((item.score ?? 0) / item.maxScore) * 100),
      0,
    );
    return Math.round(totalPercent / graded.length);
  });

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

  startGrading(submission: StudentSubmission): void {
    this.gradingSubmissionId.set(submission.id);
    this.gradeForm.reset({
      score: submission.score ?? Math.round(submission.maxScore * 0.8),
      feedback: submission.feedback,
    });
  }

  cancelGrading(): void {
    this.gradingSubmissionId.set(null);
  }

  readonly savingGrade = signal(false);

  async submitGrade(submission: StudentSubmission): Promise<void> {
    if (this.gradeForm.invalid || this.savingGrade()) {
      this.gradeForm.markAllAsTouched();
      return;
    }

    const { score, feedback } = this.gradeForm.getRawValue();
    const bounded = Math.min(submission.maxScore, Math.max(0, Math.round(score)));
    this.savingGrade.set(true);
    this.statusMessage.set(null);
    try {
      if (await this.portalService.gradeSubmission(submission.id, bounded, feedback)) {
        this.gradingSubmissionId.set(null);
        this.statusMessage.set(
          `Saved grade (${bounded}/${submission.maxScore}) for ${submission.studentName}.`,
        );
      } else {
        this.statusMessage.set('Could not save the grade. Please try again.');
      }
    } finally {
      this.savingGrade.set(false);
    }
  }

  courseTitle(courseId: string): string {
    return (
      this.submissions().find((item) => item.courseId === courseId)?.courseTitle ??
      this.courses().find((item) => item.id === courseId)?.title ??
      'Course'
    );
  }

  homeworkTitle(submission: StudentSubmission): string {
    return submission.lessonTitle ?? submission.answerSummary;
  }

  fileMeta(submission: StudentSubmission): string {
    return [submission.fileName, submission.fileSize].filter(Boolean).join(' · ');
  }
}
