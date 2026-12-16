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
import { TagModule } from 'primeng/tag';
import { LessonItem } from '../../../lessons/models/lesson.model';
import { Section } from '../../models/course-section.model';
import { sectionLessons } from '../../services/course-lessons';

@Component({
  selector: 'app-course-section',
  imports: [RouterLink, NgIcon, TagModule],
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
  templateUrl: './course-section.html',
  styleUrl: './course-section.css',
})
export class CourseSection {
  @Input({ required: true }) section!: Section;
  @Input({ required: true }) courseId!: string;

  readonly expanded = signal(true);

  toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }

  get lessons(): LessonItem[] {
    return sectionLessons(this.section);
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
        return 'Video';
      case 'pdf':
        return 'PDF';
      case 'article':
        return 'Article';
      case 'quiz':
        return 'Quiz';
      case 'homework':
        return 'Homework';
    }
  }
}
