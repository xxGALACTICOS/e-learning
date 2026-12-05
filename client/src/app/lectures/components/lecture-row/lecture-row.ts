import { Component, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlayCircleMicro, heroQuestionMarkCircleMicro, heroShoppingBagMicro } from '@ng-icons/heroicons/micro';
import { TagModule } from 'primeng/tag';
import { Lecture } from '../../models/lecture.model';

@Component({
  selector: 'app-lecture-row',
  imports: [NgIcon, RouterLink, TagModule],
  viewProviders: [
    provideIcons({
      heroPlayCircleMicro,
      heroQuestionMarkCircleMicro,
      heroShoppingBagMicro,
    }),
  ],
  templateUrl: './lecture-row.html',
  styleUrl: './lecture-row.css',
})
export class LectureRow {
  @Input({ required: true }) lecture!: Lecture;
  @Input({ required: true }) courseId!: string;
  @Input() isPurchased = false;
  @Input() alt = false;

  readonly expanded = signal(false);

  toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }
}
