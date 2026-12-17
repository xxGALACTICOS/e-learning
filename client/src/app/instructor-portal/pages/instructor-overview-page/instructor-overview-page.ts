import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { InstructorCourseStore } from '../../../courses/api/instructor-course.store';
import { InstructorDashboard } from '../../components/dashboard-panel/dashboard-panel';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [InstructorDashboard],
  templateUrl: './instructor-overview-page.html',
})
export class InstructorOverviewPage implements OnInit {
  private readonly router = inject(Router);
  private readonly portal = inject(InstructorPortalService);
  private readonly courseStore = inject(InstructorCourseStore);
  readonly instructor = this.portal.instructor;

  ngOnInit(): void {
    this.courseStore.loadCourses();
    this.portal.loadHomeworkSubmissions();
    this.portal.loadStudentProgress();
  }

  openAssessments(): void {
    void this.router.navigate(['/instructor-portal', 'assessments']);
  }
}
