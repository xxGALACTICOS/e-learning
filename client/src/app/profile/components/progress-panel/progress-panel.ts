import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroArrowRightMicro } from '@ng-icons/heroicons/micro';
import { CourseProgress, StudentAnalyticsSummary } from '../../models/profile.model';

@Component({
  imports: [NgIcon, RouterLink],
  viewProviders: [provideIcons({ heroArrowRightMicro })],
  selector: 'app-progress-panel',
  styleUrl: './progress-panel.css',
  templateUrl: './progress-panel.html',
})
export class ProgressPanel {
  @Input({ required: true }) courses!: CourseProgress[];
  @Input({ required: true }) overallProgress!: number;
  @Input() analytics: StudentAnalyticsSummary | null = null;
}
