import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroCheckCircleMicro,
  heroClipboardDocumentCheckMicro,
  heroClockMicro,
  heroPlusMicro,
  heroQuestionMarkCircleMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import {
  AssessmentStatus,
  AssessmentType,
  InstructorAssessment,
  StudentSubmission,
} from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-assessments-panel',
  imports: [ReactiveFormsModule, NgIcon],
  viewProviders: [
    provideIcons({
      heroCheckCircleMicro,
      heroClipboardDocumentCheckMicro,
      heroClockMicro,
      heroPlusMicro,
      heroQuestionMarkCircleMicro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './assessments-panel.html',
})
export class AssessmentsPanel {
  private readonly portalService = inject(InstructorPortalService);

  readonly courses = this.portalService.courses;
  readonly assessments = this.portalService.assessments;
  readonly submissions = this.portalService.submissions;
  readonly pendingCount = this.portalService.pendingSubmissionsCount;
  readonly publishedCount = this.portalService.publishedAssessmentsCount;
  readonly averageGradedScore = this.portalService.averageGradedScore;

  readonly showAssessmentForm = signal(false);
  readonly expandedAssessmentId = signal<string | null>(null);
  readonly selectedCourseFilter = signal<string>('all');
  readonly submissionStatusFilter = signal<'all' | 'Pending' | 'Graded'>('all');
  readonly gradingSubmissionId = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);

  readonly filteredAssessments = computed(() => {
    const courseFilter = this.selectedCourseFilter();
    const list = this.assessments();
    return courseFilter === 'all' ? list : list.filter((item) => item.courseId === courseFilter);
  });

  readonly filteredSubmissions = computed(() => {
    const courseFilter = this.selectedCourseFilter();
    const statusFilter = this.submissionStatusFilter();

    return this.submissions().filter((item) => {
      const matchesCourse = courseFilter === 'all' || item.courseId === courseFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesCourse && matchesStatus;
    });
  });

  readonly assessmentForm = new FormGroup({
    courseId: new FormControl(this.courses()[0]?.id ?? '1', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    type: new FormControl<AssessmentType>('Quiz', { nonNullable: true }),
    dueDate: new FormControl('Dec 30, 2026', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    durationMinutes: new FormControl(30, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(5)],
    }),
    maxScore: new FormControl(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    status: new FormControl<AssessmentStatus>('Published', { nonNullable: true }),
  });

  readonly questionForm = new FormGroup({
    prompt: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    points: new FormControl(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    optionA: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    optionB: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    optionC: new FormControl('', { nonNullable: true }),
    optionD: new FormControl('', { nonNullable: true }),
    correctOptionIndex: new FormControl(0, { nonNullable: true }),
  });

  readonly gradeForm = new FormGroup({
    score: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    feedback: new FormControl('', { nonNullable: true }),
  });

  openCreateAssessment(): void {
    this.assessmentForm.reset({
      courseId: this.courses()[0]?.id ?? '',
      title: '',
      type: 'Quiz',
      dueDate: 'Dec 30, 2026',
      durationMinutes: 30,
      maxScore: 20,
      status: 'Published',
    });
    this.showAssessmentForm.set(true);
  }

  submitAssessment(): void {
    if (this.assessmentForm.invalid) {
      this.assessmentForm.markAllAsTouched();
      return;
    }

    const created = this.portalService.createAssessment(this.assessmentForm.getRawValue());
    if (created) {
      this.showAssessmentForm.set(false);
      this.expandedAssessmentId.set(created.id);
      this.statusMessage.set(`Created "${created.title}" (${created.status}). Add questions below.`);
    }
  }

  toggleQuestions(assessmentId: string): void {
    this.expandedAssessmentId.update((current) => (current === assessmentId ? null : assessmentId));
    this.questionForm.reset({
      prompt: '',
      points: 10,
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctOptionIndex: 0,
    });
  }

  submitQuestion(assessmentId: string): void {
    if (this.questionForm.invalid) {
      this.questionForm.markAllAsTouched();
      return;
    }

    const raw = this.questionForm.getRawValue();
    const added = this.portalService.addQuestion(assessmentId, {
      prompt: raw.prompt,
      points: raw.points,
      options: [raw.optionA, raw.optionB, raw.optionC, raw.optionD],
      correctOptionIndex: raw.correctOptionIndex,
    });

    if (added) {
      this.questionForm.reset({
        prompt: '',
        points: 10,
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOptionIndex: 0,
      });
      this.statusMessage.set('Added question to assessment.');
    }
  }

  setStatus(assessment: InstructorAssessment, status: AssessmentStatus): void {
    this.portalService.setAssessmentStatus(assessment.id, status);
    this.statusMessage.set(`"${assessment.title}" is now ${status}.`);
  }

  startGrading(submission: StudentSubmission): void {
    this.gradingSubmissionId.set(submission.id);
    this.gradeForm.reset({
      score: submission.score ?? Math.round(submission.maxScore * 0.8),
      feedback: submission.feedback,
    });
  }

  submitGrade(submission: StudentSubmission): void {
    if (this.gradeForm.invalid) {
      this.gradeForm.markAllAsTouched();
      return;
    }

    const { score, feedback } = this.gradeForm.getRawValue();
    const bounded = Math.min(submission.maxScore, Math.max(0, score));

    if (this.portalService.gradeSubmission(submission.id, bounded, feedback)) {
      this.gradingSubmissionId.set(null);
      this.statusMessage.set(
        `Saved grade (${bounded}/${submission.maxScore}) for ${submission.studentName}.`,
      );
    }
  }

  assessmentTitle(assessmentId: string): string {
    return (
      this.assessments().find((item) => item.id === assessmentId)?.title ?? 'Course assessment'
    );
  }

  courseTitle(courseId: string): string {
    return this.courses().find((item) => item.id === courseId)?.title ?? 'Course';
  }

  statusBadgeClass(status: AssessmentStatus): string {
    switch (status) {
      case 'Published':
        return 'bg-emerald-50 text-emerald-600';
      case 'Closed':
        return 'bg-amber-50 text-amber-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  }
}
