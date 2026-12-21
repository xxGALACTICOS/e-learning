import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroAcademicCapMicro,
  heroArrowLeftMicro,
  heroBookOpenMicro,
  heroClipboardDocumentCheckMicro,
  heroUsersMicro,
} from '@ng-icons/heroicons/micro';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-instructor-dashboard',
  imports: [CommonModule, NgIcon],
  viewProviders: [
    provideIcons({
      heroAcademicCapMicro,
      heroArrowLeftMicro,
      heroBookOpenMicro,
      heroClipboardDocumentCheckMicro,
      heroUsersMicro,
    }),
  ],
  templateUrl: './dashboard-panel.html',
})
export class InstructorDashboard {
  private readonly portal = inject(InstructorPortalService);

  @Input({ required: true }) name!: string;
  @Output() readonly reviewAssessments = new EventEmitter<void>();

  readonly grades = this.portal.grades;
  readonly courses = this.portal.courses;
  readonly courseCount = computed(() => this.courses().length);
  readonly lectureCount = this.portal.totalLectureCount;
  readonly studentCount = this.portal.totalEnrolledStudents;
  readonly pendingCount = this.portal.pendingHomeworkCount;
  readonly publishedAssessmentCount = this.portal.publishedAssessmentsCount;
  readonly submissions = this.portal.homeworkSubmissions;
  readonly recentSubmissions = computed(() => this.submissions().slice(0, 3));
  readonly draftCourses = computed(
    () => this.courses().filter((course) => course.status === 'Draft').length,
  );
  readonly activeTrackCount = computed(
    () => this.grades().filter((grade) => grade.courseCount > 0).length,
  );
  readonly publishedCourseCount = computed(
    () => this.courses().filter((course) => (course.status ?? 'Published') === 'Published').length,
  );

  assessmentTitle(submission: { assessmentId: string; lessonTitle?: string }): string {
    return (
      submission.lessonTitle ??
      this.portal.assessments().find((assessment) => assessment.id === submission.assessmentId)
        ?.title ??
      'واجب'
    );
  }

  submissionStatusLabel(status: string): string {
    return status === 'Pending' ? 'تم التسليم' : 'تم التقييم';
  }

  courseTitle(courseId: string): string {
    return this.courses().find((course) => course.id === courseId)?.title ?? 'كورس';
  }
}
