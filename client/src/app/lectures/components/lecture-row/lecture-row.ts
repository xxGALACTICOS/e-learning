import { Component, Input, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroPlayCircleMicro,
  heroQuestionMarkCircleMicro,
  heroShoppingBagMicro,
} from '@ng-icons/heroicons/micro';
import { TagModule } from 'primeng/tag';
import { Lecture } from '../../models/lecture.model';
import { AccessCodeDialog } from '../access-code-dialog/access-code-dialog';

@Component({
  selector: 'app-lecture-row',
  imports: [NgIcon, RouterLink, TagModule, AccessCodeDialog],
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

  private readonly router = inject(Router);

  readonly expanded = signal(false);
  readonly showCodeDialog = signal(false);

  get actionLabel(): string {
    if (this.isPurchased) return 'View';

    return this.lecture.price ? 'Buy Now' : 'Enroll';
  }

  toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }

  onAction(): void {
    if (this.isPurchased || !this.lecture.price) {
      void this.openLecture();
      return;
    }

    this.showCodeDialog.set(true);
  }

  onCodeAccepted(): void {
    this.showCodeDialog.set(false);
    void this.openLecture();
  }

  private openLecture(): Promise<boolean> {
    return this.router.navigate(['/course', this.courseId, 'lecture', this.lecture.id]);
  }
}
