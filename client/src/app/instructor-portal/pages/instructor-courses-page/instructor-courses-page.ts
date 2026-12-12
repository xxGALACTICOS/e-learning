import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { CoursesPanel } from '../../components/courses-panel/courses-panel';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [CoursesPanel, RouterLink],
  templateUrl: './instructor-courses-page.html',
})
export class InstructorCoursesPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly portalService = inject(InstructorPortalService);

  readonly gradeId = toSignal(this.route.paramMap.pipe(map((params) => params.get('gradeId'))), {
    initialValue: this.route.snapshot.paramMap.get('gradeId'),
  });

  readonly selectedGrade = computed(() => {
    const id = this.gradeId();
    return id ? (this.portalService.getGradeById(id) ?? null) : null;
  });

  viewAllCourses(): void {
    void this.router.navigate(['/instructor-portal', 'courses']);
  }
}
