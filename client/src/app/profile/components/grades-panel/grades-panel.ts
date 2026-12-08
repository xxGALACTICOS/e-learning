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
  @Input({ required: true }) averageGrade!: number;

  gradeLetter(percent: number): string {
    if (percent >= 90) return 'A';
    if (percent >= 80) return 'B';
    if (percent >= 70) return 'C';
    if (percent >= 60) return 'D';

    return 'F';
  }
}
