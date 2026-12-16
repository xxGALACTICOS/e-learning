import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PortalHeader } from '../../components/portal-header/portal-header';
import { PortalSidebar } from '../../components/portal-sidebar/portal-sidebar';
import { InstructorTabItem } from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [PortalHeader, PortalSidebar, RouterOutlet],
  selector: 'app-instructor-portal-page',
  templateUrl: './instructor-portal-page.html',
})
export class InstructorPortalPage {
  private readonly portalService = inject(InstructorPortalService);

  constructor() {
    void this.portalService.loadInstructorCourses();
    void this.portalService.loadTeacherProfile();
    void this.portalService.loadGrades();
    void this.portalService.loadAllMaterials();
    void this.portalService.loadSubmissions();
    void this.portalService.loadProgress();
  }

  readonly tabs: InstructorTabItem[] = [
    { id: 'overview', label: 'Overview', icon: 'heroHomeMicro' },
    { id: 'courses', label: 'Courses', icon: 'heroBookOpenMicro' },
    { id: 'assessments', label: 'Assessments', icon: 'heroClipboardDocumentCheckMicro' },
    { id: 'progress', label: 'Students', icon: 'heroUsersMicro' },
    { id: 'settings', label: 'Settings', icon: 'heroCog6ToothMicro' },
  ];

  readonly instructor = this.portalService.instructor;
  readonly courseCount = computed(() => this.portalService.courses().length);
  readonly pendingSubmissions = this.portalService.pendingHomeworkCount;

  readonly initials = computed(() => {
    const parts = this.instructor()
      .name.replace(/^Dr\.\s+/i, '')
      .split(/\s+/);
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  });
}
