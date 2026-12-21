import { Component, Input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroTrophyMicro } from '@ng-icons/heroicons/micro';
import { GradeRow } from '../../models/profile.model';

@Component({
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroTrophyMicro })],
  selector: 'app-grades-panel',
  styleUrl: './grades-panel.css',
  templateUrl: './grades-panel.html',
})
export class GradesPanel {
  @Input({ required: true }) rows!: GradeRow[];
  @Input({ required: true }) averageGrade: number | null = null;

  gradeLetter(percent: number): string {
    if (percent >= 90) return 'ممتاز';
    if (percent >= 80) return 'جيد جدًا';
    if (percent >= 70) return 'جيد';
    if (percent >= 60) return 'مقبول';

    return 'ضعيف';
  }
}
