import { Component, Input, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroBookOpenMicro,
  heroDocumentTextMicro,
  heroInboxArrowDownMicro,
  heroPlayCircleMicro,
  heroQuestionMarkCircleMicro,
  heroShoppingBagMicro,
} from '@ng-icons/heroicons/micro';
import { TagModule } from 'primeng/tag';
import { Lecture } from '../../models/lecture.model';
import { AccessCodeService } from '../../services/access-code.service';
import { AccessCodeDialog } from '../access-code-dialog/access-code-dialog';

@Component({
  selector: 'app-lecture-row',
  imports: [NgIcon, TagModule, AccessCodeDialog],
  viewProviders: [
    provideIcons({
      heroBookOpenMicro,
      heroDocumentTextMicro,
      heroInboxArrowDownMicro,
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
  private readonly accessCodes = inject(AccessCodeService);

  readonly expanded = signal(false);
  readonly showCodeDialog = signal(false);

  iconForType(type: Lecture['items'][number]['type']): string {
    switch (type) {
      case 'video':
        return 'heroPlayCircleMicro';
      case 'pdf':
        return 'heroDocumentTextMicro';
      case 'article':
        return 'heroBookOpenMicro';
      case 'quiz':
        return 'heroQuestionMarkCircleMicro';
      case 'homework':
        return 'heroInboxArrowDownMicro';
    }
  }

  labelForType(type: Lecture['items'][number]['type']): string {
    switch (type) {
      case 'video':
        return 'Video lesson';
      case 'pdf':
        return 'PDF worksheet';
      case 'article':
        return 'Written notes';
      case 'quiz':
        return 'Quiz';
      case 'homework':
        return 'Homework upload';
    }
  }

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
    this.accessCodes.unlock(this.lecture.id);
    void this.openLecture();
  }

  private openLecture(): Promise<boolean> {
    return this.router.navigate(['/course', this.courseId, 'lecture', this.lecture.id]);
  }
}
