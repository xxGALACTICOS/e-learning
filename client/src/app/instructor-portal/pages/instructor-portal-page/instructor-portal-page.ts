import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PortalHeader } from '../../components/portal-header/portal-header';
import { PortalSidebar } from '../../components/portal-sidebar/portal-sidebar';
import { InstructorTabItem } from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  imports: [PortalHeader, PortalSidebar, RouterOutlet],
  selector: 'app-instructor-portal-page',
  templateUrl: './instructor-portal-page.html',
})
export class InstructorPortalPage {
  private readonly portalService = inject(InstructorPortalService);
  private readonly auth = inject(AuthService);

  readonly tabs: InstructorTabItem[] = [
    { id: 'courses', label: 'الكورسات', icon: 'heroBookOpenMicro' },
    { id: 'assessments', label: 'الواجبات والتقييمات', icon: 'heroClipboardDocumentCheckMicro' },
    { id: 'progress', label: 'تقدم الطلاب', icon: 'heroUsersMicro' },
    { id: 'settings', label: 'الإعدادات', icon: 'heroCog6ToothMicro' },
  ];

  readonly instructor = computed(() => ({ name: [this.auth.user()?.firstName, this.auth.user()?.lastName].filter(Boolean).join(' ') || 'معلم' }));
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
