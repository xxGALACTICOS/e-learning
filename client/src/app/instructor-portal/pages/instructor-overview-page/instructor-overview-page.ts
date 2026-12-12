import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { InstructorDashboard } from '../../components/dashboard-panel/dashboard-panel';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [InstructorDashboard],
  templateUrl: './instructor-overview-page.html',
})
export class InstructorOverviewPage {
  private readonly router = inject(Router);
  readonly instructor = inject(InstructorPortalService).instructor;

  openAssessments(): void {
    void this.router.navigate(['/instructor-portal', 'assessments']);
  }
}
