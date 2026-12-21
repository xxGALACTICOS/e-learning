import { Component, Input, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowRightStartOnRectangleMicro,
  heroBookOpenMicro,
  heroClipboardDocumentCheckMicro,
  heroCog6ToothMicro,
  heroHomeMicro,
  heroUsersMicro,
} from '@ng-icons/heroicons/micro';
import { AuthService } from '../../../auth/services/auth.service';
import { InstructorTab, InstructorTabItem } from '../../models/instructor-portal.model';

@Component({
  imports: [NgIcon, RouterLink, RouterLinkActive],
  viewProviders: [
    provideIcons({
      heroArrowRightStartOnRectangleMicro,
      heroBookOpenMicro,
      heroClipboardDocumentCheckMicro,
      heroCog6ToothMicro,
      heroHomeMicro,
      heroUsersMicro,
    }),
  ],
  selector: 'app-portal-sidebar',
  templateUrl: './portal-sidebar.html',
})
export class PortalSidebar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  @Input({ required: true }) tabs!: InstructorTabItem[];
  @Input() pendingCount = 0;

  routeFor(tab: InstructorTab): string[] {
    if (tab === 'overview') return ['/instructor-portal'];
    return ['/instructor-portal', tab === 'courses' ? 'courses' : tab];
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/');
  }
}
