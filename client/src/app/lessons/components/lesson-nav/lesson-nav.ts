import { NgTemplateOutlet } from '@angular/common';
import { Component, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroBookOpenMicro,
  heroCheckCircleMicro,
  heroChevronDownMicro,
  heroDocumentTextMicro,
  heroInboxArrowDownMicro,
  heroPlayCircleMicro,
  heroQuestionMarkCircleMicro,
} from '@ng-icons/heroicons/micro';
import { StudentSection } from '../../../courses/services/course-lessons';
import { LessonItem } from '../../models/lesson.model';

@Component({
  selector: 'app-lesson-nav',
  imports: [NgTemplateOutlet, RouterLink, NgIcon],
  viewProviders: [
    provideIcons({
      heroBookOpenMicro,
      heroCheckCircleMicro,
      heroChevronDownMicro,
      heroDocumentTextMicro,
      heroInboxArrowDownMicro,
      heroPlayCircleMicro,
      heroQuestionMarkCircleMicro,
    }),
  ],
  templateUrl: './lesson-nav.html',
  styleUrl: './lesson-nav.css',
})
export class LessonNav {
  @Input({ required: true }) sections!: StudentSection[];
  @Input({ required: true }) courseId!: string;
  @Input() activeLessonId?: string;

  private readonly collapsedIds = signal<ReadonlySet<string>>(new Set());

  isExpanded(sectionId: string): boolean {
    return !this.collapsedIds().has(sectionId);
  }

  toggleSection(sectionId: string): void {
    this.collapsedIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  }

  get visibleSections(): StudentSection[] {
    return this.sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => item.status !== 'Draft'),
      }))
      .filter((section) => section.items.length > 0);
  }

  iconForType(type: LessonItem['type']): string {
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

  labelForType(type: LessonItem['type']): string {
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
}
